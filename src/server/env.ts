// env.ts — the one place server configuration is declared and validated
// (proposal workstream G). Validated once at boot from src/instrumentation.ts:
// in production a missing REQUIRED variable stops the server with a clear
// message instead of failing later on the first request that needs it;
// missing OPTIONAL variables are listed once as warnings (features degrade).
import "server-only";
import { z } from "zod";
import { globalBillingMode } from "./billing/mode.server";

const optionalUrl = z.string().url().optional().or(z.literal(""));

const Schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  // Core — required in production.
  APP_URL: z.string().url(),
  NEXT_PUBLIC_APP_URL: z.string().url().optional(),
  SUPABASE_URL: z.string().url(),
  SUPABASE_PUBLISHABLE_KEY: z.string().min(10),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(10),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z
    .string()
    .trim()
    .regex(/^[a-z0-9_-]{10,100}$/i)
    .optional()
    .or(z.literal("")),
  OPENROUTER_API_KEY: z.string().startsWith("sk-or-"),
  CRON_SECRET: z.string().min(16),
  // Vercel AI Gateway, used for text when AI_PROVIDER=vercel.
  AI_GATEWAY_API_KEY: z.string().optional(),
  // AI models: every text, vision and image call goes through OpenRouter
  // (src/server/ai/task-models.ts). Video runs on VIDEO_PROVIDER.
  OPENROUTER_WEBHOOK_SECRET: z.string().optional(),
  VIDEO_PROVIDER: z.enum(["kie", "openrouter"]).optional(),
  VIDEO_PROVIDER_FALLBACK: z.enum(["openrouter", "kie", "none"]).optional(),
  // Temporary: "kie" draws pictures on KIE while OpenRouter has no balance.
  IMAGE_PROVIDER: z.enum(["kie", "openrouter"]).optional(),
  // KIE draws a picture OpenRouter can't pay for (default on with KIE_API_KEY); "none" = off.
  IMAGE_PROVIDER_FALLBACK: z.enum(["kie", "none"]).optional(),
  IMAGE_MODEL_DEFAULT: z.string().optional(),
  IMAGE_MODEL_PREMIUM: z.string().optional(),
  IMAGE_MODEL_EDIT: z.string().optional(),
  IMAGE_MODEL_PREMIUM_EDIT: z.string().optional(),
  GEO_PROBE_MODELS: z.string().optional(),
  // DEPRECATED: removed when KIE is dropped (docs/adr/0026-openrouter-only-models.md).
  KIE_API_KEY: z.string().optional(),
  // UGC Video Ads (docs/ugc-video-ads.md). Callbacks are optional; polling always works.
  KIE_WEBHOOK_HMAC_KEY: z.string().optional(),
  KIE_USD_PER_CREDIT: z.coerce.number().positive().optional(),
  UGC_DEFAULT_MODEL: z.string().optional(),
  UGC_MAX_CONCURRENT_RENDERS: z.coerce.number().int().min(1).max(20).optional(),
  FEATURE_FLAG_UGC_VIDEO_ENABLED: z.string().optional(),
  PEXELS_API_KEY: z.string().optional(),
  UNSPLASH_ACCESS_KEY: z.string().optional(),
  // Distribution (SDR) — required only when the flag is on.
  FEATURE_FLAG_SDR_ENABLED: z.string().optional(),
  SDR_BASE_URL: optionalUrl,
  SDR_ADMIN_TOKEN: z.string().optional(),
  SDR_SECRET_ENCRYPTION_KEY: z.string().optional(),
  SDR_WEBHOOK_BASE_URL: optionalUrl,
  SDR_WEBHOOK_TOLERANCE_SECONDS: z.coerce.number().int().min(60).optional(),
  // Distribution provider — Post for Me | SDR | none.
  DISTRIBUTION_PROVIDER: z.enum(["postforme", "socialapi", "sdr", "none", "off", ""]).optional(),
  POST_FOR_ME_API_KEY: z.string().startsWith("pfm_").optional().or(z.literal("")),
  POST_FOR_ME_WEBHOOK_SECRET: z.string().optional(),
  // SocialAPI.ai — server-only. Never expose as NEXT_PUBLIC_*.
  SOCIALAPI_API_KEY: z.string().startsWith("sapi_key_").optional().or(z.literal("")),
  SOCIALAPI_BASE_URL: optionalUrl,
  SOCIALAPI_WEBHOOK_SECRET: z.string().optional(),
  SOCIALAPI_WEBHOOK_TOLERANCE_SECONDS: z.coerce.number().int().min(60).optional(),
  FEATURE_FLAG_SOCIALAPI_ENABLED: z.string().optional(),
  // GitHub App (source connector) — server-only. Never expose as NEXT_PUBLIC_*.
  GITHUB_APP_ID: z.string().regex(/^\d+$/).optional().or(z.literal("")),
  GITHUB_APP_SLUG: z.string().optional(),
  GITHUB_APP_NAME: z.string().optional(),
  GITHUB_APP_PRIVATE_KEY: z.string().optional(),
  GITHUB_WEBHOOK_SECRET: z.string().optional(),
  GITHUB_CLIENT_ID: z.string().optional(),
  GITHUB_CLIENT_SECRET: z.string().optional(),
  GITHUB_INSTALL_VERIFICATION: z.enum(["oauth", "install_window", ""]).optional(),
  GITHUB_ALLOWED_RETURN_ORIGINS: z.string().optional(),
  // Google Analytics 4 + Search Console connector (docs/google-analytics-connector.md).
  // A web OAuth client separate from the Supabase sign-in client. Server-only.
  GOOGLE_ANALYTICS_CLIENT_ID: z.string().optional(),
  CANVA_CLIENT_ID: z.string().optional(),
  CANVA_CLIENT_SECRET: z.string().optional(),
  CANVA_TOKEN_ENCRYPTION_KEY: z.string().optional(),
  FEATURE_FLAG_CANVA_MAGIC_LAYERS_ENABLED: z.enum(["true", "false"]).optional(),
  GOOGLE_ANALYTICS_CLIENT_SECRET: z.string().optional(),
  GOOGLE_ANALYTICS_REDIRECT_URI: optionalUrl,
  // base64 of 32 random bytes — encrypts Google refresh/access tokens at rest.
  GOOGLE_TOKEN_ENCRYPTION_KEY: z.string().optional(),
  GOOGLE_ALLOWED_RETURN_ORIGINS: z.string().optional(),
  FEATURE_FLAG_GOOGLE_ANALYTICS_ENABLED: z.string().optional(),
  // Webflow Data API OAuth connector. All three values are server-only.
  WEBFLOW_CLIENT_ID: z.string().optional(),
  WEBFLOW_CLIENT_SECRET: z.string().optional(),
  WEBFLOW_REDIRECT_URI: z.string().optional(),
  WEBFLOW_TOKEN_ENCRYPTION_KEY: z.string().optional(),
  // Wix website connector: Mellox's own Wix app (App ID / App Secret), server-only.
  WIX_CLIENT_ID: z.string().optional(),
  WIX_CLIENT_SECRET: z.string().optional(),
  WIX_REDIRECT_URI: z.string().optional(),
  // Only while the app is unlisted: the id from its share install link.
  WIX_SHARE_URL_ID: z.string().optional(),
  WIX_TOKEN_ENCRYPTION_KEY: z.string().optional(),
  WORDPRESS_TOKEN_ENCRYPTION_KEY: z.string().optional(),
  WORDPRESS_CLIENT_ID: z.string().optional(),
  WORDPRESS_CLIENT_SECRET: z.string().optional(),
  WORDPRESS_REDIRECT_URI: z.string().optional(),
  // AI Visibility rendering fallback + fix verification.
  FEATURE_FLAG_GEO_RENDERING_ENABLED: z.string().optional(),
  GEO_RENDER_EXECUTABLE: z.string().optional(),
  GEO_RENDER_WS_ENDPOINT: z.string().optional(),
  GEO_RENDER_NO_SANDBOX: z.string().optional(),
  GEO_FIX_VERIFY_DELAYS: z.string().optional(),
  // Link marketplace — Rixot fulfilment. Server-only; it can spend real money.
  RIXOT_API_KEY: z.string().optional(),
  RIXOT_BASE_URL: optionalUrl,
  // Pricing. The browser never supplies an amount; these are the only inputs.
  MELLOX_LINK_MARGIN: z.coerce.number().min(1).max(10).optional(),
  MELLOX_CREDITS_PER_USD: z.coerce.number().int().min(1).max(10000).optional(),
  MELLOX_LINK_MAX_ORDER_USD: z.coerce.number().min(1).optional(),
  // Stripe — credit top-ups. Server-only. Never expose as NEXT_PUBLIC_*.
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  /** Public by design (pk_live_ / pk_test_): loads Stripe.js on /checkout. */
  STRIPE_PUBLISHABLE_KEY: z.string().optional(),
  // Composio (connected apps, ADR-0042) — server-only. Never expose as NEXT_PUBLIC_*.
  // COMPOSIO_AUTH_CONFIG_<TOOLKIT> names Mellox's own OAuth app for a toolkit;
  // without one, Composio's managed sign-in is used.
  COMPOSIO_API_KEY: z.string().optional(),
  COMPOSIO_BASE_URL: optionalUrl,
  COMPOSIO_TOOLKIT_VERSION: z.string().optional(),
  FEATURE_FLAG_INTEGRATIONS_ENABLED: z.string().optional(),
  FEATURE_FLAG_INTEGRATIONS_TESTING: z.string().optional(),
  FEATURE_FLAG_CANVA_OWN_APP_ENABLED: z.string().optional(),
  // Tavily (web research) — server-only. Never expose as NEXT_PUBLIC_*.
  // Unset means every research surface degrades to its prior behaviour and
  // reports itself unavailable rather than failing when someone asks.
  TAVILY_API_KEY: z.string().optional(),
  TAVILY_BASE_URL: optionalUrl,
  TAVILY_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).optional(),
  TAVILY_MAX_RETRIES: z.coerce.number().int().min(0).max(5).optional(),
  // Operations — optional.
  REDIS_URL: z.string().optional(),
  SENTRY_DSN: optionalUrl,
  ALERT_WEBHOOK_URL: optionalUrl,
  AGENTS_DISABLED: z.string().optional(),
  AI_USER_DAILY_USD: z.coerce.number().min(0).optional(),
  // Generated-image EXIF/XMP finalization (src/server/assets/image-metadata.server.ts).
  // Fails open when unset/unavailable — never required.
  FEATURE_FLAG_ASSET_METADATA_ENABLED: z.string().optional(),
  ASSET_METADATA_PYTHON_BIN: z.string().optional(),
  ASSET_METADATA_EXIFTOOL_DIR: z.string().optional(),
});

export type ServerEnv = z.infer<typeof Schema>;

const REQUIRED_IN_PRODUCTION = [
  "APP_URL",
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "OPENROUTER_API_KEY",
  "CRON_SECRET",
] as const;

const RECOMMENDED = ["TAVILY_API_KEY", "REDIS_URL", "SENTRY_DSN", "ALERT_WEBHOOK_URL"] as const;

export type EnvReport = { ok: boolean; errors: string[]; warnings: string[] };

/** Configuration inspection only; never treats a decoded JWT as authorization. */
function isServerSecret(value: string): boolean {
  if (/^(?:sb_secret_|sk-or-v1-|sk-ant-|sk-proj-|[sr]k_(?:live|test)_|gh[pousr]_)/i.test(value))
    return true;
  if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(value)) return true;
  const parts = value.split(".");
  if (parts.length !== 3) return false;
  try {
    return JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")).role === "service_role";
  } catch {
    return false;
  }
}

/** Validate an env object. Pure — exported for tests. */
export function checkEnv(env: Record<string, string | undefined>): EnvReport {
  const errors: string[] = [];
  const warnings: string[] = [];
  const production = env.NODE_ENV === "production";

  const parsed = Schema.partial().safeParse(env);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const name = issue.path.join(".");
      // Never echo the value — only the variable name and the rule.
      (production ? errors : warnings).push(`${name}: ${issue.message}`);
    }
  }
  for (const name of REQUIRED_IN_PRODUCTION) {
    if (!env[name]) (production ? errors : warnings).push(`${name} is not set`);
  }
  if (env.FEATURE_FLAG_SDR_ENABLED && /^(1|true|yes)$/i.test(env.FEATURE_FLAG_SDR_ENABLED)) {
    for (const name of [
      "SDR_BASE_URL",
      "SDR_ADMIN_TOKEN",
      "SDR_SECRET_ENCRYPTION_KEY",
      "SDR_WEBHOOK_BASE_URL",
    ]) {
      if (!env[name]) errors.push(`${name} is required when FEATURE_FLAG_SDR_ENABLED is on`);
    }
  }
  if (env.GITHUB_APP_ID) {
    for (const name of ["GITHUB_APP_SLUG", "GITHUB_APP_PRIVATE_KEY", "GITHUB_WEBHOOK_SECRET"]) {
      if (!env[name]) warnings.push(`${name} is not set (the GitHub connector is disabled)`);
    }
    if (!env.GITHUB_CLIENT_ID) {
      warnings.push("GITHUB_CLIENT_ID is not set — GitHub OAuth installs can't be verified");
    }
    if (!env.GITHUB_CLIENT_SECRET) {
      (production ? warnings : warnings).push(
        "GITHUB_CLIENT_SECRET is not set — GitHub installs can't be verified with OAuth" +
          (production ? " and new GitHub connections are refused" : ""),
      );
    }
  }
  if (env.GOOGLE_ANALYTICS_CLIENT_ID || env.GOOGLE_ANALYTICS_CLIENT_SECRET) {
    for (const name of ["GOOGLE_ANALYTICS_CLIENT_ID", "GOOGLE_ANALYTICS_CLIENT_SECRET"]) {
      if (!env[name])
        errors.push(`${name} is required when the Google Analytics connector is configured`);
    }
    const key = env.GOOGLE_TOKEN_ENCRYPTION_KEY ?? "";
    if (!key) {
      errors.push(
        "GOOGLE_TOKEN_ENCRYPTION_KEY is required when the Google Analytics connector is configured",
      );
    } else if (Buffer.from(key, "base64").length !== 32) {
      errors.push("GOOGLE_TOKEN_ENCRYPTION_KEY must be base64 of exactly 32 bytes");
    }
  }
  const videoProvider = (env.VIDEO_PROVIDER ?? "kie").toLowerCase();
  const videoFallback = (env.VIDEO_PROVIDER_FALLBACK ?? "openrouter").toLowerCase();
  if (videoProvider === "kie" && !env.KIE_API_KEY) {
    warnings.push(
      videoFallback === "openrouter"
        ? "KIE_API_KEY is not set (video renders go straight to the OpenRouter fallback)"
        : "KIE_API_KEY is not set and VIDEO_PROVIDER_FALLBACK is off (video generation is unavailable)",
    );
  }
  if (!env.OPENROUTER_WEBHOOK_SECRET) {
    warnings.push(
      "OPENROUTER_WEBHOOK_SECRET is not set (OpenRouter video jobs are advanced by polling only)",
    );
  }
  // Billing: with the switch off nothing is charged and no plan limit applies.
  const enforcement = globalBillingMode(env);
  if (enforcement !== "on") {
    warnings.push(
      enforcement === "shadow"
        ? "BILLING_ENFORCEMENT=shadow (credits and plan limits are only logged, never applied)"
        : "BILLING_ENFORCEMENT is not on (credits are not charged and plan limits are not enforced)",
    );
  }
  if (enforcement === "on" && !env.BILLING_ADMIN_USER_IDS && !env.MELLOX_ADMIN_USER_IDS) {
    warnings.push("BILLING_ADMIN_USER_IDS is not set (nobody can open /admin to activate plans)");
  }
  if ((env.DISTRIBUTION_PROVIDER ?? "").toLowerCase() === "socialapi") {
    errors.push("SocialAPI is retired; set DISTRIBUTION_PROVIDER=postforme");
  }
  if ((env.DISTRIBUTION_PROVIDER ?? "").toLowerCase() === "postforme" && !env.POST_FOR_ME_API_KEY) {
    errors.push("POST_FOR_ME_API_KEY is required when DISTRIBUTION_PROVIDER is postforme");
  }
  // A provider secret in a NEXT_PUBLIC_* variable is inlined into the browser bundle.
  for (const name of Object.keys(env)) {
    if (
      name.startsWith("NEXT_PUBLIC_") &&
      env[name] &&
      (/SECRET|PASSWORD|PRIVATE_KEY|SERVICE_ROLE|ENCRYPTION_KEY|POST_FOR_ME|SOCIALAPI|SDR_ADMIN|GITHUB_WEBHOOK|RIXOT_API|TAVILY_API|COMPOSIO_API|OPENROUTER_API|OPENAI_API|ANTHROPIC_API|KIE_API|FIRECRAWL_API/i.test(
        name,
      ) ||
        isServerSecret(env[name]!))
    ) {
      errors.push(`${name} exposes a server-only secret to the browser — remove it`);
    }
  }
  if (env.SUPABASE_PUBLISHABLE_KEY && isServerSecret(env.SUPABASE_PUBLISHABLE_KEY)) {
    errors.push(
      "SUPABASE_PUBLISHABLE_KEY must be a public key, never a service-role or secret key",
    );
  }
  if (production) {
    for (const name of ["APP_URL", "NEXT_PUBLIC_APP_URL", "NEXT_PUBLIC_SUPABASE_URL"]) {
      if (!env[name]) continue;
      try {
        const url = new URL(env[name]!);
        if (url.protocol !== "https:" || url.username || url.password) {
          errors.push(`${name} must use HTTPS without embedded credentials in production`);
        }
      } catch {
        /* The schema validation already reports malformed URLs. */
      }
    }
    if (/^[123]x0{20}[A-Z]{2}$/i.test(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "")) {
      errors.push("NEXT_PUBLIC_TURNSTILE_SITE_KEY is a testing key; use a production widget key");
    }
    if (!env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()) {
      warnings.push(
        "NEXT_PUBLIC_TURNSTILE_SITE_KEY is not set (authentication bot protection is not activated)",
      );
    }
  }
  if (env.APP_URL && env.NEXT_PUBLIC_APP_URL && env.APP_URL !== env.NEXT_PUBLIC_APP_URL) {
    warnings.push(
      "APP_URL and NEXT_PUBLIC_APP_URL differ — canonical URLs and cron callbacks will disagree",
    );
  }
  if (production && env.APP_URL && /localhost|127\.0\.0\.1/.test(env.APP_URL)) {
    errors.push("APP_URL points at localhost in production");
  }
  for (const name of RECOMMENDED) {
    if (!env[name])
      warnings.push(`${name} is not set (the related feature is degraded or disabled)`);
  }
  return { ok: errors.length === 0, errors, warnings };
}

/** The public origin of this deployment, without a trailing slash. */
export function getAppUrl(): string {
  const raw = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:8080";
  return raw.replace(/\/+$/, "");
}
