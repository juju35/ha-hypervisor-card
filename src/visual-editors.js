// ---------------------------------------------------------------------------
// Visual editors (ha-form)
// ---------------------------------------------------------------------------
import { LANGUAGES, THRESHOLDS, lang, normalizeConfig, t } from "./helpers.js";
import { isGeneric, listHosts } from "./resolution.js";
import { STRINGS } from "./i18n/strings.js";

// Editor fields other than toggles and thresholds, left out of the YAML at their default.
export const EDITOR_DEFAULTS = { illustration_theme: "auto" };

export class HypervisorEditorBase extends HTMLElement {
  // [name, default]
  static get toggles() {
    return [];
  }

  setConfig(config) {
    this._config = normalizeConfig(config);
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  // A generic hypervisor (entities, vms, datastores: YAML only) has no host to pick.
  _schema(hosts = listHosts(this._hass)) {
    const tr = (k) => t(this._hass, this._config, k);
    return [
      ...(isGeneric(this._config) ? [] : [{ name: "host", selector: { select: { mode: "dropdown", options: hosts } } }]),
      { name: "title", selector: { text: {} } },
      { name: "url", selector: { text: { type: "url" } } },
      {
        name: "illustration_theme",
        selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((v) => ({ value: v, label: tr(`theme_${v}`) })) } },
      },
      {
        type: "grid",
        name: "",
        schema: [...this.constructor.toggles].map(([name]) => ({ name, selector: { boolean: {} } })),
      },
      {
        type: "grid",
        name: "",
        schema: Object.keys(THRESHOLDS).map((name) => ({
          name,
          selector: { number: { min: 0, max: 100, step: 1, mode: "box", unit_of_measurement: "%" } },
        })),
      },
      {
        name: "language",
        selector: {
          select: {
            mode: "dropdown",
            options: [{ value: "", label: tr("lang_auto") }, ...LANGUAGES.map(([value, label]) => ({ value, label }))],
          },
        },
      },
    ];
  }

  _toggles() {
    return this.constructor.toggles;
  }

  _render() {
    if (!this._hass || !this._config) return;
    const hosts = listHosts(this._hass);
    const toggles = this._toggles();
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const config = { ...ev.detail.value };
        const defaults = { ...Object.fromEntries(this._toggles()), ...THRESHOLDS, ...EDITOR_DEFAULTS };
        for (const [k, v] of Object.entries(config)) {
          // Keep the YAML minimal: drop empty values and toggles left at their default.
          if (v === "" || v === undefined || v === null || (k in defaults && v === defaults[k])) delete config[k];
        }
        this._config = config;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    const data = { ...this._config };
    for (const [name, def] of [...toggles, ...Object.entries(THRESHOLDS), ...Object.entries(EDITOR_DEFAULTS)]) if (data[name] === undefined) data[name] = def;
    if (!data.host && !isGeneric(data)) data.host = hosts[0]?.value;
    this._form.hass = this._hass;
    // hass is pushed on every state change of Home Assistant while the editor is open: reassign data and
    // schema (the schema only depends on the hosts and the language) only when they changed, so
    // ha-form is not re-rendered for unrelated state changes.
    const dataKey = JSON.stringify(data);
    if (dataKey !== this._dataKey) {
      this._dataKey = dataKey;
      this._form.data = data;
    }
    // The schema carries translated option labels: it is set again when they change too, e.g. once the language's
    // translations have loaded after a first render in English, with new label functions so that the field names
    // are translated again as well.
    const schema = this._schema(hosts);
    const schemaKey = JSON.stringify([hosts, lang(this._hass, this._config), schema]);
    if (schemaKey !== this._schemaKey) {
      this._schemaKey = schemaKey;
      this._form.computeLabel = (s) => {
        // Threshold fields: "CPU: orange from", "RAM: red from", "Storage: orange from".
        const m = /^(cpu|ram|storage)_(warning|critical)$/.exec(s.name);
        const tr = (k) => t(this._hass, this._config, k);
        return m ? `${tr(m[1] === "ram" ? "memory" : m[1])}: ${tr(`threshold_${m[2]}`)}` : tr(s.name);
      };
      this._form.computeHelper = (s) => STRINGS[lang(this._hass, this._config)][`${s.name}_helper`];
      this._form.schema = schema;
    }
  }
}

export class HypervisorCardEditor extends HypervisorEditorBase {
  static get toggles() {
    return [
      ["illustration", true],
      ["animations", true],
      ["show_title", true],
      ["show_subtitle", true],
      ["show_system", true],
      ["show_history", true],
      ["show_counts", true],
      ["show_vms", true],
      ["show_datastores", true],
      ["show_host", true],
      ["show_controls", true],
      ["only_running", false],
      ["expand_vms", false],
      ["expand_datastores", false],
      ["expand_host", false],
    ];
  }
}

export class HypervisorMiniCardEditor extends HypervisorEditorBase {
  static get toggles() {
    // The full card's options too: its detail button switches to the full card, which reads them.
    return [...HypervisorCardEditor.toggles, ["show_license", true], ["zoom", true]];
  }
}
