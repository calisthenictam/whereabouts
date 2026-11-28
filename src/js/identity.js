/**
 * Who is the current user?
 *
 * Demo mode: read name and email from the Outlook profile
 * (Office.context.mailbox.userProfile). Outside Outlook (browser preview)
 * there is no profile, so we use a demo user.
 *
 * Later this file gets a real sign-in (Microsoft Entra via MSAL / Office SSO)
 * that returns a verified token for the database. The rest of the app only
 * uses getProfile(), isConfirmed() and confirm(), so that change stays here.
 */

const CONFIRMED_KEY = "whereabouts.confirmedEmail";

const DEMO_USER = { name: "Demo User", email: "demo.user@example.com" };

/** True when running inside Outlook with a mailbox available. */
export function inOutlook() {
  return typeof Office !== "undefined" && Boolean(Office.context && Office.context.mailbox);
}

/** @returns {{name: string, email: string}} */
export function getProfile() {
  if (inOutlook()) {
    const p = Office.context.mailbox.userProfile;
    return { name: p.displayName, email: p.emailAddress.toLowerCase() };
  }
  return DEMO_USER;
}

/** Has this user already confirmed "Yes, this is me" on this device? */
export function isConfirmed(profile) {
  try {
    return localStorage.getItem(CONFIRMED_KEY) === profile.email;
  } catch {
    return false;
  }
}

export function confirm(profile) {
  try {
    localStorage.setItem(CONFIRMED_KEY, profile.email);
  } catch {
    /* storage blocked: user will be asked again next time */
  }
}

export function signOut() {
  try {
    localStorage.removeItem(CONFIRMED_KEY);
  } catch {
    /* ignore */
  }
}

/** "Meshal Al" -> "MA" for the avatar circle. */
export function initials(name) {
  return name
    .replace(/\(.*?\)/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

/** First name for friendly messages: "Alex Morgan" -> "Alex". */
export function firstName(name) {
  return name.replace(/\(.*?\)/g, "").trim().split(/\s+/)[0] || name;
}
