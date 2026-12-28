"""Weekly passes, gifts and Click Shop callbacks. All timestamps are seconds."""
import hashlib
import hmac
import os
import re
import secrets
from urllib.parse import urlencode
from flask import abort, jsonify, request
from medal_lab import CATALOG, PHOENIX

WEEK = 7 * 86400
PRICE = 10000
SCHEMA = """
CREATE TABLE IF NOT EXISTS passes(
 phone TEXT PRIMARY KEY REFERENCES users(phone) ON UPDATE CASCADE ON DELETE CASCADE,
 expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS pass_orders(
 id INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT UNIQUE NOT NULL,
 phone TEXT REFERENCES users(phone) ON UPDATE CASCADE ON DELETE SET NULL,
 source TEXT NOT NULL, created INTEGER NOT NULL, click_id TEXT UNIQUE,
 state TEXT NOT NULL DEFAULT 'new', paid INTEGER);
CREATE INDEX IF NOT EXISTS pass_user ON pass_orders(phone,created);
"""

def expiry(row, phone):
    return (row('SELECT expires FROM passes WHERE phone=?', phone) or {}).get('expires',0)

def click_config():
    return [os.getenv('CLICK_'+k,'').strip() for k in ('SERVICE_ID','MERCHANT_ID','SECRET_KEY')]

def register(app, learner, admin, owner, row, rows, run, db, now, body):
    def grant(con, p, t):
        con.execute("""INSERT INTO passes(phone,expires) VALUES(?,?)
        ON CONFLICT(phone) DO UPDATE SET expires=max(expires,?)+?""",(p,t+WEEK,t,WEEK))

    @app.get('/api/premium')
    def pass_status():
        p=learner()
        return jsonify(expires=expiry(row,p),ready=all(click_config()),price=PRICE)

    @app.post('/api/premium/order')
    def order():
        p=learner()
        sid,mid,key=click_config()
        if not all((sid,mid,key)):
            return jsonify(error="Click hali ulanmagan."),503
        ref=secrets.token_hex(16)
        if not run("""INSERT INTO pass_orders(ref,phone,source,created)
            SELECT ?,?,'click',? WHERE (SELECT count(*) FROM pass_orders
            WHERE phone=? AND created>?)<5""",ref,p,now(),p,now()-60).rowcount:abort(429)
        return jsonify(url='https://my.click.uz/services/pay/?'+urlencode(dict(
            service_id=sid,merchant_id=mid,amount=PRICE,transaction_param=ref,
            return_url='https://saikoedu.vercel.app/student')))

    @app.post('/api/click')
    def click_callback():
        sid,_,key=click_config()
        if not all(click_config()):abort(503)
        if (request.content_length or 0)>8192:abort(413)
        f=request.form
        tid,ref,amount,action,stamp,pre=[f.get(k,'') for k in
            ('click_trans_id','merchant_trans_id','amount','action','sign_time','merchant_prepare_id')]
        def reply(error,note,ident=None):
            data=dict(click_trans_id=tid,merchant_trans_id=ref,error=error,error_note=note)
            if ident is not None:data['merchant_prepare_id' if action=='0' else 'merchant_confirm_id']=ident
            return jsonify(data)
        if action not in ('0','1'):return reply(-3,'Action not found')
        if not re.fullmatch('[0-9]{1,24}',tid) or not stamp or f.get('service_id')!=sid or not re.fullmatch('[0-9a-f]{32}',ref):
            return reply(-8,'Invalid request')
        raw=tid+sid+key+ref+(pre if action=='1' else '')+amount+action+stamp
        signature=hashlib.md5(raw.encode()).hexdigest()
        if not hmac.compare_digest(signature.encode(),f.get('sign_string','').encode()):
            return reply(-1,'Signature error')
        if not re.fullmatch(r'10000(?:\.0{1,2})?',amount):return reply(-2,'Incorrect amount')
        error=f.get('error',type=int)
        if error is None or error>0:return reply(-8,'Invalid status')
        con=db()
        con.execute('BEGIN IMMEDIATE')
        committed=False
        try:
            item=row("SELECT * FROM pass_orders WHERE ref=? AND source='click'",ref)
            if not item or not item['phone']:return reply(-5,'Order not found')
            ident=item['id']
            if item['state']=='paid':return reply(-4,'Already paid',ident)
            if item['state']=='cancelled':return reply(-9,'Cancelled')
            if action=='0':
                if error or item['click_id'] not in (None,tid):return reply(-8,'Invalid transaction')
                if not item['click_id']:
                    if row('SELECT 1 FROM pass_orders WHERE click_id=?',tid):return reply(-8,'Duplicate')
                    con.execute("UPDATE pass_orders SET state='prepared',click_id=? WHERE id=?",(tid,ident))
            else:
                if item['state']!='prepared' or item['click_id']!=tid or str(ident)!=pre:
                    return reply(-6,'Transaction not found')
                if error<0:
                    con.execute("UPDATE pass_orders SET state='cancelled' WHERE id=?",(ident,))
                else:
                    t=now()
                    grant(con,item['phone'],t)
                    con.execute("UPDATE pass_orders SET state='paid',paid=? WHERE id=?",(t,ident))
            con.commit()
            committed=True
            return reply(-9,'Cancelled',ident) if error else reply(0,'Success',ident)
        finally:
            if not committed:con.rollback()

    @app.route('/api/admin/gifts',methods=['GET','POST'])
    def gifts():
        if admin()['phone']!=owner:abort(403)
        if request.method=='GET':
            return jsonify(medals=[dict(id=i,name=m['name'],track=m['track']) for i,m in CATALOG.items() if i!=PHOENIX],
                history=rows("""SELECT u.name,o.source,o.paid FROM pass_orders o JOIN users u ON u.phone=o.phone
                WHERE state='paid' ORDER BY paid DESC LIMIT 12"""))
        d=body()
        p=d.get('phone')
        if not isinstance(p,str) or not row("SELECT 1 FROM users WHERE role='user' AND blocked=0 AND phone=?",p):abort(404)
        t=now()
        if d.get('kind')=='premium':
            ref=d.get('requestId')
            if not isinstance(ref,str) or not re.fullmatch('[a-f0-9-]{36}',ref):abort(400)
            con=db()
            con.execute('BEGIN IMMEDIATE')
            try:
                result=con.execute("""INSERT OR IGNORE INTO pass_orders(ref,phone,source,created,state,paid)
                    VALUES(?,?,'gift',?,'paid',?)""",('gift-'+ref,p,t,t))
                if result.rowcount:grant(con,p,t)
                con.commit()
            except Exception:
                con.rollback()
                raise
            return jsonify(expires=expiry(row,p))
        i=d.get('medal')
        if d.get('kind')!='medal' or type(i)!=int or i not in CATALOG or i==PHOENIX:abort(400)
        if not run("""INSERT OR IGNORE INTO medal_entries(phone,medal,code,created,status,feedback,reviewer,reviewed)
            VALUES(?,?,'',?,'approved','Sovg‘a',?,?)""",p,i,t,owner,t).rowcount:
            return jsonify(error='Medal olingan yoki kod tekshiruvda.'),409
        return jsonify(ok=True)
