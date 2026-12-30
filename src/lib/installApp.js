// Riconosce dispositivo e browser per scegliere come installare l'app.
export function detectInstall({ userAgent: ua = "", platform = "", maxTouchPoints = 0 } = {}) {
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|musical_ly|Telegram|LinkedInApp|; wv\)/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (platform === "MacIntel" && maxTouchPoints > 1);
  if (isIOS) {
    if (inApp) return "ios-inapp";
    return /CriOS|FxiOS|EdgiOS|OPT\//i.test(ua) ? "ios-other" : "ios";
  }
  if (/Android/i.test(ua)) {
    // Dentro altre app o in Firefox l'installazione diretta non esiste: si passa a Chrome.
    if (inApp || /Firefox\//i.test(ua)) return "android-other";
    return "android";
  }
  if (/Firefox\//i.test(ua)) return "desktop-firefox";
  if (/Safari\//i.test(ua) && !/Chrome|Chromium|Edg/i.test(ua)) return "mac-safari";
  return "desktop";
}

// Solo questi browser aprono da soli la finestra di installazione.
export const canPrompt = (kind) => kind === "android" || kind === "desktop";

// Su Android apre la stessa pagina direttamente in Chrome.
export function chromeIntentUrl(href) {
  const url = new URL(href);
  return `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=com.android.chrome;end`;
}
