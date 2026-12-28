// alerts.ts — operational alerts to a chat webhook (Slack- or Discord-
// compatible JSON), proposal workstream G: "background-job heartbeats and AI
// spend anomaly alerts". One that needs a person (`email`) also goes to the
// staff inbox (BILLING_ADMIN_EMAILS). Deduplicated per alert key for a cooldown window in
// the shared cache, so a failing job alerts once an hour, not every minute.
import "server-only";
import { cache } from "@/server/cache/store";
import { log } from "./logger";

export type Alert = {
  key: string;
  severity: "warning" | "critical";
  title: string;
  detail: string;
  /** Also email Mellox staff, with an optional button: [label, URL]. */
  email?: boolean;
  action?: [string, string];
  /** How long the same key stays quiet after an alert (default one hour). */
  cooldownSeconds?: number;
};

const COOLDOWN_SECONDS = 3600;

/** "none" = nowhere to send it (no webhook, no staff inbox). Anything else counts as delivered. */
export type AlertSink = (alert: Alert) => Promise<void | "sent" | "none">;

async function emailStaff(alert: Alert): Promise<"sent" | "none"> {
  if (!alert.email) return "none";
  const { notifyAdmins } = await import("@/server/billing/notify.server");
  const outcome = await notifyAdmins({
    subject: alert.title,
    text: alert.detail,
    action: alert.action,
  });
  if (outcome === "failed") throw new Error("the staff email was not accepted");
  return outcome;
}

const webhookSink: AlertSink = async (alert) => {
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url) return "none";
  const text = `${alert.severity === "critical" ? "🔴" : "🟠"} *${alert.title}*\n${alert.detail}`;
  // `text` for Slack, `content` for Discord — both ignore the other field.
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, content: text }),
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`alert webhook answered ${response.status}`);
  return "sent";
};

/** Both channels are tried; the alert counts as delivered when either one took it. */
const defaultSink: AlertSink = async (alert) => {
  const results = await Promise.allSettled([webhookSink(alert), emailStaff(alert)]);
  if (results.some((r) => r.status === "fulfilled" && r.value === "sent")) return "sent";
  const failed = results.find((r) => r.status === "rejected");
  if (failed) throw (failed as PromiseRejectedResult).reason;
  return "none";
};

let sink: AlertSink = defaultSink;

export function setAlertSink(next: AlertSink | null): void {
  sink = next ?? defaultSink;
}

/**
 * Send an alert unless the same key alerted within the cooldown. Returns whether
 * it was delivered. A failed delivery lifts the cooldown, so the next check tries
 * again instead of staying quiet for a day about something nobody was told.
 */
export async function sendAlert(alert: Alert): Promise<boolean> {
  const key = `alert:${alert.key}`;
  const n = await cache.incr(key, alert.cooldownSeconds ?? COOLDOWN_SECONDS);
  if (n > 1) return false;
  log.warn(`alert: ${alert.title}`, {
    key: alert.key,
    severity: alert.severity,
    detail: alert.detail,
  });
  try {
    if ((await sink(alert)) !== "none") return true;
    // Nothing is set up to receive it: asking again in five minutes won't help.
    log.error("alert reached nobody: set ALERT_WEBHOOK_URL or BILLING_ADMIN_EMAILS with Resend", {
      key: alert.key,
    });
    return false;
  } catch (error) {
    log.error("alert delivery failed", { key: alert.key, error });
    await cache.del(key).catch(() => {});
    return false;
  }
}
