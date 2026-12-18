// RR-461: a non-secret "signed in" hint so the STATIC pages (role hubs, learn, cv-guide, resume-score, served
// from the CDN with no per-user render) can show "Dashboard"/"Account" instead of "Log in" to a signed-in user.
// It carries no identity and grants nothing: every signed-in page still checks the real httpOnly session.
// Set with the session (createSession), on every signed-in page view (SignedInHintWriter, covers older sessions),
// and cleared on sign-out (destroySession).
export const SIGNED_IN_HINT = "almi_signed_in";
export const SIGNED_IN_HINT_MAX_AGE = 60 * 60 * 24 * 30;

export function readSignedInHint(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split(/;\s*/).some((c) => c === `${SIGNED_IN_HINT}=1`);
}

export function writeSignedInHint(): void {
  if (typeof document === "undefined") return;
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${SIGNED_IN_HINT}=1; path=/; max-age=${SIGNED_IN_HINT_MAX_AGE}; samesite=lax${secure}`;
}
