import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "proofdesk",
    compatibilityDate: "2026-12-17",
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      notFoundHandling: "single-page-application",
    },
    domains: ["khronax.online", "www.khronax.online"],
  },
});
