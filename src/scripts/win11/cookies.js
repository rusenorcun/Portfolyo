/**
 * Lightweight cookie helpers for Windows 11 desktop persistence.
 * Cookies persist until cleared by the user (default 1 year max-age).
 */

export function getCookie(name) {
  try {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
    return match ? decodeURIComponent(match[1]) : null;
  } catch {
    return null;
  }
}

export function setCookie(name, value, maxAgeSec = 31536000) {
  try {
    const encoded = encodeURIComponent(String(value));
    document.cookie = `${name}=${encoded}; max-age=${maxAgeSec}; path=/; SameSite=Lax`;
  } catch {
    // Ignore if cookies are blocked
  }
}

export function deleteCookie(name) {
  try {
    document.cookie = `${name}=; max-age=0; path=/; SameSite=Lax`;
  } catch {
    // Ignore if cookies are blocked
  }
}
