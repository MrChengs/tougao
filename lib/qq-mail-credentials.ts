const QQ_MAIL_EMAIL_KEY = "tougao-qq-imap-email";
const QQ_MAIL_AUTH_CODE_KEY = "tougao-qq-imap-auth-code";

export type StoredQqMailCredentials = {
  email: string;
  authCode: string;
};

export function getStoredQqMailCredentials(): StoredQqMailCredentials | null {
  if (typeof window === "undefined") {
    return null;
  }
  const email = window.localStorage.getItem(QQ_MAIL_EMAIL_KEY)?.trim() ?? "";
  const authCode = window.localStorage.getItem(QQ_MAIL_AUTH_CODE_KEY)?.trim() ?? "";
  if (!email || !authCode) {
    return null;
  }
  return { email, authCode };
}

export function saveStoredQqMailCredentials(credentials: StoredQqMailCredentials) {
  window.localStorage.setItem(QQ_MAIL_EMAIL_KEY, credentials.email.trim());
  window.localStorage.setItem(QQ_MAIL_AUTH_CODE_KEY, credentials.authCode.trim());
}

export function clearStoredQqMailCredentials() {
  window.localStorage.removeItem(QQ_MAIL_EMAIL_KEY);
  window.localStorage.removeItem(QQ_MAIL_AUTH_CODE_KEY);
}
