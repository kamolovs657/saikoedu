// Server bilan aloqa. FormData yuborilsa fayl sifatida ketadi.
export async function api(path, body, uploadToken) {
  const form = body instanceof FormData;
  const headers = { "X-Requested-With": "saiko" };
  if(uploadToken) headers["X-Upload-Token"]=uploadToken;
  if (body && !form) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(`/api/${path}`, {
      method: body ? "POST" : "GET",
      headers,
      body: body ? (form ? body : JSON.stringify(body)) : undefined,
    });
  } catch {
    throw new Error("Server bilan aloqa yo'q. Internetni tekshiring.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new Error(data?.error || "Server bilan aloqa yo'q. Backend ishlayaptimi?");
  }
  return data;
}

// Keep the session check and the first student snapshot in one authenticated request.
export function loadSession() {
  return api(document.hidden ? 'me?dashboard=1' : 'me?dashboard=1&live=1')
}

// Brauzerdagi xatolar admin panelning "Xatolar" bo'limiga tushadi
const sent = new Set();
export function reportError(message, stack = "") {
  // Ignore only the known injected Instagram Android bridge error.
  if (String(message).includes("Error invoking postMessage: Java object is gone") &&
      String(stack).includes("iabjs://navigation_performance_logger_android")) return;
  const key = String(message) + String(stack).slice(0, 80);
  if (sent.has(key) || sent.size > 40) return;
  sent.add(key);
  fetch("/api/report-error", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Requested-With": "saiko" },
    body: JSON.stringify({ message: String(message), stack: String(stack), url: location.pathname }),
  }).catch(() => {});
}

export function installErrorReporting() {
  window.addEventListener("error", (e) =>
    reportError(e.message, `${e.filename}:${e.lineno}:${e.colno}\n${e.error?.stack || ""}`));
  window.addEventListener("unhandledrejection", (e) =>
    reportError(e.reason?.message || e.reason, e.reason?.stack || ""));
}
