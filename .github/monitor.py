"""Independent SAIKO checks. No credentials are sent to the monitored website."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import time
from urllib.error import HTTPError
from urllib.request import Request, build_opener, HTTPRedirectHandler

CHECKS = {
    "Sayt": "https://saikoedu.vercel.app/login",
    "Kirish xizmati": "https://saikoedu.vercel.app/api/me",
    "Backend va Turso": "https://saikoedu-backend.vercel.app/healthz",
}
STATE = Path(".saiko-monitor/status")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def valid(component, status, data):
    if component == "Sayt":
        return status == 200 and b'id="root"' in data and b'SAIKO EDU' in data
    payload = json.loads(data)
    if component == "Kirish xizmati":
        # Anonymous requests should get the app's own authentication error.
        return status == 401 and payload.get("error") == "Avval kiring."
    return status == 200 and payload.get("status") == "ok" and payload.get("database") == "turso"


def check(component):
    try:
        request = Request(CHECKS[component], headers={"Cache-Control":"no-cache","User-Agent":"SaikoEduMonitor/1"})
        try:
            response = build_opener(NoRedirect).open(request, timeout=15)
        except HTTPError as exc:
            response = exc
        with response:
            code, data = response.status, response.read(262144)
        if valid(component, code, data):
            return None
        return "HTTP "+str(code)
    except (ValueError, AttributeError):
        return "Kutilmagan javob"
    except Exception:
        return "Ulanib bo‘lmadi"


def probe():
    pending = list(CHECKS)
    with ThreadPoolExecutor(max_workers=3) as pool:
        for attempt in range(2):
            if attempt:
                time.sleep(8)
            errors = {name:err for name,err in zip(pending,pool.map(check,pending)) if err}
            if not errors:
                return {}
            pending = list(errors)
    return errors


def send(token, chat, text):
    if not re.fullmatch(r"[0-9]+:[A-Za-z0-9_-]+",token) or not re.fullmatch(r"[1-9][0-9]*",chat):
        raise SystemExit("Telegram tokeni yoki shaxsiy chat ID formatini tekshiring.")
    body = json.dumps(dict(chat_id=chat,text=text,link_preview_options={"is_disabled":True})).encode()
    request = Request("https://api.telegram.org/bot"+token+"/sendMessage", data=body,
                      headers={"Content-Type":"application/json"})
    try:
        with build_opener(NoRedirect).open(request,timeout=12) as response:
            result=json.load(response)
        if result.get("ok") and str(result["result"]["chat"]["id"]) == chat:
            return
    except Exception:
        pass
    raise SystemExit("Telegram xabari yetkazilmadi. Start, token va chat ID ni tekshiring.")


def main():
    errors = probe()
    state = "down" if errors else "up"
    previous = STATE.read_text().strip() if STATE.exists() else ""
    token = os.getenv("SAIKO_ALERT_TOKEN","").strip()
    chat = os.getenv("SAIKO_ALERT_CHAT_ID","").strip()
    print("Checks:", errors or "OK")
    manual = os.getenv("GITHUB_EVENT_NAME") == "workflow_dispatch"
    if not token or not chat:
        if manual:
            raise SystemExit("Add SAIKO_ALERT_TOKEN and SAIKO_ALERT_CHAT_ID to Actions secrets.")
        print("Telegram is not configured. No notification sent.")
        if errors:
            raise SystemExit("Service unavailable.")
        return
    if previous != state or manual:
        stamp = datetime.now(timezone(timedelta(hours=5))).strftime("%d.%m.%Y %H:%M")
        if errors:
            message = "🔴 SAIKO EDU · Nosozlik aniqlandi\n" + "\n".join(
                name+" — "+problem for name,problem in errors.items())
        elif previous == "down":
            message = "🟢 SAIKO EDU · Xizmatlar tiklandi"
        else:
            message = "✅ SAIKO EDU · Kuzatuv ulandi. Barcha tekshiruvlar muvaffaqiyatli."
        send(token, chat, message+"\nToshkent · "+stamp)
        STATE.parent.mkdir(exist_ok=True)
        STATE.write_text(state)
        if os.getenv("GITHUB_OUTPUT"):
            with open(os.environ["GITHUB_OUTPUT"],"a") as out:
                print("save=true",file=out)


if __name__ == "__main__":
    main()
