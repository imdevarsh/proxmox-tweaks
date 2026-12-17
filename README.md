# Proxmox Tweaks

Pick one of 17 palettes or customize a Proxmox VE theme and install it with
[Stylus](https://add0n.com/stylus.html). The theme applies in your browser.
The studio uses sample data and never connects to Proxmox or reads credentials.

![Proxmox Tweaks studio showing the Aurora preset with sample data](docs/studio.png)

## Install the default theme

With Stylus installed, open the `proxmox-tweaks.user.css` release asset and
confirm **Install style**. The default Aurora theme applies to HTTPS pages on
port 8006. Use the studio for another palette or a specific hostname.

If you installed a development build with a higher version number, use
**Reinstall style** to switch to 1.0.0 and reload Proxmox.

## Run the studio

Extract the release ZIP or clone this repository. From its root, run the
following command with Node.js 22.12 or newer. Local use requires no packages or build step.

```sh
node server.js
```

1. Open [the local studio](http://127.0.0.1:8080/).
2. Choose a preset or use **Customize** for the background, surfaces, accent,
   text, font and corner radius. Your browser remembers the current selection.
   The studio follows the palette's light or dark appearance by default. The
   sun or moon button in the header sets a separate preference for the studio
   without changing the installed style or shared theme.
3. By default the style matches HTTPS pages on port 8006 and targets the Ext JS
   desktop UI. For a reverse proxy or a single instance, choose **Customize →
   Apply to → Specific HTTPS host** and enter a host such as `pve.example.com`
   or `pve.example.com:8443`.
4. Click **Install with Stylus**, confirm **Install style** and reload Proxmox.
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

The Node server listens on loopback by default. Use `node server.js --port 8081`
to change ports or `--host` to change the bind address. Restart after editing
assets. Keep the repository and environment files outside any web root.

## Deploy to Cloudflare Workers

Use Node.js 24 LTS and pnpm. From the project root in a POSIX shell, install
the locked development tools and try the Worker locally.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm dev
```

Open [the local Worker](http://localhost:8787/). Stop it with Ctrl+C, then
run the following commands for a manual deployment to your Cloudflare account.

```sh
pnpm run deploy --dry-run
pnpm exec wrangler login
pnpm run deploy
```

Wrangler prints the public URL. Use the same Worker name for subsequent
deployments so existing Stylus URLs continue to work. No GitHub integration,
database, Proxmox credentials or environment files are required. The Worker
serves static files from a generated directory and handles the dynamic CSS
requests. The build copies an explicit list of files. Keep the site at the
root of its domain. To use a custom domain, add one under the Worker's
**Settings → Domains & Routes**.

## Development

- `public/presets.json` defines each palette in background, surface, accent
  and text order. The first palette is the default.
- `public/studio.js` handles previews, editing and link generation.
- `proxmox.css` targets the desktop Ext JS UI. Changes to Proxmox selectors
  may require updates. Checked on Proxmox VE 9.3.1.
- `server.js` and `worker.js` share `style.js` to generate self-contained styles at
  `/styles/<four-hex-colors>/<radius>/<font>/<target>/proxmox-tweaks.user.css`.
  Lucide icons and the optional Geist font are embedded with their licenses.
  Bump the UserCSS version when releasing stylesheet updates.
- Run `node --test` for the generator and asset tests.

## Prepare a release

Set `version` in `package.json`, run `pnpm install --frozen-lockfile`,
`pnpm test` and `pnpm run release`. The `dist/` directory contains the studio ZIP, standalone
Aurora UserCSS and SHA-256 checksums. Only files listed by the build are included.

## Credits

Proxmox Tweaks is an independent community project.
The studio bundles [Geist](public/geist-LICENSE.txt) and
[Lucide icons](public/lucide-LICENSE.txt).
