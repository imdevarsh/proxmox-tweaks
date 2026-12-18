# Proxmox Tweaks

[Try it now!](https://proxmox-tweaks.devarsh.me/)

Pick one of 17 light and dark preset pairs or customize a Proxmox VE theme and install it with
[Stylus](https://add0n.com/stylus.html). The theme applies in your browser.
The studio uses sample data and never connects to Proxmox or reads credentials.

> Proxmox Tweaks is an independent community project. It is not affiliated with,
> sponsored by, or endorsed by Proxmox Server Solutions GmbH.

> This project was inspired by [Coolify Tweaks](https://coolify-tweaks.techwithanirudh.com/).

![Proxmox Tweaks studio showing the Aurora preset with sample data](docs/studio.png)

## Install the default theme

With Stylus installed, open the `proxmox-tweaks.user.css` release asset and
confirm **Install style**. The default Aurora theme follows the Proxmox color setting on HTTPS pages on
port 8006. Use the studio for another palette or a specific hostname.

If you installed a development build with a higher version number, use
**Reinstall style** to switch to 1.0.0 and reload Proxmox.

## Appearance

**Follow Proxmox** uses the active Proxmox color theme. Light and Dark override
your operating system. With Proxmox set to Auto, the style follows changes to
the system appearance without a reload. This works in one Stylus installation
using the dark stylesheet link on the Proxmox page. No script runs in Proxmox.

- Select the sun or moon tab to preview and edit that palette. Picking a preset
  selects its matching counterpart by default.
- Uncheck **Use the same preset for both** to mix presets, for example Glacier
  for light and Midnight for dark. Custom colors are independent. The font,
  corner radius, layout settings and target apply to both.
- Choose **Always light** or **Always dark** to install a fixed appearance.
  Existing single-palette links and saved choices keep their original mode.
  To upgrade, choose **Follow Proxmox** and reinstall once from the studio.

### Customize and save

- **More colors** controls CPU, memory, disk, borders, the sidebar and selections.
  **Status and icons** controls running, stopped, warning, error, tree icon and
  scrollbar colors. Select **Auto** to restore an individual default. Warning
  and critical indicators follow the states set by Proxmox.
- **Layout and effects** adjusts density, text size, shadows, primary buttons,
  alternating table rows and logo visibility.
- **Randomize** replaces the active palette. **Copy to light** or **Copy to dark**
  replaces the other palette's colors. **Undo** and **Redo** work within the session.
- Pin a built-in preset to move it to the top. **My themes** saves named themes
  in this browser and imports or exports JSON. Loading a theme preserves the
  current installation target. Saved themes and JSON exports omit custom hosts.
- The editor suggests alternatives for low contrast. Use the sliders beside
  the preview screen menu to compare against an approximate stock appearance
  or simulate three types of color vision deficiency. These preview options
  stay out of the installed style. Try **VM summary** for warning and critical
  meters, **Network** for status colors and **Dialog** for buttons and shadows.

## Run the studio

Extract the release ZIP or clone this repository. From its root, run the
following command with Node.js 22.12 or newer. Local use requires no packages or build step.

```sh
node src/server.js
```

1. Open [the local studio](http://127.0.0.1:8080/).
2. Choose a preset or use **Customize** for the background, surfaces, accent,
   text, font and corner radius. Your browser remembers the current selection.
   The studio follows the palette's light or dark appearance by default. The
   sun or moon button in the header sets a separate preference for the studio
   without changing the installed style or shared theme.
3. Click **Install with Stylus**. By default the style matches HTTPS pages on port 8006 and targets the Ext JS
   desktop UI. Enable **Custom hosts** alongside the default or turn off
   **Port 8006** to limit the theme to your list. Enter
   a host such as `pve.example.com` or `192.168.1.100:8443`. Use **Add another host**
   to cover multiple machines with one installation. Each row defaults to HTTPS.
   Select HTTP for an unencrypted connection or paste a URL to detect its protocol.
   The theme applies to the entire origin, ignoring the pasted path, query and fragment.
4. Click **Continue to Stylus**, confirm **Install style** and reload Proxmox.
   Choose **Reinstall style** to replace an existing theme. You can also use
   **View CSS** to copy or download the full UserCSS file.

You can stop the studio once the style is installed. It needs to be running
for new installs or update checks. Disable or remove Proxmox Tweaks in Stylus
to return to the built-in theme.

The live preview illustrates the selected colors and controls with sample
data. Proxmox keeps its own navigation and layout. The style adjusts the
colors of the performance charts and their legends together.
The three metric cards appear on compatible PVE 9 node summaries with at
least 660 px of available content width. Smaller panels retain compact rows.

## Sharing and hosting

**Copy theme link** stores the selection in the link fragment. The recipient
needs access to the studio at that address. A localhost link works with
another local copy on the same port. Shared links omit custom hosts.

Direct installation and update checks include the target in the stylesheet URL.
If you want to keep a hostname private, choose **View CSS** and copy or
download the style. The browser adds the hostname locally. Reapply manual
copies to pick up updates.

The Node server listens on loopback by default. Use `node src/server.js --port 8081`
to change ports or `--host` to change the bind address. Restart after editing
assets. Keep the repository and environment files outside any web root.

## Deploy to Cloudflare Workers

Use Node.js 24 LTS and pnpm. From the project root in a POSIX shell, install
the locked development tools and try the Worker locally.

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm dev
```

Both `pnpm start` and `pnpm dev` use local theme files without contacting GitHub.
Restart `pnpm start` after edits. The development Worker rebuilds watched assets automatically.

Run `pnpm format` to format JavaScript, HTML, and CSS with Prettier.
Use `pnpm format:check`
to check formatting without writing files. `pnpm run check` runs the formatting
check and tests, just as CI does.

Open [the local Worker](http://localhost:8787/). Stop it with Ctrl+C, then
run the following commands for a manual deployment to your Cloudflare account.

```sh
pnpm run deploy --dry-run
pnpm exec cf auth login
pnpm run deploy
```

Cloudflare CLI prints the public URL. Use the same Worker name for subsequent
deployments so existing Stylus URLs continue to work. No GitHub integration,
database, Proxmox credentials or environment files are required. The Worker
serves static files from a generated directory and handles the dynamic CSS
requests. The build copies an explicit list of files. Keep the site at the
root of its domain. To use a custom domain, add one under the Worker's
**Settings → Domains & Routes**.

## Development

- `public/presets.json` and `public/variants.json` define paired palettes in background, surface, accent
  and text order. The first palette is the default.
- `public/studio.js` handles previews, editing and link generation.
- `src/proxmox.css` targets the desktop Ext JS UI. Changes to Proxmox selectors
  may require updates. Checked on Proxmox VE 9.3.1.
- `src/server.js` and `src/worker.js` share `src/style.js` to generate self-contained styles at
  `/styles/auto/<light>/<dark>/<radius>/<font>/<target>/proxmox-tweaks.user.css`.
  Palettes can append optional hex colors with `a` for intermediate automatic
  values. Non-default layouts append six digits to the font after a hyphen.
  Fixed links use `light/<palette>` or `dark/<palette>` in place of
  `auto/<light>/<dark>`. Legacy paths with just `<palette>` also work.
  Lucide icons and the optional Geist font are embedded with their licenses.
  For valid stylesheet GET requests, the deployed Worker fetches `theme.json` from the
  latest GitHub release and caches it for five minutes per Worker
  isolate. Only the fixed asset URL goes to GitHub. The bundle contains the
  release version, CSS, font, licenses and preset pairs. If unavailable or
  invalid, the Worker uses its last good bundle or the local build and retries
  on a request after one minute. This also covers releases before `theme.json`.
  The studio UI and generator code still require a deployment to change.
- Run `node --test` for the generator and asset tests in `tests/`.
- `scripts/build.js` stages Worker assets and `scripts/release.js` packages releases.

## Prepare a release

Install development tools with `pnpm install --frozen-lockfile`. For each
user-facing change, run `pnpm changeset` and commit the generated Markdown
file with the change. Use `pnpm release:status` to preview pending bumps.

The initial **1.0.0** release already has a [changelog entry](CHANGELOG.md).
For subsequent releases, run `pnpm release:version` once to consume pending
changesets. Review and commit the updated version, changelog and removed
changeset files. This project stays private on npm.

Run `pnpm test` and `pnpm run release` to check the build locally. The build
writes the studio ZIP, standalone Aurora UserCSS, theme.json, SHA-256 checksums and release
notes to `dist/`. It includes only explicitly listed project files.

To publish from a clean, pushed commit on main, run the following commands.

```sh
tag="v$(node -p "require('./package.json').version")"
git tag -a "$tag" -m "Proxmox Tweaks $tag"
git push origin "refs/tags/$tag"
```

GitHub Actions tests pull requests and pushes to main. A pushed version tag
also publishes a GitHub release with the latest changelog entry and all four
downloads. The tag must match the package and changelog versions. Cloudflare
deployment remains separate.

## Credits

The studio bundles [Geist](public/geist-LICENSE.txt) and
[Lucide icons](public/lucide-LICENSE.txt).
