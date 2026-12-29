"""Local-only Chromium regression checks. Requires playwright and Chromium."""
from pathlib import Path
import os, shutil, threading, time, gzip
from playwright.sync_api import sync_playwright
from werkzeug.serving import make_server
from verify_campus import a,post,pw,m
from flask import request,send_from_directory
import logging
logging.getLogger('werkzeug').setLevel(logging.ERROR)
post(a,'admin/student/998901234567/course',course='web',enabled=True)
root=Path(__file__).resolve().parents[1]/'frontend/dist'
def delay():
    if request.path in ('/api/me','/api/state'):
        time.sleep(.18)
    if request.path.startswith('/assets/') or request.path in ('/','/student','/login','/admin'):
        path=request.path[1:] if request.path.startswith('/assets/') else 'index.html'
        return send_from_directory(folder,path)
m.app.before_request_funcs.setdefault(None,[]).append(delay)
server=make_server('127.0.0.1',0,m.app,threaded=True)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_port)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROME") or shutil.which("chromium"),args=['--no-sandbox'])
    for folder in ([Path(os.environ['BASE_DIST'])] if os.getenv('BASE_DIST') else []) + [root]:
        page=browser.new_page(viewport=dict(width=390,height=844),service_workers='block')
        page.set_default_timeout(6500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        req=[]
        page.on('request',lambda r:req.append(r.url[len(url):]))
        page.goto(url)
        page.wait_for_selector('.welcome h1')
        page.wait_for_selector('#courses')
        page.locator('#lab-text').fill('Test')
        assert page.locator('.lab-output b').inner_text()=='Test'
        req.clear()
        page.goto(url+'/login')
        page.wait_for_selector('input[type=password]')
        page.wait_for_load_state('networkidle')
        sizes=[len(gzip.compress((folder/path[1:]).read_bytes())) for path in set(req) if path.endswith(('.js','.css'))]
        print(folder,'login gzip JS+CSS',sum(sizes),flush=True)
        page.locator('.phone input').fill('901234567')
        page.locator('input[type=password]').fill(pw)
        page.locator('button[type=submit]').click()
        page.wait_for_function("() => !!document.querySelector('.student-dock')")
        req.clear()
        start=time.monotonic()
        page.goto(url+'/student')
        page.wait_for_function("() => !!document.querySelector('.student-dock')")
        print('student ms',round(1000*(time.monotonic()-start)),[x for x in req if x.startswith(('/api/me?','/api/state')) or x=='/api/me'],flush=True)
        if folder==root:
            assert not any(x.startswith('/api/state') or '/Admin-' in x or '/Lesson-' in x for x in req)
        page.get_by_role('button',name='Kurslar',exact=True).first.click()
        assert not errors,errors
        page.close()
    browser.close()
server.shutdown()
