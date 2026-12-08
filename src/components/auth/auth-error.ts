import { friendlyAuthError } from "@/lib/auth";

/** Email and password mistakes in plain words; anything else keeps the shared message. */
export function authErrorText(error: unknown) {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  const code = (error as { code?: unknown } | null)?.code;
  const text = `${typeof code === "string" ? code : ""} ${raw}`.toLowerCase();
  if (/already registered|already_exists|already exists/.test(text))
    return "That email already has an account. Sign in instead.";
  if (/should be different|same_password/.test(text))
    return "Choose a password that is different from your old one.";
  if (/weak_password|password should|password is known/.test(text))
    return "Choose a stronger password: at least 8 characters, and not a common one.";
  if (/rate limit|rate_limit|security purposes|too many/.test(text))
    return "Too many tries. Wait a minute, then try again.";
  if (/google|captcha|security check/.test(text)) return friendlyAuthError(error);
  if (/failed to fetch|network|fetch failed|load failed/.test(text))
    return "We couldn't reach Mellox. Check your connection and try again.";
  if (/session missing|session_not_found|session_expired|otp_expired/.test(text))
    return "This link has expired. Ask for a new one.";
  return friendlyAuthError(error);
}
