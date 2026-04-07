const TOKEN_STORAGE_KEY = "temple_connect_token";
const USER_STORAGE_KEY = "temple_connect_user";
const TOKEN_COOKIE_NAME = "temple_connect_token";
const TOKEN_COOKIE_MAX_AGE = 60 * 60 * 24;

function decodeBase64Url(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = "=".repeat((4 - (normalized.length % 4)) % 4);
  const encoded = `${normalized}${padding}`;

  if (typeof atob === "function") {
    return atob(encoded);
  }

  return Buffer.from(encoded, "base64").toString("utf-8");
}

export function getTokenPayload(token: string): Record<string, any> | null {
  try {
    const [, payload] = token.split(".");
    if (!payload) {
      return null;
    }

    return JSON.parse(decodeBase64Url(payload));
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string | null | undefined) {
  if (!token) {
    return true;
  }

  const payload = getTokenPayload(token);
  if (!payload?.exp) {
    return false;
  }

  return payload.exp * 1000 <= Date.now();
}

export function setAuthCookie(token: string) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${TOKEN_COOKIE_NAME}=${token}; path=/; max-age=${TOKEN_COOKIE_MAX_AGE}`;
}

export function clearAuthCookie() {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${TOKEN_COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

export function clearStoredAuth() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    localStorage.removeItem(USER_STORAGE_KEY);
  }

  clearAuthCookie();
}

export function persistAuth(user: unknown, token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  }

  setAuthCookie(token);
}

export function getStoredAuth() {
  if (typeof window === "undefined") {
    return { token: null, user: null };
  }

  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const rawUser = localStorage.getItem(USER_STORAGE_KEY);

  if (!token || !rawUser || isTokenExpired(token)) {
    clearStoredAuth();
    return { token: null, user: null };
  }

  try {
    return {
      token,
      user: JSON.parse(rawUser),
    };
  } catch {
    clearStoredAuth();
    return { token: null, user: null };
  }
}
