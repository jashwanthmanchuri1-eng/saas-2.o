import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "proofdesk",
    entrypoint: "./worker/index.ts",
    compatibilityDate: "2026-12-17",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
    },
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      RAZORPAY_KEY_ID: bindings.secret(),
      RAZORPAY_KEY_SECRET: bindings.secret(),
      RAZORPAY_WEBHOOK_SECRET: bindings.secret(),
      SUPABASE_URL: bindings.secret(),
      SUPABASE_SERVICE_ROLE_KEY: bindings.secret(),
      GROQ_API_KEY: bindings.secret(),
      GEMINI_API_KEY: bindings.secret(),
    },
    domains: ["khronax.online", "www.khronax.online"],
  },
});
