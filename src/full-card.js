// ---------------------------------------------------------------------------
// Full card
// ---------------------------------------------------------------------------
import { ICONS } from "./core.js";
import { esc, fmtBytes, fmtBytesPair, fmtNum, fmtPct, svgIcon, toNum } from "./helpers.js";
import { findHost, hostVms, listHosts } from "./resolution.js";
import { BASE_STYLE, DIALOG_STYLE, GIB, HypervisorBase, MOTION_STYLE, rangeText, spark } from "./shared-styles.js";

export const ring = (pct) => {
  const r = 26;
  const c = 2 * Math.PI * r;
  const p = pct === null ? 0 : Math.max(0, Math.min(100, pct));
  return `<svg class="ring" viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="${r}" class="track"/>
    <circle cx="32" cy="32" r="${r}" class="value" stroke-dasharray="${((p / 100) * c).toFixed(1)} ${c.toFixed(1)}"/>
  </svg>`;
};

// A usage bar, 0 to 100 %, in the colour of its class.
export const bar = (pct, cls = "") =>
  `<div class="bar ${cls}"><div style="width:${pct === null || pct === undefined ? 0 : Math.max(0, Math.min(100, pct)).toFixed(1)}%"></div></div>`;

export const FULL_STYLE = `
  .content { padding: 0 12px 12px; display: flex; flex-direction: column; gap: 12px; }
  .section-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 500; text-transform: uppercase;
                   letter-spacing: .04em; color: var(--secondary-text-color); margin-bottom: 6px; }
  .section-title .icon { width: 16px; height: 16px; }
  .section-title .count { margin-left: auto; text-transform: none; letter-spacing: 0; font-weight: 400; }
  .section-title.fold { cursor: pointer; user-select: none; }
  .section-title .chevron { transition: transform .2s ease; }
  .section-title.closed { margin-bottom: 0; }
  .section-title.closed .chevron { transform: rotate(-90deg); }
  .gauges { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .gauge { display: flex; flex-direction: column; align-items: center; min-width: 0; position: relative; border-radius: 10px; overflow: hidden; }
  .gauge > :not(.spark) { position: relative; }
  /* 24 h curve in its own 24 px band under the ring and the label, never behind the text. */
  .gauge:has(> .spark) { padding-bottom: 28px; }
  .gauge .spark { position: absolute; inset: auto 0 0; width: 100%; height: 24px; pointer-events: none; }
  .spark-a { fill: color-mix(in srgb, var(--c) 12%, transparent); }
  .spark-l { fill: none; stroke: color-mix(in srgb, var(--c) 50%, transparent); stroke-width: 1.2; vector-effect: non-scaling-stroke; }
  .gauge .gw { position: relative; width: min(60px, 100%); aspect-ratio: 1; }
  .ring { display: block; width: 100%; height: 100%; transform: rotate(-90deg); }
  .ring circle { fill: none; stroke-width: 6; }
  .ring .track { stroke: var(--divider-color, rgba(127,127,127,.25)); }
  .ring .value { stroke: var(--c, var(--hv-accent)); stroke-linecap: round; transition: stroke-dasharray .6s ease; }
  .gauge .val { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; }
  .gauge .val b { font-size: 14px; font-weight: 500; }
  .gauge .val .icon { width: 12px; height: 12px; color: var(--secondary-text-color); }
  .gauge .lbl { font-size: 12px; color: var(--secondary-text-color); text-align: center; line-height: 1.35; max-width: 100%; overflow-wrap: break-word; }
  .gauge .lbl small { display: block; font-size: 11px; opacity: .85; }
  @container hv-card (max-width: 299px) {
    .gauge .val .icon { display: none; }
    .gauge .val b { font-size: 11px; }
    .gauge .lbl, .gauge .lbl small { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  }
  .counts { display: grid; grid-template-columns: repeat(auto-fit, minmax(68px, 1fr)); gap: 6px; }
  .count-tile { display: flex; flex-direction: column; align-items: center; gap: 0; padding: 6px 4px; border-radius: 10px;
                background: var(--secondary-background-color, rgba(127,127,127,.08)); min-width: 0; text-align: center; }
  .count-tile .top { display: flex; align-items: center; gap: 6px; }
  .count-tile .icon { color: var(--c, var(--secondary-text-color)); }
  .count-tile .k { font-size: 11px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .count-tile .v { font-size: 14px; font-weight: 500; }
  .count-tile.warn .v, .count-tile.crit .v { color: var(--c); }
  .count-tile.ok { --c: var(--secondary-text-color); }
  .list { display: flex; flex-direction: column; }
  .item { display: flex; align-items: center; gap: 8px; padding: 6px 0; border-bottom: 1px solid var(--divider-color, rgba(127,127,127,.15)); min-width: 0; }
  .vm:last-child .item, .list > .item:last-child { border-bottom: none; }
  .vm.open .item { border-bottom: none; }
  .avatar { position: relative; width: 32px; height: 32px; flex: none; border-radius: 50%; display: grid; place-items: center;
            color: var(--c); background: color-mix(in srgb, var(--c) 16%, transparent); }
  .avatar .icon { width: 18px; height: 18px; }
  .avatar .dot { position: absolute; right: -1px; bottom: -1px; width: 9px; height: 9px; box-shadow: 0 0 0 2px var(--card-background-color, #fff); }
  .info { --c: var(--primary-color, #03a9f4); }
  .item .main { flex: 1; min-width: 0; }
  .item .title { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 6px; }
  .item .title span:first-child { overflow: hidden; text-overflow: ellipsis; }
  .item .detail { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .item .detail.state { color: color-mix(in srgb, var(--c) 70%, var(--primary-text-color)); }
  .item .cpu { display: grid; grid-template-columns: auto minmax(24px, 120px) auto; justify-content: start; align-items: center; gap: 6px; margin-top: 3px;
               font-size: 11px; color: var(--secondary-text-color); }
  .tag { font-size: 11px; padding: 1px 6px; border-radius: 6px; background: var(--secondary-background-color, rgba(127,127,127,.12));
         color: var(--secondary-text-color); flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis;
         display: inline-flex; align-items: center; gap: 3px; }
  .tag .icon { width: 12px; height: 12px; }
  .tag.alert { background: color-mix(in srgb, var(--c) 15%, transparent); color: var(--c); }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 4px; }
  .fchip { all: unset; box-sizing: border-box; padding: 3px 10px; border-radius: 14px; font-size: 12px; cursor: pointer;
           color: var(--secondary-text-color); box-shadow: inset 0 0 0 1px var(--divider-color, rgba(127,127,127,.25)); }
  .fchip.on { color: color-mix(in srgb, var(--primary-color, #03a9f4) 70%, var(--primary-text-color));
              background: color-mix(in srgb, var(--primary-color, #03a9f4) 12%, transparent); box-shadow: none; }
  .fchip:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
  .ctrl { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; border: none;
          background: transparent; color: var(--secondary-text-color); cursor: pointer; flex: none; padding: 0; }
  .ctrl:hover:not(:disabled) { background: var(--secondary-background-color, rgba(127,127,127,.12)); }
  .ctrl:disabled { opacity: .4; cursor: default; }
  .ctrl.on { color: var(--hv-ok); }
  .ctrl .icon { width: 20px; height: 20px; }
  .ctrl:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
  /* The unfolded VM: its usage, details, actions and snapshots, under its row. */
  .vm-detail { display: flex; flex-direction: column; gap: 10px; padding: 2px 0 12px 40px;
               border-bottom: 1px solid var(--divider-color, rgba(127,127,127,.15)); }
  .vm:last-child .vm-detail { border-bottom: none; padding-bottom: 2px; }
  .usage { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 14px; }
  .usage > div { display: grid; grid-template-columns: auto minmax(20px, 1fr) auto; align-items: center; gap: 6px; font-size: 12px; min-width: 0; }
  .usage .k { color: var(--secondary-text-color); }
  .usage .v { white-space: nowrap; }
  .facts { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 6px 14px; }
  .fact { min-width: 0; }
  .fact .k { font-size: 11px; color: var(--secondary-text-color); }
  .fact .v { font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .actions { display: flex; flex-wrap: wrap; gap: 6px; }
  /* No filled button (ha-* charter): a light tint of the action's colour, the icon and label in that colour. */
  .act { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 16px;
         font-size: 13px; font-weight: 500; cursor: pointer; --c: var(--primary-color, #03a9f4);
         color: color-mix(in srgb, var(--c) 75%, var(--primary-text-color)); background: color-mix(in srgb, var(--c) 12%, transparent); }
  .act .icon { width: 18px; height: 18px; }
  .act:hover { background: color-mix(in srgb, var(--c) 20%, transparent); }
  .act:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
  .act[disabled] { opacity: .45; cursor: default; }
  .act.danger { --c: var(--hv-crit); }
  .act.go { --c: var(--hv-ok); }
  .snaps { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 10px; padding: 8px 10px; border-radius: 10px;
           background: var(--secondary-background-color, rgba(127,127,127,.08)); font-size: 13px; }
  .snaps > span { display: inline-flex; align-items: center; gap: 6px; margin-right: auto; }
  .snaps > span .icon { width: 18px; height: 18px; color: var(--primary-color, #03a9f4); }
  .snaps .act { height: 28px; padding: 0 10px; font-size: 12px; }
  .ds .main { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 8px; align-items: center; }
  .ds .main .bar { grid-column: 1 / -1; height: 6px; }
  .ds .v { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; }
  .vmhead { display: flex; align-items: center; gap: 10px; min-width: 0; }
  .vmtext { min-width: 0; flex: 1; }
  .host-detail { padding-left: 0; padding-bottom: 0; border-bottom: none; }
  .empty { font-size: 13px; color: var(--secondary-text-color); padding: 4px 0; }
`;

export class HypervisorCard extends HypervisorBase {
  static getConfigElement() {
    return document.createElement("hypervisor-card-editor");
  }

  static getStubConfig(hass) {
    const host = listHosts(hass)[0];
    return host ? { host: host.value } : {};
  }

  // Rows of about 50 px: header, gauges, tiles, then each section title and, when open, its rows.
  getCardSize() {
    const c = this._config || {};
    let size = 1 + (c.show_system !== false ? 2 : 0) + (c.show_counts !== false ? 1 : 0);
    const host = this._hass && this._config ? findHost(this._hass, c).host : null;
    if (c.show_vms !== false) size += 1 + (this._isOpen("vms") && host ? hostVms(this._hass, host).length : 0);
    if (c.show_datastores !== false && host?.datastores.length) size += 1 + (this._isOpen("datastores") ? host.datastores.length : 0);
    return size;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  _render() {
    const { host, error } = findHost(this._hass, this._config);
    if (error) return this._error(error);
    const c = this._config;
    const parts = [];
    if (c.show_system !== false) parts.push(this._stats(host));
    if (c.show_counts !== false) parts.push(this._counts(host));
    if (c.show_vms !== false) parts.push(this._vms(host));
    if (c.show_datastores !== false) parts.push(this._datastores(host));
    if (c.show_host !== false) parts.push(this._hostSection(host));
    return `<style>${BASE_STYLE}${this._bannerStyle()}${DIALOG_STYLE}${FULL_STYLE}${MOTION_STYLE}</style>
      <ha-card>
        ${this._header(host)}
        <div class="content">${parts.filter(Boolean).join("")}</div>
      </ha-card>`;
  }

  _gauge(id, label, icon, pct, display, cls, hist = null, max = 100) {
    const range = max === 100 ? rangeText(hist, this._loc()) : "";
    return `<div class="gauge ${id ? "clickable " : ""}${cls}"${id ? ` role="button" tabindex="0" data-entity="${esc(id)}"` : ""}${range ? ` title="${esc(label.replace(/<[^>]+>/g, " ") + range)}"` : ""}>${spark(hist, this._histEnd, max)}
      <div class="gw">${ring(pct)}<div class="val">${svgIcon(icon)}<b>${display}</b></div></div>
      <div class="lbl">${label}</div>
    </div>`;
  }

  _stats(host) {
    const { hist, st = this._hostStats(host) } = this._usageHist(host);
    const vs = this._vmStats(host);
    const pct = (v) => (v === null ? "—" : `${Math.round(v)}%`);
    const sub = (k, s) => `${this._t(k)}${s ? `<small>${esc(s)}</small>` : ""}`;
    const third =
      vs.total || host.source !== "generic" || st.storage === null
        ? this._gauge(
            null,
            sub("vms", this._t("running")),
            ICONS.vm,
            vs.total ? (100 * vs.running) / vs.total : null,
            vs.total ? `${vs.running}/${vs.total}` : "—",
            vs.alert ? "crit" : vs.warning ? "warn" : "ok"
          )
        : this._gauge(st.storageId, this._t("storage"), ICONS.datastore, st.storage, pct(st.storage), this._level("storage", st.storage));
    return `<div class="gauges">
      ${this._gauge(st.cpuId, sub("cpu", st.cpuSub), ICONS.cpu, st.cpu, pct(st.cpu), this._level("cpu", st.cpu), hist?.[st.cpuId], st.cpuMax ?? 100)}
      ${this._gauge(st.memId, sub("memory", st.memSub), ICONS.ram, st.mem, pct(st.mem), this._level("ram", st.mem), hist?.[st.memId], st.memMax ?? 100)}
      ${third}
    </div>`;
  }

  _counts(host) {
    const e = host.entities;
    const vs = this._vmStats(host);
    const st = this._hostStats(host);
    const tile = (attrs, icon, label, value, cls = "") =>
      `<div class="count-tile clickable ${cls}" role="button" tabindex="0" ${attrs}><div class="top">${svgIcon(icon)}<span class="v">${esc(
        value
      )}</span></div><div class="k">${esc(label)}</div></div>`;
    const ent = (id) => `data-key="${esc(id)}" data-entity="${esc(id)}"`;
    const tiles = [];
    if (host.datastores.length) tiles.push(tile('data-key="ds" data-action="fold" data-section="datastores"', ICONS.datastore, this._t("datastores"), host.datastores.length));
    // Storage on the tiles when the third gauge shows the VMs.
    if (st.storage !== null && (vs.total || host.source !== "generic"))
      tiles.push(tile(ent(st.storageId), ICONS.datastore, this._t("storage"), `${Math.round(st.storage)}%`, this._level("storage", st.storage)));
    if (vs.snapshots !== null)
      tiles.push(
        tile(
          e.snapshots ? ent(e.snapshots) : 'data-key="snaps" data-action="snapshots"',
          ICONS.snapshot,
          this._t("snapshots"),
          vs.snapshots,
          "ok"
        )
      );
    const up = this._uptime(e.uptime);
    if (up) tiles.push(tile(ent(e.uptime), ICONS.uptime, this._t("uptime"), up, "ok"));
    const lic = this._license(host);
    if (lic) tiles.push(tile(ent(lic.id), ICONS.license, this._t("license"), lic.days === "never" ? "∞" : `${lic.days} ${this._t("days_short")}`, this._licenseClass(lic)));
    const res = this._val(e.resiliency);
    if (res) tiles.push(tile(ent(e.resiliency), ICONS.resiliency, this._t("resiliency"), res, "ok"));
    return tiles.length ? `<div class="counts">${tiles.join("")}</div>` : "";
  }

  _stateLabel(power) {
    return this._t(`state_${power}`);
  }

  // The power button of a VM row: its switch, for administrators. Unavailable or unknown: disabled.
  _powerBtn(entity, label) {
    const sw = entity && this._s(entity);
    if (!sw || !this._admin() || this._config.show_controls === false || !entity.startsWith("switch.")) return "";
    const ok = sw.state === "on" || sw.state === "off";
    const title = this._t(sw.state === "on" ? "shut_down" : "power_on");
    return `<button type="button" class="ctrl ${sw.state === "on" ? "on" : ""}" title="${esc(title)}" aria-label="${esc(`${title} ${label}`)}" data-key="power" data-action="power" data-entity="${esc(
      entity
    )}" data-label="${esc(label)}"${ok ? "" : " disabled"}>${svgIcon(ICONS.power)}</button>`;
  }

  // A labelled action button: `kind` names its confirmation (confirm_<kind>) and its OK label (do_<kind>).
  _act(entity, kind, icon, label, name, cls = "") {
    if (!entity || !this._s(entity) || !this._admin() || this._config.show_controls === false) return "";
    const off = this._s(entity).state === "unavailable";
    return `<button type="button" class="act ${cls}" data-key="${kind}" data-action="run" data-kind="${kind}" data-entity="${esc(entity)}" data-label="${esc(name)}"${
      off ? " disabled" : ""
    }>${svgIcon(icon)}${esc(label)}</button>`;
  }

  _vmRow(vm, info) {
    const open = this._openVm === vm.id;
    const e = vm.entities;
    const ram = info.memTotal !== null ? fmtBytes(info.memTotal * 1048576, this._loc()) : null;
    const detail = [
      this._stateLabel(info.power),
      info.vcpus !== null ? `${fmtNum(info.vcpus, this._loc(), 0)} ${this._tn("vcpus", info.vcpus)}` : null,
      ram,
      info.ip,
    ].filter(Boolean);
    // Unfolded, the VM shows its CPU in its detail: the row keeps its name and state only.
    const cpu =
      info.cpu !== null && !open
        ? `<div class="cpu ${this._level("cpu", info.cpu)}"><span>${esc(this._t("cpu"))}</span>${bar(info.cpu)}<span>${fmtPct(info.cpu, this._loc())}</span></div>`
        : "";
    const snap = info.snapshots ? `<span class="tag" title="${esc(this._t("snapshots"))}">${svgIcon(ICONS.snapshot)}${info.snapshots}</span>` : "";
    const alert = info.alert || info.warning ? `<span class="tag alert ${info.alert ? "crit" : "warn"}">${svgIcon(ICONS.alert)}</span>` : "";
    return `<div class="vm${open ? " open" : ""}" data-key="${esc(vm.id)}">
      <div class="item">
        <div class="main clickable" role="button" tabindex="0" aria-expanded="${open}" data-action="vm" data-vm="${esc(vm.id)}">
          <div class="vmhead">
            <span class="avatar ${info.cls}">${svgIcon(ICONS.vm)}<span class="dot ${info.cls}"></span></span>
            <div class="vmtext">
              <div class="title"><span>${esc(vm.name)}</span>${alert}${snap}</div>
              <div class="detail state ${info.cls}">${esc(detail.join(" · "))}</div>
              ${cpu}
            </div>
          </div>
        </div>
        ${this._powerBtn(e.power, vm.name)}
      </div>
      ${open ? this._vmDetail(vm, info) : ""}
    </div>`;
  }

  _vmDetail(vm, info) {
    const e = vm.entities;
    const loc = this._loc();
    const usage = [];
    if (info.cpu !== null)
      usage.push(`<div class="${this._level("cpu", info.cpu)}"><span class="k">${esc(this._t("cpu"))}</span>${bar(info.cpu)}<span class="v">${fmtPct(info.cpu, loc)}</span></div>`);
    if (info.mem !== null) {
      const v = info.memUsed !== null && info.memTotal ? fmtBytesPair(info.memUsed * 1048576, info.memTotal * 1048576, loc) : fmtPct(info.mem, loc);
      usage.push(`<div class="${this._level("ram", info.mem)}"><span class="k">${esc(this._t("memory"))}</span>${bar(info.mem)}<span class="v">${esc(v)}</span></div>`);
    }
    const fact = (k, v, id) =>
      v === null || v === undefined || v === ""
        ? ""
        : `<div class="fact${id ? " clickable" : ""}"${id ? ` role="button" tabindex="0" data-entity="${esc(id)}"` : ""}><div class="k">${esc(this._t(k))}</div><div class="v">${esc(v)}</div></div>`;
    const tools = info.tools ? this._t(`tools_${String(info.tools).replace(/^tools/i, "").toLowerCase()}`) : null;
    const facts = [
      fact("guest_os", info.os, e.os),
      fact("ip_address", info.ip, e.ip),
      fact("vmware_tools", tools && !tools.startsWith("tools_") ? tools : info.tools, e.tools),
      fact("disk", info.disk !== null ? fmtBytes(info.disk * GIB, loc) : null, e.disk_gb),
      fact("uptime", info.uptime, e.uptime),
    ].join("");
    const sw = this._s(e.power);
    const actions = [
      e.power?.startsWith("switch.") && sw && this._admin() && this._config.show_controls !== false
        ? `<button type="button" class="act ${sw.state === "on" ? "danger" : "go"}" data-key="power-act" data-action="power" data-entity="${esc(e.power)}" data-label="${esc(vm.name)}"${
            sw.state === "on" || sw.state === "off" ? "" : " disabled"
          }>${svgIcon(ICONS.power)}${esc(this._t(sw.state === "on" ? "shut_down" : "power_on"))}</button>`
        : "",
      this._act(e.reboot, "reboot", ICONS.restart, this._t("reboot"), vm.name),
      this._act(e.snap_create, "snapshot", ICONS.snapshot_add, this._t("snapshot"), vm.name),
    ].join("");
    const removes = [
      this._act(e.snap_remove_first, "remove_oldest", ICONS.delete, this._t("oldest"), vm.name),
      this._act(e.snap_remove_last, "remove_latest", ICONS.delete, this._t("latest"), vm.name),
      this._act(e.snap_remove_all, "remove_all", ICONS.delete, this._t("all"), vm.name, "danger"),
    ].join("");
    const snaps =
      info.snapshots !== null
        ? `<div class="snaps"><span class="clickable" role="button" tabindex="0" data-entity="${esc(e.snapshots)}">${svgIcon(ICONS.snapshot)}${esc(
            `${info.snapshots} ${this._tn("snapshots_lc", info.snapshots)}`
          )}</span>${info.snapshots > 0 ? removes : ""}</div>`
        : "";
    return `<div class="vm-detail">
      ${usage.length ? `<div class="usage">${usage.join("")}</div>` : ""}
      ${facts ? `<div class="facts">${facts}</div>` : ""}
      ${actions ? `<div class="actions">${actions}</div>` : ""}
      ${snaps}
    </div>`;
  }

  // Alerts first, then running VMs, then the others, each by name.
  _vmOrder(a, b) {
    const rank = (v) => (v.info.alert || v.info.warning ? 0 : v.info.power === "running" ? 1 : 2);
    return rank(a) - rank(b) || a.vm.name.localeCompare(b.vm.name);
  }

  _vms(host) {
    const vs = this._vmStats(host);
    if (!vs.total) return "";
    const filters = [
      ["all", this._t("all"), vs.total],
      ["running", this._t("state_running"), vs.running],
      ["off", this._t("off"), vs.total - vs.running],
    ];
    const withSnaps = vs.vms.filter((v) => v.info.snapshots > 0).length;
    if (withSnaps) filters.push(["snapshots", this._t("snapshots"), withSnaps]);
    const f = filters.some(([k]) => k === this._vmFilter) ? this._vmFilter : this._config.only_running ? "running" : "all";
    const keep = (v) =>
      f === "running" ? v.info.power === "running" : f === "off" ? v.info.power !== "running" : f === "snapshots" ? v.info.snapshots > 0 : true;
    const shown = vs.vms.filter(keep).sort((a, b) => (f === "snapshots" ? b.info.snapshots - a.info.snapshots || this._vmOrder(a, b) : this._vmOrder(a, b)));
    const chips = `<div class="chips" role="group">${filters
      .map(([k, l, n]) => `<button type="button" class="fchip${k === f ? " on" : ""}" aria-pressed="${k === f}" data-key="f-${k}" data-action="filter" data-filter="${k}">${esc(l)} · ${n}</button>`)
      .join("")}</div>`;
    const rows = shown.map(({ vm, info }) => this._vmRow(vm, info)).join("");
    return this._section("vms", ICONS.vm, this._t("virtual_machines"), `${vs.running}/${vs.total}`, `${chips}<div class="list">${rows || `<div class="empty">${esc(this._t("no_match"))}</div>`}</div>`);
  }

  // A datastore: used %, free and total. ESXi Stats: the sensor's attributes (GB); generic: a % sensor, or used / free
  // and total sensors in any data unit.
  _ds(ds) {
    const loc = this._loc();
    const s = this._s(ds.entity);
    const a = s?.attributes || {};
    if ("total_space_gb" in a) {
      const total = toNum(a.total_space_gb);
      const free = toNum(a.free_space_gb);
      const pct = total && free !== null ? (100 * (total - free)) / total : null;
      return {
        pct,
        text: total && free !== null ? `${fmtBytes(free * GIB, loc)} ${this._t("free")} / ${fmtBytes(total * GIB, loc)}` : this._t("state_unknown"),
        type: a.type ? String(a.type).toUpperCase() : null,
        id: ds.entity,
        down: String(a.status ?? "").toLowerCase() === "inaccessible",
      };
    }
    const n = (id) => this._num(id);
    const total = n(ds.total);
    const used = n(ds.used) ?? (total !== null && n(ds.free) !== null ? total - n(ds.free) : null);
    const pct = n(ds.entity) ?? (used !== null && total ? (100 * used) / total : null);
    const unit = this._s(ds.total)?.attributes?.unit_of_measurement || "";
    return {
      pct,
      text: used !== null && total ? `${fmtNum(used, loc, 1)} / ${fmtNum(total, loc, 1)} ${unit}`.trim() : pct !== null ? fmtPct(pct, loc) : this._t("state_unknown"),
      type: null,
      id: ds.entity || ds.used || ds.free,
    };
  }

  _datastores(host) {
    if (!host.datastores.length) return "";
    const rows = host.datastores
      .map((ds) => {
        const d = this._ds(ds);
        const cls = d.down ? "crit" : this._level("storage", d.pct);
        return `<div class="item ds" data-key="${esc(ds.id)}">
          <span class="avatar ${cls || "idle"}">${svgIcon(ICONS.datastore)}</span>
          <div class="main clickable ${cls}" role="button" tabindex="0" data-entity="${esc(d.id || "")}">
            <div class="title"><span>${esc(ds.name)}</span>${d.type ? `<span class="tag">${esc(d.type)}</span>` : ""}</div>
            <span class="v">${d.pct !== null ? fmtPct(d.pct, this._loc()) : ""}</span>
            ${bar(d.pct)}
            <div class="detail">${esc(d.down ? this._t("inaccessible") : d.text)}</div>
          </div>
        </div>`;
      })
      .join("");
    return this._section("datastores", ICONS.datastore, this._t("datastores"), String(host.datastores.length), `<div class="list">${rows}</div>`);
  }

  // The host itself: its power policy, maintenance mode and temperature, and its reboot and shutdown (ESXi Stats).
  _hostSection(host) {
    const e = host.entities;
    const fact = (k, v, id) =>
      v === null || v === undefined
        ? ""
        : `<div class="fact clickable" role="button" tabindex="0" data-entity="${esc(id)}"><div class="k">${esc(this._t(k))}</div><div class="v">${esc(v)}</div></div>`;
    const temp = this._num(e.temperature);
    const maint = this._val(e.maintenance);
    const facts = [
      fact("power_policy", this._val(e.power_policy), e.power_policy),
      fact("maintenance", maint === null ? null : this._t(/^(true|on|yes)$/i.test(maint) ? "yes" : "no"), e.maintenance),
      fact("temperature", temp !== null ? `${fmtNum(temp, this._loc(), 0)} °C` : null, e.temperature),
      fact("build", this._val(e.build), e.build),
    ].join("");
    const sw = this._s(e.power);
    const actions = [
      this._act(e.reboot, "host_reboot", ICONS.restart, this._t("reboot"), host.name),
      e.power && sw?.state === "on" && this._admin() && this._config.show_controls !== false
        ? `<button type="button" class="act danger" data-key="host-power" data-action="power" data-host="1" data-entity="${esc(e.power)}" data-label="${esc(host.name)}">${svgIcon(
            ICONS.power
          )}${esc(this._t("shut_down"))}</button>`
        : "",
    ].join("");
    if (!facts && !actions) return "";
    return this._section("host", ICONS.server, this._t("host"), "", `<div class="vm-detail host-detail">${facts ? `<div class="facts">${facts}</div>` : ""}${actions ? `<div class="actions">${actions}</div>` : ""}</div>`);
  }

  _section(key, icon, title, count, body) {
    const open = this._isOpen(key);
    return `<div>
      <div class="section-title fold ${open ? "" : "closed"}" role="button" tabindex="0" aria-expanded="${open}" data-action="fold" data-section="${key}">${svgIcon(icon)}${esc(
        title
      )}<span class="count">${esc(count)}</span>${svgIcon(ICONS.chevron, "chevron")}</div>
      ${open ? body : ""}
    </div>`;
  }
}
