"""Server-only provider calls. Personal tokens never enter the browser or backups."""
import base64,hashlib,secrets,json,re,os
from urllib.parse import urlencode,urlsplit
import requests
from flask import request,jsonify,abort,redirect,session
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives import serialization

SCHEMA="""
CREATE TABLE IF NOT EXISTS service_config(k TEXT PRIMARY KEY,v TEXT);
CREATE TABLE IF NOT EXISTS alerts(id INTEGER PRIMARY KEY AUTOINCREMENT,phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,message TEXT,created INTEGER,seen INTEGER DEFAULT 0,tag TEXT,UNIQUE(phone,tag));
CREATE INDEX IF NOT EXISTS alert_owner ON alerts(phone,id);
CREATE TABLE IF NOT EXISTS receivers(phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,kind TEXT,payload TEXT UNIQUE,PRIMARY KEY(phone,kind));
CREATE TABLE IF NOT EXISTS github_link(phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,login TEXT,account INTEGER UNIQUE);
CREATE TABLE IF NOT EXISTS ai_meter(id INTEGER PRIMARY KEY AUTOINCREMENT,phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,day TEXT,created INTEGER,tokens INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS ai_day ON ai_meter(day,phone);
"""
ORIGIN='https://saikoedu.vercel.app'
CALLBACK=ORIGIN+'/api/github/return'
def ai_provider():
    account=env('CLOUDFLARE_ACCOUNT_ID')
    token=env('CLOUDFLARE_API_TOKEN')
    if account or token:
        return 'Cloudflare Workers AI' if token and re.fullmatch('[a-fA-F0-9]{32}',account) else ''
    return 'OpenAI' if env('OPENAI_API_KEY') else ''

def b64(b):return base64.urlsafe_b64encode(b).decode().rstrip('=')
def env(k):return os.getenv(k,'').strip()
def keypair(row,run):
    key=row("SELECT v FROM service_config WHERE k='vapid'")
    if not key:
        secret=ec.generate_private_key(ec.SECP256R1()).private_numbers().private_value.to_bytes(32,'big')
        run("INSERT OR IGNORE INTO service_config VALUES('vapid',?)",b64(secret))
        key=row("SELECT v FROM service_config WHERE k='vapid'")
    secret=base64.urlsafe_b64decode(key['v']+'=')
    pub=ec.derive_private_key(int.from_bytes(secret,'big'),ec.SECP256R1()).public_key()
    return key['v'],b64(pub.public_bytes(serialization.Encoding.X962,serialization.PublicFormat.UncompressedPoint))
def tg(method,data):
    r=requests.post('https://api.telegram.org/bot'+env('TELEGRAM_BOT_TOKEN')+'/'+method,json=data,timeout=4)
    r.raise_for_status()
    return r.json()['result']
def notifier(row,rows,run,now):
    def notify(p,msg,tag=None):
        try:
            if not run('INSERT OR IGNORE INTO alerts(phone,message,created,tag) VALUES(?,?,?,?)',p,msg[:240],now(),tag).rowcount:return
            for x in rows('SELECT kind,payload FROM receivers WHERE phone=?',p):
                try:
                    if x['kind']=='web':
                        from pywebpush import webpush
                        webpush(json.loads(x['payload']),json.dumps({'message':'Kabinetda yangi xabar bor.'}),vapid_private_key=keypair(row,run)[0],
                                vapid_claims={'sub':ORIGIN},ttl=3600,timeout=3)
                    elif env('TELEGRAM_BOT_TOKEN'):
                        tg('sendMessage',{'chat_id':x['payload'],'text':'SAIKO EDU · '+msg[:200]+'\n'+ORIGIN+'/login'})
                except Exception as e:
                    if getattr(getattr(e,'response',None),'status_code',0) in (404,410):
                        run('DELETE FROM receivers WHERE phone=? AND payload=?',p,x['payload'])
        except Exception:
            # A delivery failure must never roll back the underlying grade or enrolment.
            return
    return notify
def register(app,db,row,rows,run,now,today,learner,require_admin,body,notify,exams):
    def config():
        kv={r['k']:int(r['v']) for r in rows("SELECT * FROM service_config WHERE k IN ('daily','global_limit')")}
        return dict(ai=bool(ai_provider()),provider=ai_provider(),github=bool(env('GITHUB_CLIENT_ID') and env('GITHUB_CLIENT_SECRET')),
           telegram=bool(env('TELEGRAM_BOT_TOKEN')),daily=kv.get('daily',5),global_limit=kv.get('global_limit',40))
    @app.route('/api/admin/services',methods=['GET','POST'])
    def dashboard():
        require_admin()
        if request.method=='POST':
            d=body()
            for k in ('daily','global_limit'):
                if type(d.get(k))!=int or not 0<=d[k]<=1000:abort(400)
            for k in ('daily','global_limit'):
                db().execute('INSERT OR REPLACE INTO service_config VALUES(?,?)',(k,str(d[k])))
            db().commit()
        return jsonify(**config(),**row('SELECT count(*) calls,coalesce(sum(tokens),0) tokens FROM ai_meter WHERE day=?',today()))
    @app.route('/api/hub',methods=['GET','POST'])
    def hub():
        p=learner()
        if request.method=='POST':
            d=body()
            op=d.get('op')
            if op=='read':run('UPDATE alerts SET seen=1 WHERE phone=? AND id<=?',p,d.get('id',0))
            elif op=='test':notify(p,'Sinov bildirishnomasi')
            elif op in ('webOff','telegramOff'):run('DELETE FROM receivers WHERE phone=? AND kind=?',p,op[:-3])
            elif op=='web':
                s=d.get('subscription')
                if not isinstance(s,dict) or not isinstance(s.get('endpoint'),str) or len(json.dumps(s))>4096:abort(400)
                url=urlsplit(s['endpoint'])
                if url.scheme!='https' or url.netloc not in ('fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','push.services.mozilla.com') or not url.path.startswith('/'):abort(400)
                if not isinstance(s.get('keys'),dict) or not all(re.fullmatch('[A-Za-z0-9_-]{16,160}',str(s['keys'].get(k,''))) for k in ('auth','p256dh')):abort(400)
                run("INSERT OR REPLACE INTO receivers VALUES(?,'web',?)",p,json.dumps(dict(endpoint=s['endpoint'],keys=s['keys']),sort_keys=True))
            elif op in ('telegram','confirm') and env('TELEGRAM_BOT_TOKEN'):
                try:
                    if op=='telegram':
                        token=secrets.token_urlsafe(20)
                        session['telegram']=[token,now()+300,p]
                        return jsonify(url='https://t.me/'+tg('getMe',{})['username']+'?start='+token)
                    token,exp,phone=session.get('telegram',('',0,''))
                    if exp<=now() or p!=phone:abort(400)
                    for update in tg('getUpdates',{'timeout':0,'limit':100}):
                        m=update.get('message',{})
                        if m.get('text')=='/start '+token and m['chat']['type']=='private':
                            run("INSERT OR REPLACE INTO receivers VALUES(?,'telegram',?)",p,str(m['chat']['id']))
                            session.pop('telegram',None)
                            break
                    else:return jsonify(error='Botdagi Start tugmasini bosing.'),409
                except Exception:return jsonify(error='Telegram tasdiqlanmadi. Bot sozlamalarini tekshiring.'),503
            else:abort(400)
        rec=row('SELECT login FROM github_link WHERE phone=?',p)
        return jsonify(**config(),login=rec and rec['login'],publicKey=keypair(row,run)[1],
          channels=[x['kind'] for x in rows('SELECT kind FROM receivers WHERE phone=?',p)],
          alerts=rows('SELECT id,message,created,seen FROM alerts WHERE phone=? ORDER BY id DESC LIMIT 50',p))
    @app.post('/api/tutor')
    def tutor():
        p=learner()
        cfg=config()
        if not cfg['ai']:return jsonify(error='AI kaliti ulanmagan.'),503
        d=body()
        q=d.get('question')
        if not isinstance(q,str) or not q.strip() or len(q)>3200:abort(400)
        db().execute('BEGIN IMMEDIATE')
        if (row('SELECT 1 FROM graduation WHERE phone=? AND until>?',p,now()) or
            row('SELECT 1 FROM runs_arena r JOIN contests c ON c.id=r.contest WHERE r.phone=? AND r.finished IS NULL AND c.closes>? AND r.started+c.duration>?',p,now(),now()) or
            any(a['started']+exams.get(a['topic'],600)>now() for a in rows('SELECT topic,started FROM sessions_test WHERE phone=?',p))):
            return jsonify(error='Test yoki Battle tugagach yordam olasiz.'),409
        n=row('SELECT count(*) total,coalesce(sum(phone=?),0) mine,max(CASE WHEN phone=? THEN created END) last FROM ai_meter WHERE day=?',p,p,today())
        if n['mine']>=cfg['daily'] or n['total']>=cfg['global_limit'] or (n['last'] or 0)>now()-5:
            return jsonify(error='So‘rov limiti. Keyinroq urinib ko‘ring.'),429
        mid=run('INSERT INTO ai_meter(phone,day,created) VALUES(?,?,?)',p,today(),now()).lastrowid
        try:
            prompt='Sen SAIKO EDU ustozisan. O‘zbekcha, qisqa, darajaga mos tushuntir. Kodni tahlil qil, xatoni ko‘rsat, o‘xshash kichik misol va keyingi qadam ber. Vazifa yoki imtihonning tayyor javobini berma. Shaxsiy ma’lumot so‘rama.'
            question=str(d.get('level',''))[:40]+'\n'+q
            cf=cfg['provider']=='Cloudflare Workers AI'
            if cf:
                url='https://api.cloudflare.com/client/v4/accounts/'+env('CLOUDFLARE_ACCOUNT_ID')+'/ai/v1/chat/completions'
                secret=env('CLOUDFLARE_API_TOKEN')
                payload={'model':env('CLOUDFLARE_AI_MODEL') or '@cf/google/gemma-4-26b-a4b-it',
                    'max_tokens':600,'messages':[{'role':'system','content':prompt},{'role':'user','content':question}]}
            else:
                url='https://api.openai.com/v1/responses'
                secret=env('OPENAI_API_KEY')
                payload={'model':env('SAIKO_AI_MODEL') or 'gpt-4.1-mini','max_output_tokens':600,
                         'store':False,'instructions':prompt,'input':question}
            r=requests.post(url,headers={'Authorization':'Bearer '+secret},json=payload,timeout=24,allow_redirects=False)
            if r.status_code==429:return jsonify(error='AI xizmatining limiti tugadi. Keyinroq urinib ko‘ring.'),429
            if r.status_code in (401,403):return jsonify(error='AI ulanishi rad etildi. Admin token va ruxsatlarni tekshirsin.'),503
            r.raise_for_status()
            response=r.json()
            text=response['choices'][0]['message']['content'] if cf else '\n'.join(o['text'] for item in response['output'] for o in item.get('content',[]) if o.get('type')=='output_text')
            if not isinstance(text,str) or not text.strip():raise ValueError()
        except Exception:return jsonify(error='AI javob bermadi. Admin kalit, model va balansni tekshirsin.'),503
        run('UPDATE ai_meter SET tokens=? WHERE id=?',(response.get('usage') or {}).get('total_tokens',0),mid)
        return jsonify(answer=text)

    @app.post('/api/github')
    def github():
        p=learner()
        d=body()
        if d.get('op')=='unlink':
            run('DELETE FROM github_link WHERE phone=?',p)
            return jsonify(ok=True)
        if d.get('op')=='connect':
            if not config()['github']:abort(503)
            state,verifier=secrets.token_urlsafe(32),secrets.token_urlsafe(48)
            session['gh']=[state,verifier,now()+600,p]
            return jsonify(url='https://github.com/login/oauth/authorize?'+urlencode(dict(client_id=env('GITHUB_CLIENT_ID'),state=state,
                  redirect_uri=CALLBACK,code_challenge=b64(hashlib.sha256(verifier.encode()).digest()),code_challenge_method='S256')))
        login=d.get('login')
        repo=d.get('repo')
        if not isinstance(login,str) or not re.fullmatch('[a-zA-Z0-9-]{1,39}',login):abort(400)
        if repo and (not isinstance(repo,str) or not re.fullmatch('[A-Za-z0-9_.-]{1,100}',repo) or repo in ('.','..')):abort(400)
        path=f'repos/{login}/{repo}/readme' if repo else f'users/{login}/repos?sort=updated&per_page=50'
        try:
            r=requests.get('https://api.github.com/'+path,timeout=7,allow_redirects=False)
            if r.status_code==404:return jsonify(error='GitHub profil yoki README topilmadi.'),404
            r.raise_for_status()
            if repo:return jsonify(text=base64.b64decode(r.json()['content']).decode('utf8','replace')[:14000])
            return jsonify(items=[dict(name=i['name'],url=i['html_url'],description=i['description'],language=i['language'],demo=i['homepage'] if (i['homepage'] or '').startswith('https://') else '') for i in r.json() if not i['private']])
        except Exception:return jsonify(error='GitHub vaqtincha javob bermadi yoki limit tugadi.'),503
    @app.get('/api/github/return')
    def callback():
        p=learner()
        state,verifier,exp,phone=session.pop('gh',('', '',0,''))
        if not state or phone!=p or exp<now() or state!=request.args.get('state') or not request.args.get('code'):abort(400)
        try:
            r=requests.post('https://github.com/login/oauth/access_token',headers={'Accept':'application/json'},timeout=8,
               data=dict(client_id=env('GITHUB_CLIENT_ID'),client_secret=env('GITHUB_CLIENT_SECRET'),code=request.args['code'],redirect_uri=CALLBACK,code_verifier=verifier))
            token=r.json()['access_token']
            u=requests.get('https://api.github.com/user',headers={'Authorization':'Bearer '+token},timeout=8).json()
            run('INSERT INTO github_link VALUES(?,?,?) ON CONFLICT(phone) DO UPDATE SET login=excluded.login,account=excluded.account',p,u['login'],int(u['id']))
        except Exception:return redirect(ORIGIN+'/student?github=error')
        return redirect(ORIGIN+'/student?github=linked')
