import assert from "node:assert/strict";
import { test } from "node:test";
import * as generic from "../scripts/mock-states-generic.mjs";
import { devices, entities, states } from "../scripts/mock-states.mjs";
import { load } from "./load.mjs";

const { HypervisorCard, HypervisorMiniCard, HypervisorCardEditor, resolveEsxi, resolveGeneric, findHost, hostVms, suffixOf, buttonKey, vmPower } = load("hypervisor-card.js", [
  "HypervisorCard",
  "HypervisorMiniCard",
  "HypervisorCardEditor",
  "resolveEsxi",
  "resolveGeneric",
  "findHost",
  "hostVms",
  "suffixOf",
  "buttonKey",
  "vmPower",
]);

const hassOf = (over = {}) => ({ states, entities, devices, language: "en", locale: { language: "en" }, ...over });

// A card with its config and hass set, rendering on demand; service calls and opened dialogs recorded.
const card = (Cls, config = {}, hass = hassOf()) => {
  const el = new Cls();
  el._config = config;
  el._hass = { ...hass, callService: (domain, service, data) => el.calls.push([domain, service, data]) };
  el.calls = [];
  el.events = [];
  el.dispatchEvent = (ev) => el.events.push(ev);
  el._update = () => {};
  return el;
};
// Service calls go through a promise: wait for them.
const tick = () => new Promise((r) => setTimeout(r, 0));
// The card runs in another realm (vm): its values are copied before a deep comparison.
const plain = (v) => JSON.parse(JSON.stringify(v));
// A click on an element carrying these data attributes.
const click = (el, dataset) => el._onClick({ composedPath: () => [{ dataset }], stopPropagation() {} });

test("ESXi Stats: the host, its attributes, VMs, datastores and licence come from the registries", () => {
  const { hosts } = resolveEsxi(hassOf());
  assert.equal(hosts.length, 1);
  const h = hosts[0];
  assert.equal(h.name, "esxi-01.lan");
  assert.equal(h.source, "esxi_stats");
  assert.equal(h.prefix, "esxi_01_lan");
  assert.equal(h.entities.cpu_used_ghz, "sensor.esxi_01_lan_cpuusage_ghz");
  assert.equal(h.entities.mem_total_gb, "sensor.esxi_01_lan_memtotal_gb");
  assert.equal(h.entities.status, "sensor.esxi_01_lan_state");
  assert.equal(h.entities.power, "switch.esxi_host_esxi_01_lan");
  assert.equal(h.entities.reboot, "button.esxi_reboot_esxi_01_lan");
  assert.equal(h.entities.policy, "select.esxi_01_lan_power_policy");
  assert.equal(h.entities.license, "sensor.esxi_license_esxi_01_lan");
  assert.equal(h.vms.length, 9);
  assert.deepEqual([...h.datastores.map((d) => d.name)], ["nas_iso", "nvme_01", "ssd_02"]);
  const ha = h.vms.find((v) => v.name === "Home Assistant");
  assert.equal(ha.entities.health, "sensor.home_assistant_status", "status, not tools_status");
  assert.equal(ha.entities.tools, "sensor.home_assistant_tools_status");
  assert.equal(ha.entities.host_name, "sensor.home_assistant_host_name", "host_name, not name");
  assert.equal(ha.entities.mem_total_mb, "sensor.home_assistant_memory_allocated_mb");
  assert.equal(ha.entities.power, "switch.esxi_vm_home_assistant");
  assert.equal(ha.entities.snap_create, "button.esxi_create_snapshot_home_assistant");
  assert.equal(ha.entities.snap_remove_first, "button.esxi_remove_first_snapshot_home_assistant");
  assert.equal(ha.entities.snap_remove_last, "button.esxi_remove_last_snapshot_home_assistant");
  assert.equal(ha.entities.snap_remove_all, "button.esxi_remove_all_snapshots_home_assistant");
  assert.equal(ha.entities.reboot, "button.esxi_reboot_home_assistant");
});

test("ESXi Stats: the longest attribute wins, and button names map to their action", () => {
  assert.deepEqual([...suffixOf("sensor.web_tools_status", ["tools_status", "status"])], ["tools_status", "web"]);
  assert.equal(suffixOf("sensor.web_foo", ["status"]), null);
  assert.equal(buttonKey("button.esxi_remove_last_snapshot_web"), "snap_remove_last");
  assert.equal(buttonKey("button.esxi_reboot_web"), "reboot");
  assert.equal(buttonKey("button.other"), null);
});

test("ESXi Stats: a vCenter with two hosts gives each its own VMs (host_name)", () => {
  const ents = { ...entities };
  const devs = { ...devices, host_b: { id: "host_b", name: "ESXi Host: esxi-02.lan", identifiers: [["esxi_stats", "host_esxi-02.lan"]], config_entries: ["esxi_entry"] } };
  const sts = { ...states };
  for (const k of ["state", "cputotal_ghz", "cpuusage_ghz"]) {
    ents[`sensor.esxi_02_lan_${k}`] = { entity_id: `sensor.esxi_02_lan_${k}`, device_id: "host_b", platform: "esxi_stats" };
    sts[`sensor.esxi_02_lan_${k}`] = { entity_id: `sensor.esxi_02_lan_${k}`, state: "1", attributes: {} };
  }
  sts["sensor.gitlab_host_name"] = { ...sts["sensor.gitlab_host_name"], state: "esxi-02.lan" };
  const hass = hassOf({ entities: ents, devices: devs, states: sts });
  const [a, b] = resolveEsxi(hass).hosts;
  assert.equal(a.name, "esxi-01.lan");
  assert.ok(a.shared && b.shared);
  assert.equal(hostVms(hass, a).length, 8);
  assert.deepEqual([...hostVms(hass, b).map((v) => v.name)], ["GitLab"]);
});

test("findHost: first host by default, by id, name or slug; errors when missing", () => {
  const hass = hassOf();
  assert.equal(findHost(hass, {}).host.id, "host_esxi01");
  assert.equal(findHost(hass, { host: "esxi-01.lan" }).host.id, "host_esxi01");
  assert.equal(findHost(hass, { host: "host_esxi01" }).host.id, "host_esxi01");
  assert.equal(findHost(hass, { host: "nope" }).error, "unknown_host");
  assert.equal(findHost(hassOf({ entities: {}, devices: {} }), {}).error, "no_host");
  assert.equal(findHost({ states: {} }, {}).error, "no_registry");
});

test("generic: the YAML mapping gives the host, its VMs and datastores", () => {
  const hass = { states: generic.states };
  const h = resolveGeneric(hass, generic.config).hosts[0];
  assert.equal(h.name, "Nutanix CE");
  assert.equal(h.entities.cpu_pct, "sensor.nutanix_cluster_cpu");
  assert.equal(h.entities.storage_pct, "sensor.nutanix_cluster_storage");
  assert.equal(h.vms.length, 6);
  assert.equal(h.vms[0].entities.state, "switch.nutanix_vm_ci_runner", "the power switch is the state when none is given");
  assert.equal(h.datastores.length, 2);
  // A bare entity id is a VM's power switch, named after its friendly name.
  const bare = resolveGeneric(hass, { vms: ["switch.nutanix_vm_database"] }).hosts[0];
  assert.equal(bare.vms[0].name, "Database");
});

test("vmPower: every source's words for a VM's power state", () => {
  for (const s of ["running", "on", "poweredOn"]) assert.equal(vmPower(s), "running");
  for (const s of ["off", "poweredOff", "stopped"]) assert.equal(vmPower(s), "off");
  assert.equal(vmPower("suspended"), "suspended");
  assert.equal(vmPower("unavailable"), "unknown");
});

test("full card: gauges, tiles and sections from ESXi Stats", () => {
  const el = card(HypervisorCard);
  const html = el._render();
  assert.match(html, /esxi-01\.lan/);
  assert.match(html, /ESXi 8\.0\.3 \(24022510\)/);
  assert.match(html, /<b>24%<\/b>/, "CPU: 9.2 of 38.4 GHz");
  assert.match(html, /<b>61%<\/b>/, "RAM: 78.1 of 127.9 GB");
  assert.match(html, /<b>6\/9<\/b>/, "six VMs running out of nine");
  assert.match(html, /9\.2 \/ 38\.4 GHz/);
  assert.match(html, /24 d<\/span>/, "licence: 24 days left");
  assert.match(html, /data-section="vms"/);
  assert.match(html, /data-section="datastores"/);
  assert.match(html, /data-section="host"/);
  // Licence expiring within 30 days: the host icon turns amber.
  assert.match(html, /class="logo-link logo warn"/);
});

test("full card: the VM list, its filters, and a VM unfolded with its actions and snapshots", () => {
  const el = card(HypervisorCard, { expand_vms: true });
  let html = el._render();
  assert.match(html, /All · 9/);
  assert.match(html, /Running · 6/);
  assert.match(html, /Off · 3/);
  assert.match(html, /Snapshots · 5/);
  // Alerts first: GitLab (yellow) leads the list.
  assert.ok(html.indexOf("GitLab") < html.indexOf("Firewall"));
  click(el, { action: "filter", filter: "off" });
  html = el._render();
  assert.doesNotMatch(html, /Homebridge/);
  assert.match(html, /Windows Server 2022/);
  click(el, { action: "filter", filter: "all" });
  click(el, { action: "vm", vm: "vm_home_assistant" });
  html = el._render();
  assert.match(html, /class="vm-detail"/);
  assert.match(html, /Other 6\.x or later Linux/);
  assert.match(html, /3\.5 \/ 8 GiB/);
  assert.match(html, /data-kind="snapshot"/);
  assert.match(html, /data-kind="remove_oldest"/);
  assert.match(html, /2 snapshots/);
  // A second click folds it back.
  click(el, { action: "vm", vm: "vm_home_assistant" });
  assert.doesNotMatch(el._render(), /class="vm-detail"/);
});

test("actions: power on at once, shut down and snapshots after a confirmation", async () => {
  const el = card(HypervisorCard, { expand_vms: true });
  click(el, { action: "power", entity: "switch.esxi_vm_lab_sandbox", label: "Lab sandbox" });
  await tick();
  assert.deepEqual(plain(el.calls.at(-1)), ["switch", "turn_on", { entity_id: "switch.esxi_vm_lab_sandbox" }]);
  click(el, { action: "power", entity: "switch.esxi_vm_homebridge", label: "Homebridge" });
  await tick();
  assert.equal(el.calls.length, 1, "nothing until confirmed");
  assert.equal(el._confirm.text, "Shut down Homebridge?");
  el._confirm.run();
  await tick();
  assert.deepEqual(plain(el.calls.at(-1)), ["switch", "turn_off", { entity_id: "switch.esxi_vm_homebridge" }]);
  el._confirm = null;
  click(el, { action: "run", kind: "remove_all", entity: "button.esxi_remove_all_snapshots_home_assistant", label: "Home Assistant" });
  assert.match(el._confirm.text, /Delete every snapshot of Home Assistant/);
  assert.equal(el._confirm.ok, "Delete all");
  el._confirm.run();
  await tick();
  assert.deepEqual(plain(el.calls.at(-1)), ["button", "press", { entity_id: "button.esxi_remove_all_snapshots_home_assistant" }]);
  el._confirm = null;
  // Generic scripts are started.
  el._run("script.snapshot_web");
  await tick();
  assert.deepEqual(plain(el.calls.at(-1)), ["script", "turn_on", { entity_id: "script.snapshot_web" }]);
});

test("actions are for administrators only", async () => {
  const el = card(HypervisorCard, { expand_vms: true }, hassOf({ user: { is_admin: false } }));
  el._openVm = "vm_home_assistant";
  const html = el._render();
  assert.doesNotMatch(html, /data-action="power"/);
  assert.doesNotMatch(html, /data-action="run"/);
  click(el, { action: "power", entity: "switch.esxi_vm_lab_sandbox", label: "Lab sandbox" });
  await tick();
  assert.equal(el.calls.length, 0);
});

test("header: maintenance, offline and a VM in alert change the chip, the icon and the picture", () => {
  const with_ = (over) => card(HypervisorCard, {}, hassOf({ states: { ...states, ...over } }))._render();
  const st = (id, state) => ({ [id]: { ...states[id], state } });
  assert.match(with_(st("sensor.esxi_01_lan_maintenance_mode", "True")), /chip-label">Maintenance/);
  const off = with_(st("sensor.esxi_01_lan_state", "poweredOff"));
  assert.match(off, /chip-label">Offline/);
  assert.match(off, /hv-scene hv-offline/);
  assert.match(with_(st("sensor.gitlab_status", "red")), /hv-scene hv-alert/);
});

test("mini card: rows and footer; generic source with storage and resiliency", () => {
  const html = card(HypervisorMiniCard, {})._render();
  assert.match(html, /class="metric/);
  assert.match(html, /3 datastores/);
  assert.match(html, /9 snapshots/);
  assert.match(html, /license 24 d/);
  const g = card(HypervisorMiniCard, generic.config, { states: generic.states, language: "en" })._render();
  assert.match(g, /Nutanix CE/);
  assert.match(g, /AOS 6\.8\.1/);
  assert.match(g, /68%/);
  assert.match(g, /5\/6/);
  assert.match(g, />OK</);
});

test("editor: the host is picked from ESXi Stats; a generic configuration has no host field", () => {
  const editor = new HypervisorCardEditor();
  editor._hass = hassOf();
  editor._config = {};
  assert.ok(editor._schema().some((s) => s.name === "host"));
  editor._config = { entities: {} };
  assert.ok(!editor._schema().some((s) => s.name === "host"));
});

test("ESXi Stats: VMs named like a licence, a datastore or a button stay VMs", () => {
  assert.equal(buttonKey("button.esxi_reboot_create_snapshot_lab"), "reboot", "VM \"Create snapshot lab\"");
  assert.equal(buttonKey("button.esxi_create_snapshot_reboot_test"), "snap_create", "VM \"Reboot test\"");
  const ents = { ...entities };
  const devs = { ...devices, vm_lic: { id: "vm_lic", name: "VM: License server", identifiers: [["esxi_stats", "vm_license_server"]], config_entries: ["esxi_entry"] } };
  for (const k of ["state", "cpu_use_pct"]) ents[`sensor.license_server_${k}`] = { entity_id: `sensor.license_server_${k}`, device_id: "vm_lic", platform: "esxi_stats" };
  ents["sensor.my_datastore_vm_state"] = { entity_id: "sensor.my_datastore_vm_state", device_id: "vm_lic", platform: "esxi_stats" };
  const h = resolveEsxi(hassOf({ entities: ents, devices: devs })).hosts[0];
  assert.ok(h.vms.some((v) => v.name === "License server"));
  assert.equal(h.datastores.length, 3);
  assert.equal(h.entities.license, "sensor.esxi_license_esxi_01_lan");
});

test("generic: a VM without a name takes its friendly name once the states arrive", () => {
  const config = { vms: ["switch.nutanix_vm_database"] };
  assert.equal(resolveGeneric({ states: {} }, config).hosts[0].vms[0].name, "switch.nutanix_vm_database");
  assert.equal(resolveGeneric({ states: generic.states }, config).hosts[0].vms[0].name, "Database");
});
