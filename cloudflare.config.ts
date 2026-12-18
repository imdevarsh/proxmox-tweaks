import { defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "proxmox-tweaks",
		compatibilityDate: "2026-06-01",
		entrypoint: "src/worker.js",
		observability: {
			enabled: false,
		},
	},
});
