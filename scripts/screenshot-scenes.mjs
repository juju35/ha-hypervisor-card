// The README captures rendered by scripts/screenshots.mjs: one entry per PNG (`shots`) and per GIF (`gifs`).
// Kept apart from the renderer so the tests can check them without a browser.
import * as generic from "./mock-states-generic.mjs";

// Generic (Nutanix) scenes: their own states, no registry, the YAML mapping as configuration.
const nx = { states: generic.states, entities: {}, devices: {} };
const nxConfig = generic.config;
// The Home Assistant VM's row: unfolded on a click.
const HA_VM = '[data-vm="vm_home_assistant"]';

// Every capture is rendered in both themes: each light shot gets a `-dark` twin with the exact same setup,
// so a light/dark pair only differs by its theme.
const lightShots = [
  { file: "card", type: "hypervisor-card", theme: "light", width: 460, config: {} },
  { file: "card-vms", type: "hypervisor-card", theme: "light", width: 460, config: { show_system: false, show_counts: false, expand_vms: true } },
  {
    file: "card-vm-detail",
    type: "hypervisor-card",
    theme: "light",
    width: 460,
    config: { show_system: false, show_counts: false, expand_vms: true, only_running: true },
    clicks: [HA_VM],
  },
  {
    file: "card-confirm",
    type: "hypervisor-card",
    theme: "light",
    width: 460,
    config: { show_system: false, show_counts: false, expand_vms: true, only_running: true },
    clicks: [HA_VM, '[data-key="remove_oldest"]'],
  },
  { file: "card-datastores", type: "hypervisor-card", theme: "light", width: 460, config: { show_system: false, show_counts: false, show_vms: false, expand_datastores: true, expand_host: true } },
  { file: "mini-card", type: "hypervisor-mini-card", theme: "light", width: 380, config: {} },
  { file: "mini-card-zoom", type: "hypervisor-mini-card", theme: "light", width: 460, config: {}, zoom: true },
  { file: "card-generic", type: "hypervisor-card", theme: "light", width: 460, config: { ...nxConfig, expand_vms: true }, ...nx },
  { file: "mini-card-generic", type: "hypervisor-mini-card", theme: "light", width: 380, config: nxConfig, ...nx },
];
const withDarkTwins = (light) => [...light, ...light.map((s) => ({ ...s, file: `${s.file}-dark`, theme: "dark" }))];
export const shots = withDarkTwins(lightShots);

const vmOff = (s) => ({ [`sensor.${s}_state`]: { state: "off" }, [`switch.esxi_vm_${s}`]: { state: "off" } });
const vmOn = (s) => ({ [`sensor.${s}_state`]: { state: "running" }, [`switch.esxi_vm_${s}`]: { state: "on" } });

// One looping GIF per animation. Each scenario replays `events` (a click on a card element, or a state
// update) at fixed times; every animation is paused and stepped frame by frame from the event that started
// it, so the GIF is identical whatever the machine's speed. `measure` is clicked once beforehand to size
// the frame on the tallest state of the card. Every animation is recorded in both themes: each light GIF
// gets a `-dark` twin with the exact same setup.
const lightGifs = [
  {
    // The illustrated header through the host's states: VMs switched off, a warning (maintenance), a VM in alert,
    // the host offline, then back to normal.
    file: "card-header",
    type: "hypervisor-card",
    theme: "light",
    width: 460,
    config: { show_system: false, show_counts: false, show_vms: false, show_datastores: false, show_host: false },
    seconds: 8,
    events: [
      { at: 0, states: { ...vmOn("ubuntu_dev"), ...vmOn("windows_server_2022"), ...vmOn("lab_sandbox"), "sensor.esxi_license_esxi_01_lan": { attributes: { expiration_days: 300 } } } },
      { at: 1.6, states: { ...vmOff("ubuntu_dev"), ...vmOff("windows_server_2022"), ...vmOff("lab_sandbox") } },
      { at: 3.2, states: { "sensor.esxi_01_lan_maintenance_mode": { state: "True" } } },
      { at: 4.8, states: { "sensor.esxi_01_lan_maintenance_mode": { state: "False" }, "sensor.gitlab_status": { state: "red" } } },
      { at: 6.4, states: { "sensor.gitlab_status": { state: "yellow" }, "sensor.esxi_01_lan_state": { state: "poweredOff" } } },
    ],
  },
  {
    file: "card-sections",
    type: "hypervisor-card",
    theme: "light",
    width: 460,
    config: {},
    seconds: 5,
    measure: ['[data-section="vms"]', HA_VM],
    events: [
      { at: 0.5, click: '[data-section="vms"]' },
      { at: 1.8, click: HA_VM },
      { at: 3.4, click: '[data-section="vms"]' },
    ],
  },
  {
    file: "card-gauges",
    type: "hypervisor-card",
    theme: "light",
    width: 460,
    config: { show_vms: false, show_datastores: false, show_host: false },
    seconds: 4,
    events: [
      { at: 0.5, states: { "sensor.esxi_01_lan_cpuusage_ghz": { state: "29.8" }, "sensor.esxi_01_lan_memusage_gb": { state: "112.4" } } },
      { at: 2.2, states: { "sensor.esxi_01_lan_cpuusage_ghz": { state: "9.2" }, "sensor.esxi_01_lan_memusage_gb": { state: "78.1" } } },
    ],
  },
  {
    file: "mini-card-zoom",
    type: "hypervisor-mini-card",
    theme: "light",
    width: 460,
    config: {},
    seconds: 4,
    measure: [".zoom"],
    events: [
      { at: 0.6, click: ".zoom" },
      { at: 2.9, click: ".zoom" },
    ],
  },
];
export const gifs = withDarkTwins(lightGifs);
