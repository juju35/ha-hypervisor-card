// ---------------------------------------------------------------------------
// Sources: ESXi Stats (registries) and generic (YAML)
// ---------------------------------------------------------------------------
import { SOURCES } from "./core.js";
import { slug } from "./helpers.js";

/**
 * Model shared by every source, the keys the cards read whatever the source:
 * { hosts: [{ id, name, source, entities: { status, version, cpu_used_ghz, … }, vms: [...], datastores: [...] }] }
 * a VM: { id, name, entities: { state, health, cpu_pct, mem_used_mb, power, reboot, snap_create, … } }
 * a datastore: { id, name, entity } (ESXi Stats: a sensor whose attributes hold type, free and total space)
 * or { id, name, used, total, pct } entity ids (generic).
 */

// ESXi Stats (0.8+) has no translation keys: every attribute of a host or a VM is a sensor of its own, named
// "<object> <Attribute Name>", so its entity id ends with "_<attribute>". The attribute is the longest key the
// entity id ends with ("host_name" before "name"); keys mapped to null are known but not read.
export const ESXI_HOST_KEYS = {
  state: "status",
  version: "version",
  build: "build",
  uptime_hours: "uptime",
  cputotal_ghz: "cpu_total_ghz",
  cpuusage_ghz: "cpu_used_ghz",
  memtotal_gb: "mem_total_gb",
  memusage_gb: "mem_used_gb",
  maintenance_mode: "maintenance",
  power_policy: "power_policy",
  vms: "vms_count",
  cpu_temp_celsius: "temperature",
  cpu_fan_rpm: null,
  shutdown_supported: null,
  available_power_policies: null,
  name: null,
};
export const ESXI_VM_KEYS = {
  state: "state",
  status: "health",
  uptime_hours: "uptime",
  cpu_count: "vcpus",
  cpu_use_pct: "cpu_pct",
  memory_allocated_mb: "mem_total_mb",
  memory_used_mb: "mem_used_mb",
  used_space_gb: "disk_gb",
  tools_status: "tools",
  guest_os: "os",
  guest_ip: "ip",
  snapshots: "snapshots",
  host_name: "host_name",
  memory_active_mb: null,
  mac_address: null,
  name: null,
};
const byLength = (keys) => Object.keys(keys).sort((a, b) => b.length - a.length);
const HOST_SUFFIXES = byLength(ESXI_HOST_KEYS);
const VM_SUFFIXES = byLength(ESXI_VM_KEYS);

// The attribute a sensor's entity id carries, among `suffixes` (longest first): [attribute, prefix] or null.
export const suffixOf = (entityId, suffixes) => {
  const obj = entityId.split(".")[1] || "";
  for (const s of suffixes) if (obj.endsWith(`_${s}`)) return [s, obj.slice(0, -(s.length + 1))];
  return null;
};

// Buttons of a VM ("ESXi Create Snapshot <vm>", "ESXi Remove First Snapshot <vm>"…) and of a host ("ESXi Reboot <host>"):
// read from the start of the entity id, so that a VM named "Reboot test" or "Create snapshot" is not mistaken.
export const BUTTONS = [
  ["create_snapshot", "snap_create"],
  ["remove_all_snapshots", "snap_remove_all"],
  ["remove_first_snapshot", "snap_remove_first"],
  ["remove_last_snapshot", "snap_remove_last"],
  ["reboot", "reboot"],
];
export const buttonKey = (entityId) => {
  const obj = entityId.split(".")[1] || "";
  const hit = BUTTONS.find(([s]) => obj.startsWith(`esxi_${s}_`)) || BUTTONS.find(([s]) => obj.includes(s));
  return hit ? hit[1] : null;
};

// What a device of ESXi Stats is: its identifier (vm_<name> / host_<name>), else its manufacturer, else the
// attributes it has.
export const esxiKind = (device, objs) => {
  const ids = (device?.identifiers || []).filter((i) => i?.[0] === "esxi_stats").map((i) => String(i[1]));
  if (ids.some((i) => i.startsWith("vm_"))) return "vm";
  if (ids.some((i) => i.startsWith("host_"))) return "host";
  const maker = String(device?.manufacturer || "");
  if (/virtual machine/i.test(maker)) return "vm";
  if (/esxi/i.test(maker)) return "host";
  const has = (s) => objs.some((o) => o.endsWith(`_${s}`));
  if (["cputotal_ghz", "memtotal_gb", "maintenance_mode", "power_policy"].some(has)) return "host";
  if (["cpu_use_pct", "guest_os", "tools_status", "memory_allocated_mb", "guest_ip"].some(has)) return "vm";
  return null;
};

const devName = (d) => d?.name_by_user || d?.name || "";
// Licences ("ESXi License <host>", "ESXi vCenter License") and datastores ("ESXi Datastore <name>") are named after
// ESXi Stats itself: a VM called "License server" or "Datastore backup" is not taken for one.
const isLicense = (obj) => /^esxi_(vcenter_)?license(_|$)/.test(obj);
const isDatastore = (obj) => obj.startsWith("esxi_datastore_");

export const _cache = new WeakMap();

/** ESXi Stats hosts, their VMs and datastores, from hass.entities / hass.devices. */
export const resolveEsxi = (hass) => {
  if (!hass?.entities || !hass.devices) return null;
  const cached = _cache.get(hass.entities);
  if (cached && cached.devices === hass.devices) return cached.model;

  const perDevice = new Map();
  const datastores = [];
  const licenses = [];
  for (const e of Object.values(hass.entities)) {
    if (e.platform !== "esxi_stats") continue;
    const [domain, obj = ""] = e.entity_id.split(".");
    const device = e.device_id ? hass.devices[e.device_id] : null;
    if (domain === "sensor" && isDatastore(obj)) {
      datastores.push({ id: e.entity_id, entries: device?.config_entries || [], obj });
      continue;
    }
    if (domain === "sensor" && isLicense(obj)) {
      licenses.push({ id: e.entity_id, device: e.device_id, entries: device?.config_entries || [] });
      continue;
    }
    if (!e.device_id) continue;
    const list = perDevice.get(e.device_id) || [];
    list.push(e);
    perDevice.set(e.device_id, list);
  }

  const hosts = [];
  const vms = [];
  for (const [id, list] of perDevice) {
    const d = hass.devices[id];
    const kind = esxiKind(d, list.map((e) => e.entity_id.split(".")[1] || ""));
    if (!kind) continue;
    const keys = kind === "host" ? ESXI_HOST_KEYS : ESXI_VM_KEYS;
    const suffixes = kind === "host" ? HOST_SUFFIXES : VM_SUFFIXES;
    const entities = {};
    let prefix = null;
    for (const e of list) {
      const domain = e.entity_id.split(".")[0];
      let key = null;
      if (domain === "sensor") {
        const hit = suffixOf(e.entity_id, suffixes);
        if (hit) {
          key = keys[hit[0]];
          if (kind === "host" && key && !prefix) prefix = hit[1];
        }
      } else if (domain === "switch") key = "power";
      else if (domain === "button") key = buttonKey(e.entity_id);
      else if (domain === "select" && kind === "host") key = "policy";
      if (key && !(key in entities)) entities[key] = e.entity_id;
    }
    const name = devName(d).replace(kind === "vm" ? /^VM:?\s+/i : /^ESXi Host:?\s+/i, "");
    const item = { id, name: name || id, entities, entries: d?.config_entries || [] };
    if (kind === "host") hosts.push({ ...item, source: "esxi_stats", prefix });
    else vms.push(item);
  }

  // Shares a config entry with the host (one ESXi Stats connection); without config entries, everything matches.
  const sameEntry = (a, b) => !a.length || !b.length || a.some((x) => b.includes(x));
  const byName = (a, b) => a.name.localeCompare(b.name);
  for (const h of hosts) {
    h.vms = vms.filter((v) => sameEntry(v.entries, h.entries)).sort(byName);
    // Several hosts of one vCenter share the entry: each VM's host_name picks its host (see hostVms).
    h.shared = hosts.filter((o) => o !== h && sameEntry(o.entries, h.entries)).length > 0;
    h.datastores = datastores
      .filter((ds) => sameEntry(ds.entries, h.entries))
      .map((ds) => ({ id: ds.id, entity: ds.id, name: ds.obj.replace(/^esxi_datastore_/, "") }))
      .sort(byName);
    const own = licenses.find((l) => l.device === h.id) || licenses.find((l) => sameEntry(l.entries, h.entries));
    if (own && !h.entities.license) h.entities.license = own.id;
  }
  const model = { hosts: hosts.sort(byName) };
  _cache.set(hass.entities, { devices: hass.devices, model });
  return model;
};

// The VMs of a host: all of its ESXi Stats connection, or, when a vCenter has several hosts, those whose
// host_name sensor names this host.
export const hostVms = (hass, host) => {
  if (!host.shared || !host.prefix) return host.vms;
  return host.vms.filter((v) => {
    const hn = hass.states[v.entities.host_name]?.state;
    return !hn || slug(hn) === host.prefix;
  });
};

// Generic source: a hypervisor described in YAML (Nutanix, Hyper-V, XCP-ng…), the card's keys mapped to entities.
export const GENERIC_HOST = ["status", "version", "uptime", "cpu", "memory", "storage", "snapshots", "license", "resiliency", "temperature"];
export const GENERIC_VM = {
  state: "state",
  health: "health",
  cpu: "cpu_pct",
  memory: "mem_pct",
  ip: "ip",
  os: "os",
  uptime: "uptime",
  snapshots: "snapshots",
  power: "power",
  reboot: "reboot",
  snapshot: "snap_create",
};
const HOST_RENAME = { cpu: "cpu_pct", memory: "mem_pct", storage: "storage_pct" };

// Built again when the states change: a VM without a name takes its entity's friendly name, which is not known before
// the first states arrive.
const _generic = new WeakMap();
export const resolveGeneric = (hass, config) => {
  const cached = _generic.get(config);
  if (cached && cached.states === hass?.states) return cached.model;
  const fname = (id) => hass?.states?.[id]?.attributes?.friendly_name;
  const entities = {};
  for (const key of GENERIC_HOST) {
    const id = config.entities?.[key];
    if (typeof id === "string" && id.includes(".")) entities[HOST_RENAME[key] ?? key] = id;
  }
  const vms = (config.vms || [])
    .map((v, i) => {
      // A bare entity id: the VM's power switch (its state and its button).
      const item = typeof v === "string" ? { power: v } : v || {};
      const ents = {};
      for (const [k, key] of Object.entries(GENERIC_VM)) if (typeof item[k] === "string" && item[k].includes(".")) ents[key] = item[k];
      if (!ents.state && ents.power) ents.state = ents.power;
      const first = ents.state || ents.power || Object.values(ents)[0];
      return { id: `generic.vm.${i}`, name: item.name || fname(first) || first || `VM ${i + 1}`, entities: ents };
    })
    .filter((v) => Object.keys(v.entities).length);
  const datastores = (config.datastores || [])
    .map((ds, i) => {
      const item = typeof ds === "string" ? { entity: ds } : ds || {};
      const out = { id: `generic.ds.${i}`, name: item.name || fname(item.entity || item.used) || `Datastore ${i + 1}` };
      for (const k of ["entity", "used", "total", "free"]) if (typeof item[k] === "string") out[k] = item[k];
      return out;
    })
    .filter((ds) => ds.entity || ds.used || ds.free);
  const model = {
    hosts: [
      {
        id: "generic",
        name: config.name || config.title || SOURCES.generic.name,
        source: "generic",
        platform: config.platform || "",
        entities,
        vms,
        datastores,
      },
    ],
  };
  _generic.set(config, { states: hass?.states, model });
  return model;
};

export const isGeneric = (config) => !!(config?.entities || config?.vms || config?.datastores);

export const listHosts = (hass) => {
  const m = resolveEsxi(hass);
  return m ? m.hosts.map((h) => ({ value: h.id, label: h.name })) : [];
};

export const findHost = (hass, config) => {
  if (isGeneric(config)) return { host: resolveGeneric(hass, config).hosts[0] };
  const m = resolveEsxi(hass);
  if (!m) return { error: "no_registry" };
  if (!m.hosts.length) return { error: "no_host" };
  if (!config.host) return { host: m.hosts[0] };
  const host = m.hosts.find((h) => h.id === config.host || h.name === config.host || h.prefix === slug(config.host));
  return host ? { host } : { error: "unknown_host" };
};
