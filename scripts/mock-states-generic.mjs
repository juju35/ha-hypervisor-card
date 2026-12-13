// Mock generic hypervisor (a Nutanix cluster described in YAML) for the README screenshots and the tests: plain
// states, no registry, and the card configuration that maps them. Neutral data only.
export const states = {};
const add = (entity_id, state, attributes = {}) => {
  states[entity_id] = { entity_id, state: String(state), attributes, last_changed: "2026-06-12T08:00:00Z" };
};

add("sensor.nutanix_cluster_status", "OK");
add("sensor.nutanix_aos_version", "6.8.1");
add("sensor.nutanix_cluster_cpu", "37.2", { unit_of_measurement: "%", state_class: "measurement" });
add("sensor.nutanix_cluster_memory", "52.4", { unit_of_measurement: "%", state_class: "measurement" });
add("sensor.nutanix_cluster_storage", "68.1", { unit_of_measurement: "%" });
add("sensor.nutanix_cluster_uptime", "2131", { unit_of_measurement: "h" });
add("sensor.nutanix_resiliency", "OK");
add("sensor.nutanix_snapshots", "8");
add("sensor.nutanix_container_default", "61.4", { unit_of_measurement: "%" });
add("sensor.nutanix_container_backup", "74.9", { unit_of_measurement: "%" });

export const VMS = [
  ["CI runner", "on", 22.4, 61.2],
  ["Database", "on", 41.8, 77.5],
  ["File server", "on", 8.2, 43.1],
  ["Monitoring", "on", 12.6, 55.4],
  ["Web front", "on", 17.3, 38.9],
  ["Build agent", "off", null, null],
];
const slug = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, "_");
for (const [name, power, cpu, mem] of VMS) {
  const s = slug(name);
  add(`switch.nutanix_vm_${s}`, power, { friendly_name: name });
  if (cpu !== null) add(`sensor.nutanix_vm_${s}_cpu`, cpu, { unit_of_measurement: "%" });
  if (mem !== null) add(`sensor.nutanix_vm_${s}_memory`, mem, { unit_of_measurement: "%" });
}

// The card configuration of these entities (YAML only).
export const config = {
  name: "Nutanix CE",
  platform: "AOS",
  entities: {
    status: "sensor.nutanix_cluster_status",
    version: "sensor.nutanix_aos_version",
    cpu: "sensor.nutanix_cluster_cpu",
    memory: "sensor.nutanix_cluster_memory",
    storage: "sensor.nutanix_cluster_storage",
    uptime: "sensor.nutanix_cluster_uptime",
    snapshots: "sensor.nutanix_snapshots",
    resiliency: "sensor.nutanix_resiliency",
  },
  vms: VMS.map(([name, , cpu]) => {
    const s = slug(name);
    return cpu === null
      ? { name, power: `switch.nutanix_vm_${s}` }
      : { name, power: `switch.nutanix_vm_${s}`, cpu: `sensor.nutanix_vm_${s}_cpu`, memory: `sensor.nutanix_vm_${s}_memory` };
  }),
  datastores: [
    { name: "default-container", entity: "sensor.nutanix_container_default" },
    { name: "backup-container", entity: "sensor.nutanix_container_backup" },
  ],
};
