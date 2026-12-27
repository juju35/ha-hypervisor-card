// ---------------------------------------------------------------------------
// Shared styles
// ---------------------------------------------------------------------------
import { ICONS, SOURCES } from "./core.js";
import { esc, fmtBytesPair, fmtLang, fmtNum, fmtPct, level, morph, normalizeConfig, sameSig, svgIcon, t, thresholds, tn, toNum, vmClass, vmPower } from "./helpers.js";

// One GiB: ESXi Stats reports its "GB" as binary gigabytes (bytes / 1024³).
export const GIB = 2 ** 30;
import { findHost, hostVms } from "./resolution.js";

export const BASE_STYLE = `
  :host { --hv-accent: #2f80d1; --hv-ok: var(--success-color, #43a047); --hv-warn: var(--warning-color, #ffa600);
          --hv-crit: var(--error-color, #db4437); --hv-idle: var(--secondary-text-color, #9e9e9e); }
  /* Query container: the header, the mini card rows and the gauges adapt to the card width (Sections view). */
  :host { display: block; }
  ha-card { overflow: hidden; container: hv-card / inline-size; }
  /* A size container has no content width: in a parent that sizes to its content (inline-block, "auto" grid
     column of layout-card / button-card) the card would fall to a few pixels. This empty, zero-height grid
     gives the card a natural (max-content) width of 300 px with no minimum (its min-content width is 0), so in
     a "1fr" grid column or a flex row, wrapped in a div or not, the card still shrinks to its track.
     contain-intrinsic-inline-size or a min-width on the host would be a minimum and overflow there. */
  :host::before { content: ""; display: grid; grid-template-columns: minmax(0, 300px); height: 0; }
  .icon { width: 18px; height: 18px; fill: currentColor; flex: none; }
  .muted { color: var(--secondary-text-color); }
  .clickable { cursor: pointer; }
  [role="button"]:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
  .ok { --c: var(--hv-ok); } .warn { --c: var(--hv-warn); } .crit { --c: var(--hv-crit); } .idle { --c: var(--hv-idle); }
  .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--c, var(--hv-ok)); flex: none; display: inline-block; }
  .chip { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500;
          background: color-mix(in srgb, var(--c, var(--hv-ok)) 15%, transparent); color: var(--c, var(--hv-ok)); }
  .bar { height: 4px; border-radius: 3px; background: var(--divider-color, rgba(127,127,127,.25)); overflow: hidden; }
  .bar > div { height: 100%; border-radius: 3px; background: var(--c, var(--hv-accent)); transition: width .6s ease; }
  .header { display: flex; align-items: center; gap: 10px; padding: 12px 12px 8px; }
  /* Tinted round icon, in the status colour like the chip; it opens the hypervisor's web UI (or the url option). */
  .logo { height: 40px; width: 40px; flex: none; border-radius: 50%; display: grid; place-items: center;
          color: var(--c, var(--hv-ok)); background: color-mix(in srgb, var(--c, var(--hv-ok)) 16%, transparent); }
  .logo .icon { width: 24px; height: 24px; fill: currentColor; }
  /* The title block takes what the chip and buttons leave (flex basis 0) and shrinks with an ellipsis down to
     a few characters; only then does the chip cut its label. */
  .titles { flex: 1 1 0; min-width: 5ch; }
  :host([hide-title]) .titles .name, :host([hide-subtitle]) .titles > .sub { display: none; }
  .header .chip { flex: 0 1 auto; min-width: 0; overflow: hidden; line-height: 16px; box-sizing: border-box; }
  /* Unavailable / unknown: the dot stays grey, the text takes the primary text colour (grey text on a grey
     tint would stay under 4.5:1). */
  .header .chip.idle { color: var(--primary-text-color); }
  .chip-label { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* Banner and classic header: the chip sits on the title line, right after the title, when the whole title and its
     whole label fit there. Otherwise the chip goes on its own line under the subtitle, and when even that is too tight
     only its dot is left (its text stays in title and aria-label). Decided by measure (see _fitPill). */
  .titles { display: flex; flex-direction: column; align-items: flex-start; container: hv-titles / inline-size; }
  .titles > * { max-width: 100%; }
  .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .trow .name { flex: 0 1 auto; min-width: 0; }
  .trow .chip { flex: none; max-width: none; }
  .titles.pill-below .trow { display: contents; }
  .titles.pill-below .trow .name, .titles.pill-below .trow .chip { max-width: 100%; }
  .titles.pill-below .trow .chip { order: 3; margin-top: 3px; }
  .titles.pill-dot .trow .chip { padding: 6px; } .titles.pill-dot .trow .chip .chip-label { display: none; }
  @container hv-card (max-width: 239px) {
    .header { gap: 6px; }
    /* The full card's icon draws smaller; the mini card's keeps its 40 px, compact or detailed view. */
    :host(:not([mini])) .header .logo { height: 32px; width: 32px; }
    :host(:not([mini])) .header .logo .icon { width: 18px; height: 18px; }
  }
  /* At 200 px or less, only the coloured dot, in an 18 px chip that no longer shrinks: its text stays in title and
     aria-label. */
  @container hv-card (max-width: 200px) {
    .header .chip { flex: none; padding: 6px; }
    .header .chip .chip-label { display: none; }
  }
  .name { font-size: 16px; font-weight: 500; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .warning { padding: 16px; color: var(--hv-warn); }
  .zoom { all: unset; flex: none; cursor: pointer; width: 24px; height: 24px; margin: -4px;
          border-radius: 50%; display: grid; place-items: center; color: var(--secondary-text-color); }
  .zoom .icon { width: 16px; height: 16px; }
  .zoom:hover { background: color-mix(in srgb, var(--secondary-text-color) 16%, transparent); color: var(--primary-text-color); }
  .zoom:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
`;

// Appended last to every card style: with "reduce motion" set in the OS / browser, bars, gauge rings and
// section chevrons jump to their new value instead of animating (!important beats every earlier rule).
export const MOTION_STYLE = `
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition: none !important; animation: none !important; }
  }
`;

// In-card confirmation popup, as in the other ha-* cards (ha-vacuum-card, ha-system-monitor-card): a backdrop
// over the card with a small dialog at the top of the card, so it stays in view when the card is long.
// window.confirm() is blocking and silently neutralised in some webviews; this popup is neither.
// ---------------------------------------------------------------------------
// Illustrated header: a server rack with its virtual machines floating beside it, at the right of a 90 px banner
// (200 × 80 picture over a 10 px floor strip). The left of the banner is open sky for the icon and the title.
// ---------------------------------------------------------------------------

// The width of an element's whole text in fractional pixels, even while it is cut with an ellipsis (0 when hidden).
export const textWidth = (el) => {
  if (!el?.getClientRects?.().length || typeof document.createRange !== "function") return 0;
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect().width;
};

// Night picture: forced by illustration_theme, else Home Assistant's dark theme alone (a light theme keeps the day
// picture after sunset).
export const hvIsNight = (hass, config) => {
  const theme = config?.illustration_theme;
  if (theme === "night") return true;
  if (theme === "day") return false;
  return !!hass?.themes?.darkMode;
};


// The rack's units, top to bottom: the y of each 1U server; HV_STOP_ORDER is the order in which their status LEDs
// turn grey as VMs stop, HV_SICK the one that blinks red when a VM is in alert.
export const HV_UNITS = [12, 27, 42, 57];
export const HV_STOP_ORDER = [3, 1, 2, 0];
export const HV_SICK = 1;
// The VMs floating beside the rack: [x, y, title bar colour, delay of their bob in s].
export const HV_WINDOWS = [
  [84, 26, "#7f77dd", 0],
  [76, 46, "#43a047", 0.8],
  [98, 58, "#2f80d1", 1.6],
];

// state: running | stopped (some VMs off, `stoppedShare` of them) | warning (maintenance, licence) | alert (a VM in
// red) | offline | unknown. `uid` keeps the ids of each card's gradients apart on a page with several cards.
export const hvScene = (uid, night, state, stoppedShare = 0) => {
  const down = state === "offline" || state === "unknown";
  const grey = down
    ? HV_UNITS.length
    : state === "stopped"
      ? Math.min(HV_UNITS.length - 1, Math.max(1, Math.round(stoppedShare * HV_UNITS.length)))
      : 0;
  const greyed = new Set(HV_STOP_ORDER.slice(0, grey));
  const off = night ? "#3a4352" : "#7d8894";
  const units = HV_UNITS.map((y, i) => {
    const sick = state === "alert" && i === HV_SICK;
    const warn = state === "warning" && i === HV_SICK;
    const led = sick ? "#e5484d" : warn ? "#f5a524" : greyed.has(i) ? off : "#43d17a";
    return `<g class="hv-unit"><rect x="134" y="${y}" width="48" height="11" rx="1.5" fill="${night ? "#3b4758" : "#4b5a6c"}"/>
      <path d="M138 ${y + 3.5}h20M138 ${y + 6.5}h20" stroke="${night ? "#2a3442" : "#33414f"}" stroke-width="1"/>
      <circle class="hv-led${sick || warn ? " hv-blink" : ""}" cx="172" cy="${y + 5.5}" r="1.7" fill="${led}"/>
      <circle class="${down || greyed.has(i) ? "" : "hv-act"}" style="animation-delay:${(i * 0.35).toFixed(2)}s" cx="177" cy="${y + 5.5}" r="1.7" fill="${down || greyed.has(i) ? off : "#4aa8ff"}"/></g>`;
  }).join("");
  const offWindows = down ? HV_WINDOWS.length : state === "stopped" ? Math.max(1, Math.round(stoppedShare * HV_WINDOWS.length)) : 0;
  const windows = HV_WINDOWS.map(([x, y, c, delay], i) => {
    const isOff = i < offWindows;
    const alert =
      state === "alert" && i === 1
        ? `<g class="hv-blink"><circle cx="20" cy="1" r="3.6" fill="#e5484d"/><path d="M20 -.9v2.4M20 2.8v.2" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/></g>`
        : "";
    return `<g transform="translate(${x} ${y})"><g class="${down ? "" : "hv-float"}" style="animation-delay:${delay}s">
      <rect width="22" height="15" rx="2" fill="${night ? "#1f2b3d" : "#ffffff"}" stroke="${night ? "#5b6b82" : "#8aa0b4"}" stroke-width=".8"/>
      <rect width="22" height="3.8" rx="1.5" fill="${isOff ? off : c}"/>
      <path d="M4 8h9M4 11h6" stroke="${isOff ? off : night ? "#6f86a6" : "#b9c7d4"}" stroke-width="1.2" stroke-linecap="round"/>${alert}</g></g>`;
  }).join("");
  const links = down
    ? ""
    : `<path class="hv-link" d="M106 34 C118 34 120 30 134 30M98 54 C116 54 120 48 134 48M120 66 C126 66 128 62 134 62" stroke="${night ? "#4f7fb8" : "#7fb3e6"}" stroke-width="1" fill="none" stroke-dasharray="2 3"/>`;
  const stars = night
    ? `<g fill="#fff" opacity=".8">${[[12, 8], [44, 18], [92, 6], [118, 14], [70, 30], [30, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".6"/>`).join("")}</g>`
    : "";
  const sun = night
    ? `<circle cx="40" cy="14" r="5.5" fill="#f3eed2"/><circle cx="42.5" cy="12" r="4.5" fill="#13254a"/>`
    : `<circle cx="40" cy="14" r="9" fill="#ffd65a" opacity=".28"/><circle cx="40" cy="14" r="6" fill="#ffd65a"/>`;
  return `<svg class="hv-scene hv-${state}" viewBox="0 0 200 80" preserveAspectRatio="xMaxYMax meet" aria-hidden="true" focusable="false">
    <defs><linearGradient id="hv-rack-${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${night ? "#222c3a" : "#2f3b4a"}"/><stop offset="1" stop-color="${night ? "#1a222e" : "#26303d"}"/></linearGradient></defs>
    ${stars}${sun}<g transform="translate(72 14)"><g class="hv-cloud"><g transform="scale(.55)"><g class="puff"><circle cx="-17" cy="0" r="7.5"/><circle cx="-8" cy="-7" r="9.5"/><circle cx="5" cy="-10" r="12"/><circle cx="17" cy="-3" r="9"/><circle cx="25" cy="2" r="5.6"/><rect x="-25" y="-2" width="56" height="9.6" rx="4.8"/></g><path class="hi" d="M-15 -6a9 9 0 0 1 9 -7M-1 -17a11 11 0 0 1 9 -2.4"/><path class="lo" d="M-7 3a7 7 0 0 1 9 -5M9 4a8 8 0 0 1 9 -6"/></g></g></g>
    ${links}
    <rect x="128" y="5" width="60" height="75" rx="3" fill="url(#hv-rack-${uid})"/>
    <rect x="131" y="8" width="54" height="66" rx="1.5" fill="${night ? "#151c26" : "#1f2833"}"/>
    ${units}
    ${windows}
    ${down ? `<g class="hv-zz" fill="${night ? "#a9c4ff" : "#3b5b78"}" font-size="7" font-family="sans-serif"><text x="114" y="20">z</text><text x="108" y="13" font-size="5">z</text></g>` : ""}
  </svg>`;
};

// The banner: sky gradient (day / night), the scene at the right, the floor strip at the bottom, the header
// (icon, title, subtitle, chip) on the sky at the left. 90 px on the full card and the mini card.
export const HV_BANNER_STYLE = `
  .banner { position: relative; height: 90px; overflow: hidden; color: #0d2a45;
            background: linear-gradient(90deg, #f1f8ff 0%, #e2f1fd 34%, #b9def8 70%, #9fd0f3 100%); }
  .banner.night { color: #fff; background: linear-gradient(90deg, #1b2f52 0%, #15284a 36%, #0f1f3d 72%, #0a1830 100%); }
  /* The scene leaves the text at least 230 px (icon, a few characters of the title, the whole chip), smaller on a
     narrower card, anchored on the floor strip at the bottom right. */
  .hv-scene { position: absolute; right: 0; bottom: 10px; height: 80px; width: clamp(0px, calc(100% - 230px), 200px);
              -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 14%); mask-image: linear-gradient(90deg, transparent 0, #000 14%); }
  .hv-ground { position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: #9aa1a9; box-shadow: inset 0 2px 0 #b5bbc2; }
  .night .hv-ground { background: #2c323b; box-shadow: inset 0 2px 0 #3a414c; }
  /* Centred on the sky above the quay, at its own height: the chip still lines up with the title line. */
  .banner .header { position: absolute; left: 0; top: calc(50% - 5px); transform: translateY(-50%); right: clamp(0px, calc(100% - 230px), 200px);
                    padding: 0 8px 0 12px; box-sizing: border-box; }
  .banner .name { font-weight: 500; }
  .banner .sub { color: #3b5b78; }
  .banner.night .sub { color: rgba(255,255,255,.78); }
  /* The round icon on the sky: a light tile, the icon in the status colour (lighter at night). */
  .banner .logo { background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--c) 22%, transparent); }
  .banner.night .logo { color: color-mix(in srgb, var(--c) 72%, #fff); background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
  .banner .chip { background: color-mix(in srgb, var(--c) 18%, rgba(255,255,255,.78)); color: color-mix(in srgb, var(--c) 45%, #0d2a45); }
  .banner.night .chip { background: color-mix(in srgb, var(--c) 30%, rgba(8,18,38,.55)); color: color-mix(in srgb, var(--c) 35%, #ffffff); }
  .banner > .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; margin: 0; width: 24px; height: 24px; color: #33506b;
                    background: rgba(255,255,255,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
  .banner.night > .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
  .banner > .zoom:hover { background: rgba(255,255,255,.75); color: #33506b; }
  .banner.night > .zoom:hover { background: rgba(255,255,255,.22); color: #fff; }
  /* The classic header ended with 8 px of padding: the content keeps that gap under the floor strip. */
  .banner + .content { padding-top: 10px; }
  .banner + .content:empty { display: none; }
  /* Narrow card (a phone in portrait is often 320-359 px): the scene shrinks beside the text; below 320 px it would be too small, the sky alone stays. */
  @container hv-card (max-width: 319px) { .hv-scene { display: none; } .banner .header { right: 0; } :host([mini]) .banner .header { right: 30px; } }
  .hv-cloud .puff { fill: #f1f7fd; } .hv-cloud .hi, .hv-cloud .lo { fill: none; stroke: #fff; stroke-width: 1.6; stroke-linecap: round; } .hv-cloud .lo { stroke: #b7cfe6; opacity: .75; }
  .hv-cloud { animation: hv-drift 4s ease-in-out infinite alternate; }
  .night .hv-cloud .puff { fill: #485c7e; } .night .hv-cloud .hi { opacity: .22; } .night .hv-cloud .lo { stroke: #2c3c5b; }
  .hv-float { animation: hv-float 3.2s ease-in-out infinite; }
  .hv-act { animation: hv-act 1.6s steps(2, jump-none) infinite; }
  .hv-blink { animation: hv-blink 1.2s ease-in-out infinite; }
  .hv-link { animation: hv-flow 1.2s linear infinite; }
  .hv-zz { animation: hv-blink 2.4s ease-in-out infinite; }
  .hv-offline .hv-unit, .hv-unknown .hv-unit { filter: saturate(.25); }
  @keyframes hv-drift { to { transform: translateX(4px); } }
  @keyframes hv-float { 50% { transform: translateY(-1.5px); } }
  @keyframes hv-act { 50% { opacity: .2; } }
  @keyframes hv-blink { 50% { opacity: .25; } }
  @keyframes hv-flow { to { stroke-dashoffset: -10; } }
`;

export const DIALOG_STYLE = `
  ha-card.dialog-open { position: relative; min-height: 150px; }
  .backdrop { position: absolute; inset: 0; background: rgba(0,0,0,.45); display: flex; align-items: flex-start; justify-content: center;
              padding-top: 12px; box-sizing: border-box; z-index: 9; border-radius: inherit; }
  .modal { background: var(--card-background-color, #1c1c1c); color: var(--primary-text-color); width: min(92%, 340px); max-height: calc(100% - 24px);
           box-sizing: border-box; border-radius: 14px; padding: 16px; box-shadow: 0 8px 30px rgba(0,0,0,.4); display: flex; flex-direction: column; gap: 12px; }
  .modal .msg { font-size: 14px; line-height: 1.4; }
  .modal-actions { display: flex; justify-content: flex-end; gap: 8px; }
  /* No filled button (ha-* charter): an outline on a see-through face, the same size as before (border-box, 1 px less
     padding); the confirmation shows by its accent outline and text. */
  .modal-actions .btn { box-sizing: border-box; border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent);
                        border-radius: 18px; padding: 7px 13px; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
                        background: transparent; color: var(--primary-text-color); }
  .modal-actions .btn:hover { background: color-mix(in srgb, var(--primary-color, #03a9f4) 8%, transparent);
                              border-color: color-mix(in srgb, var(--primary-color, #03a9f4) 40%, transparent); }
  .modal-actions .btn.primary { border-color: color-mix(in srgb, var(--primary-color, #03a9f4) 60%, transparent);
                                color: color-mix(in srgb, var(--primary-color, #03a9f4) 40%, var(--primary-text-color, #212121)); }
  .modal-actions .btn:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
`;

// After the confirmation popup closes, clicks on the card are ignored for this long: the second click of a
// double click on OK would otherwise land on what lies under the button.
export const CONFIRM_GUARD_MS = 400;

// A click inside a dialog (more-info opened from the card, say) is not a click outside the card.
export const inDialog = (ev) => ev.composedPath().some((n) => ["ha-more-info-dialog", "ha-dialog", "dialog"].includes(n.localName));

// "A click elsewhere" is caught on the pointer, not only on the click event: on iOS (Safari and the companion app) a
// tap on something that is not clickable (the background, an empty spot, a card with no action) sends no click to the
// page. It counts when the press and the release are both outside the card (a slider dragged out of the card does not
// fold it), and a scroll does not count (the browser cancels the pointer). Keyboard clicks still go through the click
// event. `tap(ev)` (a press and a release at the same spot) is for the tests.
export const watchOutside = (isOut, handler) => {
  let downOutside = false;
  const onDown = (ev) => {
    downOutside = isOut(ev);
  };
  const onUp = (ev) => {
    if (downOutside && isOut(ev)) handler(ev);
    downOutside = false;
  };
  const onClick = (ev) => {
    if (ev.detail === 0 && isOut(ev)) handler(ev);
  };
  return {
    on() {
      document.addEventListener("pointerdown", onDown, true);
      document.addEventListener("pointerup", onUp, true);
      document.addEventListener("click", onClick, true);
    },
    tap(ev) {
      onDown(ev);
      onUp(ev);
    },
    off() {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("click", onClick, true);
    },
  };
};

// Sparkline of a series of { t, v } points (24 h of usage ending at `end`), scaled from 0 to its peak; nothing
// under two points. Points sit on a real time axis: x is their time within the 24 h window, so a missing stretch
// (recorder stopped, sensor unavailable) is a gap — the line and area are broken where two consecutive points
// are more than two sampling periods apart, instead of being joined across the hole.
export const HIST_PERIOD = 5 * 60000;
export const HIST_REFRESH = HIST_PERIOD;
export const HIST_WINDOW = 864e5;
// "· 24 h 2 % – 34 %": a curve's lowest and highest percent, for a tooltip (the curve itself has no scale); "" without one.
export function rangeText(points, loc) {
  if (!points || points.length < 2) return "";
  const vs = points.map((p) => p.v);
  return ` · 24 h ${fmtPct(Math.min(...vs), loc)} – ${fmtPct(Math.max(...vs), loc)}`;
}

// While the first history answer is on its way: the sparkline's box without a curve, so the card has its final height
// from the first render and does not grow (moving the page under it) when the statistics arrive.
export const HIST_WAIT = Object.freeze([]);
export function spark(points, end, max) {
  if (points === HIST_WAIT) return `<svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"></svg>`;
  if (!points || points.length < 2) return "";
  const peak = max || Math.max(...points.map((p) => p.v)) || 1;
  const x = (t) => Math.max(0, Math.min(100, (100 * (t - (end - HIST_WINDOW))) / HIST_WINDOW)).toFixed(2);
  const y = (v) => (30 - (Math.min(Math.max(0, v), peak) / peak) * 28).toFixed(2);
  const segs = [];
  for (const [i, p] of points.entries()) {
    if (!i || p.t - points[i - 1].t > 2 * HIST_PERIOD) segs.push([]);
    segs.at(-1).push(p);
  }
  // A lone point between two gaps gets a short stroke, so it stays visible.
  const line = segs.map((g) => `M${g.map((p) => `${x(p.t)},${y(p.v)}`).join("L")}${g.length === 1 ? "h0.4" : ""}`).join("");
  const area = segs.map((g) => `M${x(g[0].t)},30L${g.map((p) => `${x(p.t)},${y(p.v)}`).join("L")}L${x(g.at(-1).t)},30Z`).join("");
  return `<svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path class="spark-a" d="${area}"/><path class="spark-l" d="${line}"/></svg>`;
}

export let _hvUid = 0;


export class HypervisorBase extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._html = "";
    // Unique per card: keeps the illustration's SVG ids apart when several cards share a page.
    this._uid = ++_hvUid;
    // No rewrite of the card between a press and its click: Home Assistant updates the card several times a second,
    // and a rewrite under the pointer replaces the element pressed, so that the click lands on the card itself and
    // does nothing. The update held back is drawn once released: by the click (registered before the card's own
    // handler, which renders at once), else right after the release.
    this._onPress = () => {
      this._pressing = true;
      window.addEventListener("pointerup", this._onPressEnd, true);
      window.addEventListener("pointercancel", this._onPressEnd, true);
    };
    this._onPressEnd = () => {
      window.removeEventListener("pointerup", this._onPressEnd, true);
      window.removeEventListener("pointercancel", this._onPressEnd, true);
      setTimeout(() => {
        this._pressing = false;
        if (this._dirty) this._update();
      }, 0);
    };
    this._onPressClick = () => {
      this._pressing = false;
    };
    this.shadowRoot.addEventListener("pointerdown", this._onPress);
    this.shadowRoot.addEventListener("click", this._onPressClick);
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    // Keyboard access: Enter or Space on a focusable non-button element acts as a click.
    this.shadowRoot.addEventListener("keydown", (ev) => {
      if ((ev.key === "Enter" || ev.key === " ") && ev.target.getAttribute?.("role") === "button") {
        ev.preventDefault();
        ev.target.click();
      }
    });
    // Escape closes the confirmation popup (as Cancel). Listened on the window while the popup is open:
    // a re-render or a click on its text can take the focus out of the card.
    // Tab and Shift+Tab stay on the popup's two buttons while it is open.
    this._onKey = (ev) => {
      if (!this._confirm) return;
      if (ev.key === "Tab") {
        const btns = [...(this.shadowRoot.querySelectorAll?.(".modal .btn") || [])];
        if (!btns.length) return;
        ev.preventDefault();
        const i = btns.indexOf(this.shadowRoot.activeElement);
        btns[(i + (ev.shiftKey ? -1 : 1) + btns.length) % btns.length].focus({ preventScroll: true });
        return;
      }
      if (ev.key !== "Escape") return;
      ev.stopPropagation();
      this._closeConfirm();
    };
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    // Render only when a state the card shows has changed, not on every state change of Home Assistant.
    const sig = this._signature();
    if (sameSig(sig, this._sig)) return;
    this._update(sig);
  }

  get hass() {
    return this._hass;
  }

  // A tap elsewhere on the page folds the sections back to their defaults (as in ha-carburants-france). On the
  // release, not the press: folding on press would shift the layout under the pointer before the click.
  connectedCallback() {
    this._outside ??= watchOutside(
      (ev) => !ev.composedPath().includes(this) && !inDialog(ev),
      () => {
        const foldsOpen = (this._folds && Object.keys(this._folds).length) || this._openVm || this._vmFilter;
        if (!foldsOpen && !this._confirm) return;
        // Closed by a click elsewhere on the page: the focus goes where that click put it.
        if (this._confirm) this._closeConfirm(false);
        if (foldsOpen) {
          this._folds = {};
          this._openVm = null;
          this._vmFilter = null;
          this._update();
        }
      },
    );
    this._outside.on();
    // A new width (or the web font loaded): the status pill is fitted again, in the next frame.
    if (typeof ResizeObserver === "function") {
      this._pillResize ??= new ResizeObserver((entries) => {
        // The exact width: a CSS breakpoint crossed by a fraction of a pixel changes the header too.
        const w = entries.at(-1).contentRect.width;
        if (w === this._pillWidth) return;
        this._pillWidth = w;
        cancelAnimationFrame(this._pillFrame);
        this._pillFrame = requestAnimationFrame(() => this._fitPill());
      });
      this._pillResize.observe(this);
    }
    document.fonts?.ready?.then(() => this._fitPill());
    // Back on the page after leaving it: rendered again in its default state.
    if (this._hass && this._config) this._update();
  }

  disconnectedCallback() {
    this._pillResize?.disconnect();
    this._pillWidth = null;
    this._pressing = this._dirty = false;
    window.removeEventListener("pointerup", this._onPressEnd, true);
    window.removeEventListener("pointercancel", this._onPressEnd, true);
    this._outside?.off();
    window.removeEventListener("keydown", this._onKey);
    // Left (another dashboard view, a conditional card hidden): back to the defaults, so that the card does not come
    // back unfolded or with its popup open.
    this._folds = {};
    this._openVm = null;
    this._vmFilter = null;
    this._confirm = null;
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this._config = normalizeConfig(config);
    // show_title / show_subtitle: the header's title / subtitle, hidden by the stylesheet
    this.toggleAttribute?.("hide-title", config.show_title === false);
    this.toggleAttribute?.("hide-subtitle", config.show_subtitle === false);
    this._folds = {};
    this._openVm = null;
    this._vmFilter = null;
    this._html = "";
    this._update();
  }

  _t(key, vars) {
    return t(this._hass, this._config, key, vars);
  }

  _tn(key, n, oneKey) {
    return tn(this._hass, this._config, key, n, oneKey);
  }

  // Locale of the numbers: the card's language, with Home Assistant's region when it matches.
  _loc() {
    return fmtLang(this._hass, this._config);
  }

  // Class of a CPU or memory usage against its thresholds (configured or default): ok, warn or crit.
  _level(metric, v) {
    return level(v, ...thresholds(this._config, metric));
  }

  _s(id) {
    return id ? this._hass.states[id] : undefined;
  }

  // What the render depends on: registries, language, the user's rights and the states of the host, its VMs and
  // its datastores.
  _signature() {
    const h = this._hass;
    const sig = [h.entities, h.devices, h.language, h.locale?.language, !!h.themes?.darkMode, h.user?.is_admin];
    const { host } = findHost(h, this._config);
    if (!host) return sig;
    for (const id of Object.values(host.entities)) sig.push(h.states[id]);
    for (const vm of host.vms) for (const id of Object.values(vm.entities)) sig.push(h.states[id]);
    for (const ds of host.datastores) for (const k of ["entity", "used", "total", "free"]) if (ds[k]) sig.push(h.states[ds[k]]);
    return sig;
  }

  _update(sig) {
    if (!this._hass || !this._config) return;
    // Held back under a press (see the constructor): drawn once released.
    if (this._pressing) {
      this._dirty = true;
      return;
    }
    this._dirty = false;
    this._sig = sig ?? this._signature();
    let html = this._render();
    if (this._confirm)
      html = html.replace(/<ha-card>([\s\S]*)<\/ha-card>\s*$/, (_, inner) => `<ha-card class="dialog-open">${inner}${this._confirmHtml()}</ha-card>`);
    if (html !== this._html) {
      this._html = html;
      morph(this.shadowRoot, html);
    }
    this._fitPill();
  }

  // A pill on a line of its own leaves it for a moment to be measured: the card keeps the height it had before the
  // drawing meanwhile, or a page scrolled to its end would move up.
  _fitPill() {
    const { style } = this;
    if (style) style.minHeight = `${this._fitHeight || 0}px`;
    this._measurePill();
    if (!style) return;
    style.minHeight = "";
    this._fitHeight = this.offsetHeight;
  }

  // The status pill goes on the title row, right after the title, only when the whole title and the pill's whole
  // label fit there; otherwise it takes its own line under the subtitle (.pill-below) and the title keeps its row
  // (cut only when it does not fit alone). The subtitle then keeps one line (its whole text in its tooltip), and when
  // the block still runs out of the banner or into its ground strip, or the label does not fit its own line, the pill
  // keeps its dot alone (.pill-dot, the label in its tooltip and aria-label). Measured after each render and on each
  // new width, never by a fixed width, so that every language fits.
  _measurePill() {
    // Home Assistant's <ha-card> (a Lit element) shows its content only from its first update, a microtask after it
    // is connected: measured before, everything is 0 px wide and the pill lands on the wrong line. Fitted then.
    const haCard = this.shadowRoot?.querySelector?.("ha-card");
    if (haCard && haCard.hasUpdated === false) {
      this._pillWait ??= (haCard.updateComplete?.then ? haCard.updateComplete : new Promise((r) => requestAnimationFrame(r))).then(() => {
        this._pillWait = null;
        this._fitPill();
      });
      return;
    }
    for (const t of this.shadowRoot?.querySelectorAll?.(".titles") || []) {
      const chips = [...t.querySelectorAll(".chip")];
      if (!chips[0]?.getBoundingClientRect) continue;
      t.classList.remove("pill-below", "pill-dot");
      const sub = t.querySelector(".sub");
      sub?.removeAttribute("title");
      if (!chips[0].querySelector(".chip-label")?.getClientRects().length) continue;
      const avail = t.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(chips[0].parentElement).columnGap) || 0;
      const widths = chips.map((c) => {
        const cs = getComputedStyle(c);
        return c.getBoundingClientRect().width + (parseFloat(cs.marginLeft) || 0) + (parseFloat(cs.marginRight) || 0);
      });
      if (textWidth(t.querySelector(".name")) + widths.reduce((w, c) => w + gap + c, 0) <= avail + 0.01) continue;
      t.classList.add("pill-below");
      if (sub && sub.scrollWidth > sub.clientWidth) sub.title = sub.textContent.trim();
      const banner = t.closest(".banner");
      const box = banner?.getBoundingClientRect();
      const floor = banner?.querySelector(".hv-ground")?.getBoundingClientRect().top ?? box?.bottom;
      const r = t.getBoundingClientRect();
      const out = box && (r.top < box.top - 0.5 || r.bottom > floor + 0.5);
      const room = avail;
      if (out || widths.some((w) => w > room + 0.01)) t.classList.add("pill-dot");
    }
  }

  // Service call whose failure is logged (Home Assistant already shows a toast) instead of left unhandled.
  _call(domain, service, data) {
    return Promise.resolve()
      .then(() => this._hass.callService(domain, service, data))
      .catch((err) => console.error(`hypervisor-card: ${domain}.${service} failed`, err));
  }


  // Actions are for administrators only (as on ha-proxmox): a user who is not one sees the values, no button.
  _admin() {
    return this._hass?.user?.is_admin !== false;
  }

  // Runs an action entity: a button (or input_button) is pressed, a script started, a switch toggled.
  _run(entity) {
    const domain = entity.split(".")[0];
    if (domain === "button" || domain === "input_button") return this._call(domain, "press", { entity_id: entity });
    if (domain === "script") return this._call("script", "turn_on", { entity_id: entity });
    return this._call("homeassistant", "toggle", { entity_id: entity });
  }

  _onClick(ev) {
    const path = ev.composedPath();
    const el = path.find((n) => n.dataset && (n.dataset.entity || n.dataset.action));
    // Just closed: the rest of a double click on OK does nothing.
    if (!this._confirm && Date.now() - (this._confirmClosedAt ?? 0) < CONFIRM_GUARD_MS) {
      ev.stopPropagation();
      return;
    }
    // Confirmation popup open: only its buttons and the backdrop itself (outside the dialog) act.
    if (this._confirm) {
      ev.stopPropagation();
      const action = el?.dataset.action;
      if (action === "confirm_ok") {
        const { run } = this._confirm;
        this._closeConfirm();
        run();
      } else if (action === "confirm_cancel" || (action === "confirm_backdrop" && path[0] === el)) {
        this._closeConfirm();
      }
      return;
    }
    if (!el) return;
    ev.stopPropagation();
    const { action, entity, label } = el.dataset;
    if (action === "fold") {
      this._folds = { ...this._folds, [el.dataset.section]: !this._isOpen(el.dataset.section) };
      this._update();
    } else if (action === "vm") {
      // One VM unfolded at a time; a second click folds it back.
      this._openVm = this._openVm === el.dataset.vm ? null : el.dataset.vm;
      this._update();
    } else if (action === "filter") {
      this._vmFilter = el.dataset.filter;
      this._update();
    } else if (action === "snapshots") {
      // The Snapshots tile: the VM list, open, on the VMs that have some.
      this._folds = { ...this._folds, vms: true };
      this._vmFilter = "snapshots";
      this._update();
    } else if (action === "power") {
      // A VM or host power switch: off → on at once, on → off after a confirmation. Unavailable: nothing.
      const state = this._s(entity)?.state;
      if (!this._admin() || (state !== "on" && state !== "off")) return;
      if (state === "off") this._call("switch", "turn_on", { entity_id: entity });
      else
        this._openConfirm(
          { text: this._t(el.dataset.host ? "confirm_host_shutdown" : "confirm_shutdown", { name: label }), ok: this._t("shut_down"), run: () => this._call("switch", "turn_off", { entity_id: entity }) },
          { action, entity }
        );
    } else if (action === "run") {
      // Reboot, snapshot, snapshot removal: always confirmed.
      if (!this._admin() || this._s(entity)?.state === "unavailable") return;
      const kind = el.dataset.kind;
      this._openConfirm(
        { text: this._t(`confirm_${kind}`, { name: label }), ok: this._t(`do_${kind}`), run: () => this._run(entity) },
        { action, entity }
      );
    } else if (entity) {
      this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: entity }, bubbles: true, composed: true }));
    }
  }

  // Sections are collapsed until clicked, unless expand_<key> is set.
  _isOpen(key) {
    return this._folds?.[key] ?? this._config[`expand_${key}`] === true;
  }


  _openConfirm(confirm, from) {
    this._confirm = { ...confirm, from };
    window.addEventListener("keydown", this._onKey);
    this._update();
    // preventScroll: opening the popup must not bring a scrolled page back to the card.
    this.shadowRoot.querySelector?.(".modal .primary")?.focus({ preventScroll: true });
  }

  _closeConfirm(restoreFocus = true) {
    const from = this._confirm?.from;
    this._confirm = null;
    this._confirmClosedAt = Date.now();
    window.removeEventListener("keydown", this._onKey);
    this._update();
    // Looked up again after the render: the opening button may have been re-created meanwhile (entity ids
    // hold only [a-z0-9_.], safe in the selector).
    if (restoreFocus && from)
      this.shadowRoot
        .querySelector?.(`[data-action="${from.action}"][data-entity="${from.entity}"]`)
        ?.focus({ preventScroll: true });
  }

  _confirmHtml() {
    const c = this._confirm;
    return `<div class="backdrop" data-action="confirm_backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-msg">
        <div class="msg" id="confirm-msg">${esc(c.text)}</div>
        <div class="modal-actions">
          <button type="button" class="btn" data-action="confirm_cancel">${esc(this._t("cancel"))}</button>
          <button type="button" class="btn primary" data-action="confirm_ok">${esc(c.ok)}</button>
        </div>
      </div>
    </div>`;
  }

  // Icon target: url option, else the web UI advertised by the integration (the host device's configuration_url),
  // else the website of the source.
  _logoUrl(host) {
    // Only http(s) addresses: any other scheme (javascript:…) would run on a click on the icon.
    const url = this._config.url;
    if (/^https?:\/\//i.test(url || "")) return url;
    const conf = this._hass.devices?.[host.id]?.configuration_url;
    if (/^https?:\/\//i.test(conf || "")) return conf;
    return SOURCES[host.source].site;
  }

  // A state as a value, null while unknown, unavailable or "n/a".
  _val(id) {
    const st = this._s(id)?.state;
    return st === undefined || st === null || st === "" || st === "unknown" || st === "unavailable" || /^n\/?a$/i.test(st) ? null : st;
  }

  _num(id) {
    return toNum(this._val(id));
  }

  // Host power: online, offline, standby or maintenance — or null when the card cannot tell.
  _power(host) {
    const e = host.entities;
    if (/^(true|on|yes)$/i.test(String(this._val(e.maintenance) ?? ""))) return "maintenance";
    const raw = this._val(e.status);
    if (raw === null) {
      // No status entity (generic): online while some value comes in.
      if (e.status) return null;
      const any = Object.values(e).some((id) => this._val(id) !== null);
      return any ? "online" : null;
    }
    const v = raw.toLowerCase();
    if (/^(poweredon|on|online|ok|running|normal|healthy|up|connected|true|green)$/.test(v)) return "online";
    if (/^(standby|standby_mode)$/.test(v)) return "standby";
    if (/^(poweredoff|off|offline|down|disconnected|false|critical|red|stopped)$/.test(v)) return "offline";
    return "online";
  }

  // Licence: days left (an integer), "never", or null; ESXi Stats keeps them in its licence sensor's attributes.
  _license(host) {
    const s = this._s(host.entities.license);
    if (!s) return null;
    const a = s.attributes || {};
    const raw = a.expiration_days ?? s.state;
    if (String(raw).toLowerCase() === "never") return { days: "never", id: s.entity_id };
    const days = toNum(raw);
    if (days !== null) return { days, id: s.entity_id };
    const st = String(s.state).toLowerCase();
    return st === "expired" ? { days: 0, id: s.entity_id } : null;
  }

  _licenseClass(lic) {
    if (!lic || lic.days === "never") return "ok";
    return lic.days < 1 ? "crit" : lic.days <= 30 ? "warn" : "ok";
  }

  // CPU, memory and storage of the host in %, with their detail lines and the entities they open.
  _hostStats(host) {
    const e = host.entities;
    const loc = this._loc();
    if (host.source === "generic") {
      return {
        cpu: this._num(e.cpu_pct),
        mem: this._num(e.mem_pct),
        storage: this._num(e.storage_pct),
        cpuId: e.cpu_pct,
        memId: e.mem_pct,
        storageId: e.storage_pct,
      };
    }
    const used = this._num(e.cpu_used_ghz);
    const total = this._num(e.cpu_total_ghz);
    const mUsed = this._num(e.mem_used_gb);
    const mTotal = this._num(e.mem_total_gb);
    return {
      cpu: used !== null && total ? (100 * used) / total : null,
      mem: mUsed !== null && mTotal ? (100 * mUsed) / mTotal : null,
      storage: null,
      cpuSub: used !== null && total ? `${fmtNum(used, loc, 1)} / ${fmtNum(total, loc, 1)} GHz` : "",
      memSub: mUsed !== null && mTotal ? fmtBytesPair(mUsed * GIB, mTotal * GIB, loc) : "",
      cpuId: e.cpu_used_ghz,
      memId: e.mem_used_gb,
      cpuMax: total,
      memMax: mTotal,
    };
  }

  // A VM as the cards show it: power state, colour, CPU and memory in %, and its detail values.
  _vm(vm) {
    const e = vm.entities;
    const power = vmPower(this._val(e.state) ?? (e.state ? null : this._val(e.power)));
    const health = this._val(e.health);
    const memUsed = this._num(e.mem_used_mb);
    const memTotal = this._num(e.mem_total_mb);
    const mem = this._num(e.mem_pct) ?? (memUsed !== null && memTotal ? (100 * memUsed) / memTotal : null);
    const snapshots = this._num(e.snapshots);
    return {
      power,
      cls: vmClass(power, health),
      alert: String(health ?? "").toLowerCase() === "red",
      warning: String(health ?? "").toLowerCase() === "yellow",
      cpu: power === "running" ? this._num(e.cpu_pct) : null,
      mem: power === "running" ? mem : null,
      memUsed,
      memTotal,
      vcpus: this._num(e.vcpus),
      snapshots,
      ip: this._val(e.ip),
      os: this._val(e.os),
      tools: this._val(e.tools),
      disk: this._num(e.disk_gb),
      uptime: power === "running" ? this._uptime(e.uptime) : null,
    };
  }

  // Uptime as "42 d", "6 h" or "35 min": a number of hours (ESXi Stats, or the unit of the sensor), or a timestamp.
  _uptime(id) {
    const s = this._s(id);
    const v = this._val(id);
    if (!s || v === null) return null;
    let hours;
    if (s.attributes?.device_class === "timestamp" || /^\d{4}-\d\d-\d\dT/.test(v)) {
      const t = Date.parse(v);
      if (!Number.isFinite(t)) return null;
      hours = (Date.now() - t) / 3600000;
    } else {
      const n = toNum(v);
      if (n === null) return null;
      const unit = String(s.attributes?.unit_of_measurement || "h").toLowerCase();
      hours = unit === "d" ? n * 24 : unit === "min" ? n / 60 : unit === "s" ? n / 3600 : n;
    }
    if (hours < 1) return `${Math.max(0, Math.round(hours * 60))} min`;
    if (hours < 48) return `${Math.round(hours)} h`;
    return `${Math.floor(hours / 24)} ${this._t("days_short")}`;
  }

  // VMs of the host and how many are running, off, in alert. Read several times per render (gauges, tiles, header,
  // list): computed once per set of states.
  _vmStats(host) {
    const memo = this._vmMemo;
    if (memo && memo.host === host && memo.states === this._hass.states && memo.config === this._config) return memo.stats;
    const stats = this._countVms(host);
    this._vmMemo = { host, states: this._hass.states, config: this._config, stats };
    return stats;
  }

  _countVms(host) {
    const vms = hostVms(this._hass, host).map((vm) => ({ vm, info: this._vm(vm) }));
    const running = vms.filter((v) => v.info.power === "running").length;
    const known = vms.filter((v) => v.info.power !== "unknown").length;
    const snaps = vms.map((v) => v.info.snapshots).filter((n) => n !== null);
    const hostSnaps = this._num(host.entities.snapshots);
    return {
      vms,
      total: vms.length,
      running,
      off: known - running,
      alert: vms.some((v) => v.info.alert),
      warning: vms.some((v) => v.info.warning),
      snapshots: hostSnaps ?? (snaps.length ? snaps.reduce((a, b) => a + b, 0) : null),
    };
  }

  // Overall state of the host, for the header icon colour and the illustration.
  _hostState(host) {
    const power = this._power(host);
    if (power === "offline") return { state: "offline", cls: "crit" };
    if (power === null) return { state: "unknown", cls: "idle" };
    const vs = this._vmStats(host);
    if (vs.alert) return { state: "alert", cls: "crit" };
    const lic = this._licenseClass(this._license(host));
    if (lic === "crit") return { state: "alert", cls: "crit" };
    if (power !== "online" || vs.warning || lic === "warn") return { state: "warning", cls: "warn" };
    // VMs switched off are a normal state of a hypervisor: the rack shows them, the colour stays green.
    if (vs.total && vs.off > 0) return { state: "stopped", cls: "ok", share: vs.off / vs.total };
    return { state: "running", cls: "ok" };
  }

  _header(host) {
    const c = this._config;
    const e = host.entities;
    const power = this._power(host);
    const [chipCls, chipKey] =
      power === "online"
        ? ["ok", "online"]
        : power === "offline"
          ? ["crit", "offline"]
          : power === "maintenance"
            ? ["warn", "maintenance"]
            : power === "standby"
              ? ["warn", "standby"]
              : ["idle", "state_unknown"];
    const chipText = esc(this._t(chipKey));
    const state = this._hostState(host);
    const version = this._val(e.version);
    const build = this._val(e.build);
    const platform = host.source === "generic" ? host.platform : "ESXi";
    const uptime = this._uptime(e.uptime);
    const sub = [
      version ? `${platform ? `${platform} ` : ""}${version}${build ? ` (${build})` : ""}` : platform || null,
      uptime ? `${this._t("up")} ${uptime}` : null,
    ].filter(Boolean);
    const illustrated = c.illustration !== false;
    const zoom = this._zoomButton();
    const chipId = e.maintenance && power === "maintenance" ? e.maintenance : e.status;
    const chip = `<span class="chip ${chipId ? "clickable " : ""}${chipCls}"${chipId ? ` role="button" tabindex="0" data-entity="${esc(chipId)}"` : ""} title="${chipText}" aria-label="${chipText}"><span class="dot"></span><span class="chip-label">${chipText}</span></span>`;
    const name = `<div class="name">${esc(c.title || host.name)}</div>`;
    const srcName = host.source === "generic" ? host.platform || SOURCES.generic.name : SOURCES[host.source].name;
    const header = `
      <div class="header">
        <a class="logo-link logo ${state.cls}" href="${esc(this._logoUrl(host))}" target="_blank" rel="noopener noreferrer" title="${esc(srcName)}" aria-label="${esc(srcName)}">${svgIcon(ICONS.server)}</a>
        <div class="titles">
          <div class="trow">${name}${chip}</div>
          ${sub.length ? `<div class="sub">${esc(sub.join(" · "))}</div>` : ""}
        </div>
        ${illustrated ? "" : zoom}
      </div>`;
    if (!illustrated) return header;
    const night = hvIsNight(this._hass, c);
    return `<div class="banner${night ? " night" : ""}">${hvScene(this._uid, night, state.state, state.share)}<div class="hv-ground"></div>${header}${zoom}</div>`;
  }

  // The illustration's styles, only when it is shown.
  _bannerStyle() {
    return this._config.illustration === false ? "" : HV_BANNER_STYLE;
  }

  // Button at the far right of the header: only the mini card has one.
  _zoomButton() {
    return "";
  }

  _error(key) {
    return `<style>${BASE_STYLE}${DIALOG_STYLE}${MOTION_STYLE}</style><ha-card><div class="warning">${esc(
      key === "unknown_host" ? `${this._t(key)}: ${this._config.host}` : this._t(key)
    )}</div></ha-card>`;
  }

  // 24 h of 5-minute means from the recorder's statistics, fetched again every 5 minutes, as { t, v } points
  // (t: start of the 5-minute period, in ms; Home Assistant sends a number, older versions an ISO date).
  // Returns what is already there (nothing at first): the card renders again when the answer comes.
  _history(ids) {
    const key = ids.join(",");
    if (key && this._hass.callWS && (this._histKey !== key || Date.now() - this._histAt > HIST_REFRESH)) {
      const end = Date.now();
      if (this._histKey !== key) this._histWait = true;
      this._histKey = key;
      this._histAt = end;
      this._hass
        .callWS({
          type: "recorder/statistics_during_period",
          start_time: new Date(end - HIST_WINDOW).toISOString(),
          statistic_ids: ids,
          period: "5minute",
          types: ["mean"],
        })
        .then((r) => {
          if (this._histKey !== key) return;
          this._histWait = false;
          const point = (p) => ({ t: typeof p.start === "number" ? p.start : Date.parse(p.start), v: p.mean });
          this._hist = Object.fromEntries(
            ids.map((id) => [id, (r?.[id] || []).map(point).filter((p) => Number.isFinite(p.t) && Number.isFinite(p.v))])
          );
          this._histEnd = end;
          if (this.isConnected !== false) this._update();
        })
        // No statistics (sensor without state_class, recorder off): try again in a minute, nothing meanwhile.
        .catch(() => {
          this._histAt = Date.now() - HIST_REFRESH + 60000;
          if (this._histKey !== key || !this._histWait) return;
          this._histWait = false;
          if (this.isConnected !== false) this._update();
        });
    }
    if (this._histKey !== key) return null;
    if (!this._histWait) return this._hist;
    return Object.fromEntries(ids.map((id) => [id, this._hist?.[id] ?? HIST_WAIT]));
  }

  // The host CPU and memory history, { [id]: points }, with the peaks of their scale (ESXi Stats: GHz and GB).
  _usageHist(host) {
    if (this._config.show_history === false) return { hist: null };
    const st = this._hostStats(host);
    const ids = [st.cpuId, st.memId].filter(Boolean);
    return { hist: ids.length ? this._history(ids) : null, st };
  }
}
