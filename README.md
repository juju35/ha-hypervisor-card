# ha-hypervisor-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-hypervisor-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-hypervisor-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-hypervisor-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-hypervisor-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-hypervisor-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-hypervisor-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-hypervisor-card)](https://github.com/juju35/ha-hypervisor-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-hypervisor-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/images/icon.svg" alt="Hypervisor Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-hypervisor-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://www.vmware.com/products/cloud-infrastructure/esxi-and-esx"><img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/images/vmware.svg" alt="VMware ESXi" height="56"></a>&nbsp;&nbsp;
  <a href="https://www.nutanix.com"><img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/images/nutanix.svg" alt="Nutanix" height="56"></a>
</p>

Lovelace cards for Home Assistant to monitor and control a hypervisor: CPU, memory, virtual machines, snapshots, datastores and licence at a glance, with power, reboot and snapshot actions.

- **VMware ESXi / vCenter** through the [ESXi Stats](https://github.com/wxt9861/esxi_stats) integration: entities are **discovered automatically**, you don't have to pick them one by one;
- **Nutanix, and any other hypervisor**: there is no Nutanix integration for Home Assistant, so the cards read the entities you map in YAML (REST sensors on the Prism API, for instance) — see [Generic hypervisors](#generic-hypervisors-nutanix).

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-hypervisor-card&category=plugin)

| Hypervisor Card | Hypervisor Mini Card |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card.png" alt="hypervisor-card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/mini-card.png" alt="hypervisor-mini-card" width="400"> |

## Features

- Two cards: a full **Hypervisor Card** and a compact **Hypervisor Mini Card**
- Animated illustrated header: a server rack with its virtual machines floating beside it, coloured by the host's state (running, VMs switched off, maintenance or licence expiring, a VM in alert, offline), with a day and a night picture
- CPU, memory and running VMs gauges, ESXi version and uptime; CPU and memory over the last 24 hours (recorder statistics) behind the gauges, on a real time axis: missing data shows as a gap
- Tiles: datastores, snapshots, uptime, licence (orange 30 days before it expires, red once expired) — storage and resiliency for a generic hypervisor
- Virtual machines list with filters (all, running, off, with snapshots): state, vCPU, memory, IP address, CPU bar and power button; alerts first
- A click on a VM unfolds it: CPU and memory, guest OS, IP address, VMware Tools, disk used, uptime, **Shut down / Power on**, **Reboot** and **Snapshot** buttons, and its snapshots with **delete oldest / latest / all**
- Datastores section: used space, free and total, type; host section: power policy, maintenance mode, CPU temperature, build, host reboot and shutdown
- Every action but powering a VM on asks for confirmation; actions are shown to administrators only
- Configurable CPU, memory and storage alert thresholds (orange / red)
- Click any value to open its Home Assistant history (more-info dialog)
- Detail button at the top right of the mini card: it switches to the full card and back; a click anywhere outside the card brings the compact view back (the full card's options are set on the mini card too, in its visual editor as well)
- Visual editor in the dashboard UI for both cards (the generic mapping is YAML only)
- Light and dark mode; English, French, German, Spanish, Serbian (Cyrillic and Latin), Italian, Dutch, European Portuguese, Polish, Romanian, Danish, Swedish, Bulgarian, Russian, Ukrainian, Hungarian, Slovak, Czech, Slovenian, Latvian and Greek
- Single file, no external dependency

## Supported integrations

| Integration | What the cards show |
|---|---|
| [ESXi Stats](https://github.com/wxt9861/esxi_stats) (0.8 or later, available in the Marketplace) | ESXi hosts (standalone or through vCenter), their VMs with power, reboot and snapshot buttons, datastores and licences |
| Any entities, mapped in YAML (e.g. [RESTful sensors](https://www.home-assistant.io/integrations/sensor.rest/) on Nutanix Prism, [Template](https://www.home-assistant.io/integrations/template/) sensors, switches and scripts) | Nutanix clusters, Hyper-V, XCP-ng or any other hypervisor: CPU, memory, storage, VMs and their actions |

## Prerequisites

Home Assistant 2024.8 or later, and either:

- the [ESXi Stats integration](https://github.com/wxt9861/esxi_stats) (available in the Marketplace), installed and configured;
- or entities describing your hypervisor, mapped in the card's YAML — see [Generic hypervisors](#generic-hypervisors-nutanix).

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-hypervisor-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to. The resource is `/local/community/ha-hypervisor-card/hypervisor-card.js`.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-hypervisor-card` — Type: **Dashboard**
3. Open **Hypervisor Card** and click **Install**
4. Clear your browser cache and refresh

### Manual

1. Download `hypervisor-card.js` and the `hypervisor-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-hypervisor-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → ⋮ → Resources** → Add resource:
   - URL: `/local/hypervisor-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

### Visual editor

Edit a dashboard, click **Add card** and search for **Hypervisor Card** or **Hypervisor Mini Card**. The first ESXi host is preselected; pick another one in the list if you have several, set an optional title, choose the sections to display and the language. Options left at their default are kept out of the generated YAML.

### Minimal

```yaml
type: custom:hypervisor-card
```

```yaml
type: custom:hypervisor-mini-card
```

### Full options

```yaml
type: custom:hypervisor-card
host: esxi-01.lan
title: Lab
url: https://esxi-01.lan/ui
show_system: true
show_history: true
show_counts: true
show_vms: true
show_datastores: true
show_host: true
show_controls: true
only_running: false
expand_vms: false
expand_datastores: false
expand_host: false
cpu_warning: 70
cpu_critical: 90
ram_warning: 80
ram_critical: 95
storage_warning: 80
storage_critical: 90
language: fr
```

```yaml
type: custom:hypervisor-mini-card
host: esxi-01.lan
show_license: true
zoom: true
```

### Options reference

| Option | Card | Default | Description |
|---|---|---|---|
| `host` | both | First host | ESXi Stats host to display: its name (`esxi-01.lan`) or its Home Assistant device id (set by the visual editor) |
| `title` | both | Host name | Card title |
| `url` | both | Detected | Address opened in a new tab by the header icon: the host's web UI when the integration advertises it, else the ESXi Stats project page |
| `illustration` | both | `true` | Illustrated header: a server rack with its VMs beside it, coloured by the host's state (LEDs grey for VMs switched off, an amber LED for maintenance or a licence expiring, a blinking red one for a VM in alert, everything grey and asleep when the host is offline). `false`: the classic header |
| `animations` | both | `true` | The animations and the transitions: `false` stops everything that moves in this card, as the reduced motion setting of the system does for all of them |
| `illustration_theme` | both | `auto` | Day or night picture: `auto` (follows the Home Assistant theme), `day` or `night`. Honours the OS "reduce motion" setting |
| `show_title` / `show_subtitle` | both | `true` | Show the title / the subtitle (version, uptime) in the header |
| `show_system` | both | `true` | CPU, memory and running VMs gauges |
| `show_history` | both | `true` | CPU and memory curves of the last 24 hours, from the recorder's 5-minute statistics |
| `show_counts` | both | `true` | Datastores, snapshots, uptime and licence tiles |
| `show_vms` | both | `true` | Virtual machines section |
| `show_datastores` | both | `true` | Datastores section |
| `show_host` | both | `true` | Host section (power policy, maintenance, temperature, reboot and shutdown) |
| `show_controls` | both | `true` | Power, reboot and snapshot buttons (administrators only) |
| `only_running` | both | `false` | The VM list opens on the **Running** filter |
| `expand_vms` / `expand_datastores` / `expand_host` | both | `false` | Section expanded when the card loads (click its title to fold / unfold) |
| `cpu_warning` / `cpu_critical` | both | `70` / `90` | CPU usage (%) from which the CPU gauge, row or bar turns orange / red |
| `ram_warning` / `ram_critical` | both | `80` / `95` | Memory usage (%) from which the memory gauge, row or bar turns orange / red |
| `storage_warning` / `storage_critical` | both | `80` / `90` | Datastore or storage usage (%) from which it turns orange / red |
| `show_license` | mini | `true` | Licence in the footer |
| `zoom` | mini | `true` | Detail button at the top right: switches to the full card and back (`false` removes it) |
| `language` | both | Auto | Force language: `en`, `fr`, `de`, `es`, `sr`, `sr-Latn`, `it`, `nl`, `pt`, `pl`, `ro`, `da`, `sv`, `bg`, `ru`, `uk`, `hu`, `sk`, `cs`, `sl`, `lv` or `el` |
| `name`, `platform`, `entities`, `vms`, `datastores` | both | — | **YAML only**: a generic hypervisor, see below |

## Generic hypervisors (Nutanix)

Without an integration of its own, a hypervisor is described in the card's YAML: the card's values mapped to your entities. Every key is optional; a card with `entities`, `vms` or `datastores` uses this mapping instead of ESXi Stats.

```yaml
type: custom:hypervisor-card
name: Nutanix CE
platform: AOS                               # shown before the version in the subtitle
entities:
  status: sensor.nutanix_cluster_status     # on / ok / online… or off / offline / critical…
  version: sensor.nutanix_aos_version
  uptime: sensor.nutanix_cluster_uptime     # hours (or the sensor's unit: d, min, s), or a timestamp
  cpu: sensor.nutanix_cluster_cpu           # %
  memory: sensor.nutanix_cluster_memory     # %
  storage: sensor.nutanix_cluster_storage   # %
  snapshots: sensor.nutanix_snapshots       # a count
  license: sensor.nutanix_license_days      # days left
  resiliency: sensor.nutanix_resiliency     # any text (OK, Warning…)
vms:
  - name: Database
    power: switch.nutanix_vm_database       # turned on / off by the power buttons; its state is the VM's
    state: sensor.nutanix_vm_database_state # optional: running / on, off / stopped, suspended / paused
    cpu: sensor.nutanix_vm_database_cpu     # %
    memory: sensor.nutanix_vm_database_mem  # %
    ip: sensor.nutanix_vm_database_ip
    os: sensor.nutanix_vm_database_os
    uptime: sensor.nutanix_vm_database_uptime
    snapshots: sensor.nutanix_vm_database_snapshots
    reboot: script.nutanix_reboot_database  # a button, input_button or script
    snapshot: script.nutanix_snapshot_database
  - switch.nutanix_vm_web_front             # a bare entity id: the VM's power switch, named after it
datastores:
  - name: default-container
    entity: sensor.nutanix_container_default  # % used
  - name: backup-container
    used: sensor.backup_used                # or used (or free) and total, in the same unit
    total: sensor.backup_total
```

Nutanix exposes all of it through the Prism REST API (Prism Element v2 or Prism Central v4): a [RESTful](https://www.home-assistant.io/integrations/rest/) sensor per value, a RESTful switch or a script calling the VM power endpoint, and a script for snapshots.

| Generic card | Generic mini card |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-generic.png" alt="hypervisor-card, generic" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/mini-card-generic.png" alt="hypervisor-mini-card, generic" width="400"> |

## Screenshots

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card.png" alt="Full card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-dark.png" alt="Full card, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-vms.png" alt="Virtual machines" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-vms-dark.png" alt="Virtual machines, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-vm-detail.png" alt="A VM unfolded" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-vm-detail-dark.png" alt="A VM unfolded, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-confirm.png" alt="Snapshot deletion confirmation" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-confirm-dark.png" alt="Snapshot deletion confirmation, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-datastores.png" alt="Datastores and host" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-datastores-dark.png" alt="Datastores and host, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/mini-card.png" alt="Mini card" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/mini-card-dark.png" alt="Mini card, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/mini-card-zoom.png" alt="Mini card zoomed in" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/mini-card-zoom-dark.png" alt="Mini card zoomed in, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-generic-dark.png" alt="Generic card, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/mini-card-generic-dark.png" alt="Generic mini card, dark" width="400"> |

### Animations

| Animation | Light | Dark |
|---|---|---|
| The illustrated header through the host's states: VMs switched off, maintenance, a VM in alert, the host offline | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-header.gif" alt="Header states" width="360"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-header-dark.gif" alt="Header states, dark" width="360"> |
| The VM section unfolding, then a VM | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-sections.gif" alt="Sections" width="360"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-sections-dark.gif" alt="Sections, dark" width="360"> |
| The gauges following a load peak | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-gauges.gif" alt="Gauges" width="360"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/card-gauges-dark.gif" alt="Gauges, dark" width="360"> |
| The mini card's detail button | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/mini-card-zoom.gif" alt="Mini card zoom" width="360"> | <img src="https://raw.githubusercontent.com/juju35/ha-hypervisor-card/main/screenshots/mini-card-zoom-dark.gif" alt="Mini card zoom, dark" width="360"> |

## How it works

ESXi Stats (0.8 or later) creates a device per host and per VM, with one sensor per attribute (`<vm> Cpu Use Pct`, `<host> Cpuusage Ghz`…), a power switch, a reboot button and snapshot buttons. The cards read the entity and device registries: a device is a host or a VM by its identifier (`host_…`, `vm_…`), and each entity by the attribute its entity id ends with. Licences and datastores are the `ESXi License …` and `ESXi Datastore …` sensors. Renaming the entities of ESXi Stats breaks this discovery: map them in YAML instead.

- **CPU and memory** of the host: used GHz / total GHz and used GB / total GB; of a VM: its CPU usage and the host memory it consumes against its allocated memory.
- **vCenter with several hosts**: each card shows the VMs whose `Host Name` sensor names its host. Datastores carry no host in ESXi Stats: every host lists all of them.
- **Snapshots**: ESXi Stats counts them and creates them with a name of its own (`HA_Snapshot_<date>`); it can delete the oldest, the latest or all of them, not one by name, hence these three buttons.
- **Actions**: powering a VM on is immediate; shutting it down, rebooting, taking or deleting snapshots and rebooting or shutting down the host ask for confirmation. Buttons are shown to administrators only; a VM's power button acts on its switch.
- **Header colour**: green when the host runs, orange in maintenance, when a VM is in the yellow or the licence expires within 30 days, red when offline, when a VM is in the red or the licence expired. VMs switched off are a normal state: the picture greys their LEDs, the colour stays green.

Thresholds:

| Value | Orange | Red |
|---|---|---|
| CPU usage | 70 % | 90 % |
| Memory usage | 80 % | 95 % |
| Storage usage | 80 % | 90 % |
| Licence | 30 days left or less | expired |

## Development

```bash
npm install
npm run build        # bundles src/ into dist/hypervisor-card.js
npm run check        # builds and checks the card (run in CI)
npm run screenshots  # renders the cards with mock data (scripts/mock-states*.mjs) into screenshots/, PNG and animated GIF (needs ffmpeg)
```

The **Screenshots** workflow re-renders `screenshots/` on every pull request touching `src/`, `scripts/`, `images/` or `package-lock.json` and commits the refreshed captures onto the pull request's branch, so the README always matches the code.

The source is split into ES modules under `src/` (entry `src/index.js`); `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves. `dist/` is not committed: CI builds it, and the release workflow attaches it to the release.

### Releasing

A release is started by hand only (`gh workflow run release.yml`) and publishes the version of `main` when it has no tag yet: bump `version` in `package.json` and `package-lock.json` and add a `## <version>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-hypervisor-card/blob/main/CHANGELOG.md) in the same pull request.

## Translations

The cards auto-detect the language from your Home Assistant settings. Currently supported:

| Language | Code |
|---|---|
| English | `en` |
| Français | `fr` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (European) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## Credits

ESXi Stats is a project by [wxt9861](https://github.com/wxt9861/esxi_stats). VMware and Nutanix logos from [Simple Icons](https://simpleicons.org) (CC0). The idea of this card comes from [GotierLdl](https://github.com/GotierLdl) ([ha-docker-card#105](https://github.com/juju35/ha-docker-card/issues/105)).

## License

[MIT](https://github.com/juju35/ha-hypervisor-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
