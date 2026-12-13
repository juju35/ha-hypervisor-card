// Mock ESXi Stats data for the README screenshots and the tests: one host with its VMs, datastores and licence, as
// ESXi Stats 0.8 registers them (one sensor per attribute, a switch and buttons per VM, devices per host and VM).
// Neutral data only.
const ENTRY = "esxi_entry";
export const states = {};
export const entities = {};
export const devices = {};

const add = (entity_id, state, attributes = {}, device_id = null) => {
  states[entity_id] = { entity_id, state: String(state), attributes, last_changed: "2026-06-12T08:00:00Z" };
  entities[entity_id] = { entity_id, device_id, platform: "esxi_stats" };
};
const device = (id, name, manufacturer, identifier) => {
  devices[id] = { id, name, manufacturer, identifiers: [["esxi_stats", identifier]], config_entries: [ENTRY], configuration_url: null };
};

// Host: "<host> <Attribute>" sensors, the host switch, reboot button and power policy select.
device("host_esxi01", "ESXi Host: esxi-01.lan", "VMware ESXi", "host_esxi-01.lan");
const host = {
  state: "poweredOn",
  version: "8.0.3",
  build: "24022510",
  uptime_hours: "1008.4",
  cputotal_ghz: "38.4",
  cpuusage_ghz: "9.2",
  memtotal_gb: "127.9",
  memusage_gb: "78.1",
  maintenance_mode: "False",
  power_policy: "dynamic",
  vms: "9",
  cpu_temp_celsius: "54",
};
for (const [k, v] of Object.entries(host)) add(`sensor.esxi_01_lan_${k}`, v, {}, "host_esxi01");
add("switch.esxi_host_esxi_01_lan", "on", { friendly_name: "ESXi Host Esxi-01.Lan" }, "host_esxi01");
add("button.esxi_reboot_esxi_01_lan", "unknown", {}, "host_esxi01");
add("select.esxi_01_lan_power_policy", "dynamic", { options: ["static", "dynamic", "low"] }, "host_esxi01");
add(
  "sensor.esxi_license_esxi_01_lan",
  "Expiring Soon",
  { name: "VMware vSphere 8 Enterprise Plus", status: "Expiring Soon", product: "VMware ESX Server", expiration_days: 24, host: "esxi-01.lan" },
  "host_esxi01"
);

// Datastores, on the ESXi Stats device: state = free space, the rest in attributes.
device("esxi_hub", "ESXi Stats", "VMware, Inc.", ENTRY);
for (const [name, type, total, free, vms] of [
  ["nvme_01", "vmfs", 931.25, 412.3, 5],
  ["ssd_02", "vmfs", 1862.5, 1210.8, 3],
  ["nas_iso", "nfs", 3725.3, 402.6, 1],
]) {
  add(
    `sensor.esxi_datastore_${name}`,
    free,
    { name, type, free_space_gb: free, total_space_gb: total, connected_hosts: 1, virtual_machines: vms, status: "accessible", unit_of_measurement: "GB" },
    "esxi_hub"
  );
}

// VMs: [name, state, health, vCPU, memory MB, used MB, CPU %, snapshots, IP, guest OS, tools, disk GB, uptime h].
export const VMS = [
  ["Home Assistant", "running", "green", 4, 8192, 3584, 18.4, 2, "192.168.1.20", "Other 6.x or later Linux (64-bit)", "toolsOk", 64.2, 151.3],
  ["Homebridge", "running", "green", 2, 2048, 1210, 6.1, 0, "192.168.1.21", "Debian GNU/Linux 12 (64-bit)", "toolsOk", 18.7, 151.2],
  ["GitLab", "running", "yellow", 8, 16384, 13560, 71.6, 1, "192.168.1.30", "Ubuntu Linux (64-bit)", "toolsOld", 182.4, 98.6],
  ["Nextcloud", "running", "green", 4, 8192, 5120, 12.8, 1, "192.168.1.31", "Debian GNU/Linux 12 (64-bit)", "toolsOk", 412.9, 98.5],
  ["Media server", "running", "green", 4, 6144, 4402, 24.2, 0, "192.168.1.32", "Ubuntu Linux (64-bit)", "toolsOk", 96.1, 412.1],
  ["Firewall", "running", "green", 2, 4096, 1630, 3.7, 3, "192.168.1.1", "FreeBSD 14 (64-bit)", "toolsOk", 16.3, 1008.1],
  ["Ubuntu dev", "suspended", "green", 4, 8192, "n/a", "n/a", 2, "n/a", "Ubuntu Linux (64-bit)", "toolsNotRunning", 74.5, "n/a"],
  ["Windows Server 2022", "off", "green", 4, 12288, "n/a", "n/a", 0, "n/a", "Microsoft Windows Server 2022 (64-bit)", "toolsNotRunning", 120.6, "n/a"],
  ["Lab sandbox", "off", "green", 2, 4096, "n/a", "n/a", 0, "n/a", "Debian GNU/Linux 12 (64-bit)", "toolsNotInstalled", 22.1, "n/a"],
];
export const vmSlug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
for (const [name, state, health, cpus, mem, used, cpu, snaps, ip, os, tools, disk, up] of VMS) {
  const s = vmSlug(name);
  const dev = `vm_${s}`;
  device(dev, `VM: ${name}`, "VMware Virtual Machine", `vm_${s}`);
  const attrs = {
    state,
    status: health,
    uptime_hours: up,
    cpu_count: cpus,
    cpu_use_pct: cpu,
    memory_allocated_mb: mem,
    memory_used_mb: used,
    memory_active_mb: used,
    used_space_gb: disk,
    tools_status: tools,
    guest_os: os,
    guest_ip: ip,
    mac_address: "00:50:56:00:00:00",
    snapshots: snaps,
    host_name: "esxi-01.lan",
    name: s,
  };
  for (const [k, v] of Object.entries(attrs)) add(`sensor.${s}_${k}`, v, {}, dev);
  add(`switch.esxi_vm_${s}`, state === "running" ? "on" : "off", { friendly_name: `ESXi VM ${name}` }, dev);
  add(`button.esxi_reboot_${s}`, "unknown", {}, dev);
  add(`button.esxi_create_snapshot_${s}`, "unknown", {}, dev);
  add(`button.esxi_remove_all_snapshots_${s}`, "unknown", {}, dev);
  add(`button.esxi_remove_first_snapshot_${s}`, "unknown", {}, dev);
  add(`button.esxi_remove_last_snapshot_${s}`, "unknown", {}, dev);
}
