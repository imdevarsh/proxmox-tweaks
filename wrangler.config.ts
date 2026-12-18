import { defineWranglerConfig } from "wrangler/experimental-config";

export default defineWranglerConfig({
	build: {
		command: "node scripts/build.js",
		watchDir: [
			"public",
			"src/proxmox.css",
			"src/assets.js",
			"package.json",
		],
	},
	assetsDirectory: "./.generated/public",
});
