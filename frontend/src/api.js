// Server bilan aloqa. FormData yuborilsa fayl sifatida ketadi.
// Only explicit read-only requests are staged. Each response can be picked
// up once, by this tab, and is discarded on writes or session transitions.
const staged = new Map()
const pendingReads=new Map()
function readOnce(path){
  if(!views.has(path))return request(path)
  const existing=pendingReads.get(path)
  if(existing)return existing
  const promise=request(path).finally(()=>{
    if(pendingReads.get(path)===promise)pendingReads.delete(path)
  })
  pendingReads.set(path,promise)
  return promise
}
const views = new Set(['showcase/creator','showcase/self','my-card','section-awards',
  'market','people','medals','channel?before=0','admin/submissions?status=pending',
  'admin/medals','admin/lessons','admin/reports','admin/errors','standings',
  'rooms','admin/mentor-inbox','admin/reels','admin/studio','admin/channel?before=0','admin/mobile-news',
  'admin/graduation','admin/health','admin/students','admin/overview','admin/card','admin/gifts','notebook'])
function invalidate(){staged.clear();pendingReads.clear()}
if(typeof window!=='undefined'){
  window.addEventListener('pagehide',invalidate)
  document.addEventListener('visibilitychange',invalidate)
}
export function prepare(...paths){
  if(document.hidden||navigator.connection?.saveData||/2g/.test(navigator.connection?.effectiveType||''))return
  for(const path of paths){
    if(!views.has(path)&&!/^lesson\/[A-Za-z0-9_-]+$/.test(path))continue
    if(staged.has(path)||staged.size>=11)continue
    const promise=readOnce(path)
    const entry={promise}
    staged.set(path,entry)
    promise.then(value=>{
      if(staged.get(path)!==entry)return
      entry.value=value
      if(path==='admin/studio'&&value?.channel)prepare('admin/channel?before=0')
    },()=>{})
    const expire=()=>{if(staged.get(path)===entry)staged.delete(path)}
    promise.catch(expire)
    setTimeout(expire,path.startsWith('lesson/')?25000:20000)
  }
}
// Read only during the first render. The normal effect consumes the same
// request, or fetches a fresh copy if it was invalidated in the meantime.
export function prepared(path){return staged.get(path)?.value}

export function api(path,body,uploadToken){
  if(body){
    if(path==='login?entry=1'||path==='admin/impersonate?entry=1')window.dispatchEvent(new Event('entry-start'))
    invalidate()
    return request(path,body,uploadToken).finally(invalidate)
  }
  const pending=staged.get(path)
  if(!pending)return readOnce(path)
  staged.delete(path)
  return pending.promise
}

async function request(path, body, uploadToken) {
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
  if (path==='login?entry=1'||path==='admin/impersonate?entry=1')window.dispatchEvent(new CustomEvent('entry-response',{detail:res.headers.get('X-Saiko-Duration')}))
  if(res.status===401||res.status===403)invalidate()
  if (res.status===401 && !/^(me|login)(\?|$)/.test(path)){
    invalidate()
    window.dispatchEvent(new Event('saiko-session-ended'))
  }
  if (!res.ok || !data) {
    throw new Error(data?.error || "Server bilan aloqa yo'q. Backend ishlayaptimi?");
  }
  return data;
}

// Keep the session check and the first student snapshot in one authenticated request.
export function loadSession() {
  return api('me?entry=1&dashboard=1')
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
