# Changelog

## 1.2.0 - 2027-01-01

### Features
- **`animations: false`**: stops everything that moves in one card, its animations and its transitions, and keeps its states and its buttons. In YAML and in the visual editor, for the full card and the mini card. Nothing changes without it, and the reduced motion setting of the system still stops them everywhere.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.1.1 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.

## 1.1.0 - 2026-12-22

### Features
- The cloud of the illustrated header is redrawn in relief, day and night: rounded puffs, a light edge and a soft shade.

## 1.0.0 - 2026-12-13

### Features

- Hypervisor Card and Hypervisor Mini Card (`custom:hypervisor-card`, `custom:hypervisor-mini-card`), with a visual editor
- VMware ESXi / vCenter through ESXi Stats 0.8+, discovered from the entity and device registries
- Generic hypervisors (Nutanix and others) from entities mapped in YAML
- Animated illustrated header (server rack and its VMs) coloured by the host's state, day and night pictures
- CPU, memory and running VMs gauges with their 24 h history; datastores, snapshots, uptime and licence tiles
- Virtual machines list with filters; a VM unfolds with its details, power, reboot and snapshot buttons and its snapshots (delete oldest, latest or all)
- Datastores and host sections (power policy, maintenance, temperature, host reboot and shutdown)
- Confirmation before every action but powering a VM on; actions for administrators only
- 22 languages
