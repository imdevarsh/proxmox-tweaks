# Proxmox Tweaks

## 1.2.1

### Patch Changes

- 9a4d85b: Use local theme files in both development servers while keeping release updates enabled for deployed Workers.

## 1.2.0

### Minor Changes

- e4f5593: Serve customized styles from the latest GitHub release with a local fallback.

### Patch Changes

- f75ca39: Update all 17 presets in light and dark mode with distinct CPU, memory and disk colours and matching colours for sidebars, selections, borders, status indicators, icons and scrollbars.

## 1.1.0

### Minor Changes

- d681157: Add optional resource, navigation and status colors, layout controls, saved themes, JSON import and export, favorites, undo and redo, palette generation, contrast suggestions and expanded preview options.

### Patch Changes

- 05cdfdd: Replace the studio wrench icon with orange sliders in the header and favicon, and refresh the README screenshot.

  Move the project affiliation disclaimer from the installation dialog to the studio footer and add a Star on GitHub button to the header.

  Remove the preview frame and panel shadows in both studio appearances.

- d681157: Keep multiline chart tooltips from changing width as the pointer approaches the edge of the screen.

## 1.0.0

- Choose from 17 presets, customize colors and typography, and preview changes before installing with Stylus.
- Follow Proxmox automatically or choose a fixed appearance. Pair different light and dark presets in one style.
- Share themes without including the Proxmox hostname, or generate a host-specific download in the browser.
- Run the studio locally with Node.js or deploy it to Cloudflare Workers.
