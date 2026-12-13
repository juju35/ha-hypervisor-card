// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------
import { pickerDefine } from "./card-picker.js";
import { VERSION } from "./core.js";
import { HypervisorCard } from "./full-card.js";
import { HypervisorMiniCard } from "./mini-card.js";
import { HypervisorCardEditor, HypervisorMiniCardEditor } from "./visual-editors.js";

export const define = (name, cls) => {
  if (!customElements.get(name)) pickerDefine(name, cls);
};
define("hypervisor-card", HypervisorCard);
define("hypervisor-mini-card", HypervisorMiniCard);
define("hypervisor-card-editor", HypervisorCardEditor);
define("hypervisor-mini-card-editor", HypervisorMiniCardEditor);

window.customCards = window.customCards || [];
for (const card of [
  {
    type: "hypervisor-card",
    name: "Hypervisor Card",
    description: "Monitor and control a hypervisor (VMware ESXi, Nutanix…): CPU, memory, virtual machines, snapshots and datastores.",
  },
  {
    type: "hypervisor-mini-card",
    name: "Hypervisor Mini Card",
    description: "Compact hypervisor overview (VMware ESXi, Nutanix…): CPU, memory, virtual machines and licence.",
  },
]) {
  if (!window.customCards.some((c) => c.type === card.type))
    window.customCards.push({ ...card, preview: true, documentationURL: "https://github.com/juju35/ha-hypervisor-card" });
}

console.info(
  `%c HYPERVISOR-CARD %c v${VERSION} `,
  "color: white; background: #2f80d1; font-weight: 700;",
  "color: #2f80d1; background: white; font-weight: 700;"
);
