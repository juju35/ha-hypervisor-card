// ---------------------------------------------------------------------------
// Mini card
// ---------------------------------------------------------------------------
import { ICONS } from "./core.js";
import { esc, svgIcon } from "./helpers.js";
import { findHost } from "./resolution.js";
import { BASE_STYLE, DIALOG_STYLE, MOTION_STYLE, inDialog, rangeText, spark, watchOutside } from "./shared-styles.js";
import { HypervisorCard } from "./full-card.js";

export const MINI_STYLE = `
  .name { font-size: 16px; }
  .content { padding: 0 12px 12px; display: flex; flex-direction: column; gap: 8px; }
  /* Label column of up to 86 px (the bars line up across rows), a bar of at least 24 px, the value at its width. */
  .metric { display: grid; grid-template-columns: 18px minmax(0, 86px) minmax(24px, 1fr) minmax(44px, auto); align-items: center; gap: 8px; font-size: 13px; }
  .metric .icon { color: var(--secondary-text-color); }
  /* 24 h curve of the CPU and memory rows (the recorder's 5-minute means), in the row's colour, behind the bar only. */
  .metric { position: relative; }
  .metric > :not(.spark) { position: relative; }
  .metric .spark { position: absolute; grid-area: 1 / 3 / 2 / 4; inset: -3px 0; width: 100%; height: calc(100% + 6px); pointer-events: none; }
  .spark-a { fill: color-mix(in srgb, var(--c, var(--hv-ok)) 12%, transparent); }
  .spark-l { fill: none; stroke: color-mix(in srgb, var(--c, var(--hv-ok)) 50%, transparent); stroke-width: 1.2; vector-effect: non-scaling-stroke; }
  .metric .lbl { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .metric .v { text-align: right; font-weight: 500; white-space: nowrap; }
  @container hv-card (max-width: 229px) {
    /* Narrow card (6 columns of a small Sections view): the icon names the row, the label stays in aria-label. */
    .metric { grid-template-columns: 18px minmax(24px, 1fr) minmax(44px, auto); gap: 6px; }
    .metric .lbl { display: none; }
    .metric .spark { grid-area: 1 / 2 / 2 / 3; }
  }
  .foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; color: var(--secondary-text-color); margin-top: 2px; flex-wrap: wrap; }
  .foot span { display: inline-flex; align-items: center; gap: 4px; }
  .foot .icon { width: 14px; height: 14px; }
  .foot .warn, .foot .crit { color: var(--c); }
`;

// The mini card extends the full card: its detail button (top right, `zoom: false` removes it) switches it to the
// full card's content, same configuration, and back; a click anywhere outside the card brings it back too.
export class HypervisorMiniCard extends HypervisorCard {
  static getConfigElement() {
    return document.createElement("hypervisor-mini-card-editor");
  }

  static getStubConfig(hass) {
    return HypervisorCard.getStubConfig(hass);
  }

  constructor() {
    super();
    this._zoomed = false;
    this.shadowRoot.addEventListener("click", (ev) => this._zoomClick(ev));
    this._unzoom = watchOutside(
      (ev) => !ev.composedPath().includes(this) && !inDialog(ev),
      () => {
        if (this._zoomed) this._setZoom(false);
      },
    );
  }

  connectedCallback() {
    super.connectedCallback();
    this._unzoom.on();
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._unzoom.off();
    this._zoomed = false;
  }

  setConfig(config) {
    this._zoomed = false;
    this.setAttribute("mini", "");
    super.setConfig(config);
  }

  getCardSize() {
    return this._zoomed ? super.getCardSize() : 3;
  }

  getGridOptions() {
    return { ...(this._zoomed ? super.getGridOptions() : { columns: 6, min_columns: 6 }), rows: "auto" };
  }

  _setZoom(zoomed) {
    this._zoomed = zoomed;
    this._update();
  }

  _zoomClick(ev) {
    if (!ev.target?.closest?.(".zoom")) return;
    ev.stopPropagation();
    this._setZoom(!this._zoomed);
    if (ev.detail === 0) this.shadowRoot.querySelector(".zoom")?.focus({ preventScroll: true });
  }

  _zoomButton() {
    if (this._config.zoom === false) return "";
    const z = this._zoomed;
    return `<button type="button" class="zoom" title="${esc(this._t(z ? "zoom_out" : "zoom_in"))}">${svgIcon(z ? ICONS.collapse : ICONS.expand)}</button>`;
  }

  _metric(id, icon, label, pct, display, cls, points, max = 100) {
    const range = max === 100 ? rangeText(points, this._loc()) : "";
    return `<div class="metric ${id ? "clickable " : ""}${cls}"${id ? ` role="button" tabindex="0" data-entity="${esc(id)}"` : ""} aria-label="${esc(label)} ${display}"${range ? ` title="${esc(label + range)}"` : ""}>
      ${spark(points, this._histEnd, max)}${svgIcon(icon)}<span class="lbl">${esc(label)}</span>
      <div class="bar"><div style="width:${pct === null ? 0 : Math.max(0, Math.min(100, pct)).toFixed(1)}%"></div></div>
      <span class="v">${display}</span>
    </div>`;
  }

  _render() {
    if (this._zoomed) return super._render();
    const { host, error } = findHost(this._hass, this._config);
    if (error) return this._error(error);
    const { hist, st = this._hostStats(host) } = this._usageHist(host);
    const vs = this._vmStats(host);
    const pct = (v) => (v === null ? "—" : `${Math.round(v)}%`);
    const rows = [
      this._metric(st.cpuId, ICONS.cpu, this._t("cpu"), st.cpu, pct(st.cpu), this._level("cpu", st.cpu), hist?.[st.cpuId], st.cpuMax ?? 100),
      this._metric(st.memId, ICONS.ram, this._t("memory"), st.mem, pct(st.mem), this._level("ram", st.mem), hist?.[st.memId], st.memMax ?? 100),
    ];
    if (st.storage !== null) rows.push(this._metric(st.storageId, ICONS.datastore, this._t("storage"), st.storage, pct(st.storage), this._level("storage", st.storage)));
    if (vs.total)
      rows.push(
        this._metric(null, ICONS.vm, this._t("vms"), (100 * vs.running) / vs.total, `${vs.running}/${vs.total}`, vs.alert ? "crit" : vs.warning ? "warn" : "ok")
      );
    const e = host.entities;
    const foot = [];
    if (host.datastores.length)
      foot.push(`<span>${svgIcon(ICONS.datastore)}${host.datastores.length} ${esc(this._tn("datastores_lc", host.datastores.length))}</span>`);
    if (vs.snapshots !== null) foot.push(`<span>${svgIcon(ICONS.snapshot)}${vs.snapshots} ${esc(this._tn("snapshots_lc", vs.snapshots))}</span>`);
    const lic = this._license(host);
    if (lic && this._config.show_license !== false) {
      const cls = this._licenseClass(lic);
      foot.push(
        `<span class="clickable ${cls}" role="button" tabindex="0" data-key="lic" data-entity="${esc(lic.id)}">${svgIcon(ICONS.license)}${esc(
          lic.days === "never" ? this._t("license_never") : this._t("license_days", { n: lic.days })
        )}</span>`
      );
    }
    const res = this._val(e.resiliency);
    if (res) foot.push(`<span class="clickable" role="button" tabindex="0" data-key="res" data-entity="${esc(e.resiliency)}">${svgIcon(ICONS.resiliency)}${esc(res)}</span>`);
    return `<style>${BASE_STYLE}${this._bannerStyle()}${DIALOG_STYLE}${MINI_STYLE}${MOTION_STYLE}</style>
      <ha-card>
        ${this._header(host)}
        <div class="content">
          ${rows.join("")}
          ${foot.length ? `<div class="foot">${foot.join("")}</div>` : ""}
        </div>
      </ha-card>`;
  }
}
