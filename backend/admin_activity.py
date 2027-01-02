"""Calendar activity for the admin dashboard, always in Tashkent time."""
from datetime import datetime,timedelta
from flask import request,abort,jsonify

METRICS=('people','logins','active','authors','works','approved','pending','rejected','tests','joined')
COUNTS="""
count(distinct case when kind='login' then phone end) people,
count(case when kind='login' then 1 end) logins,
count(distinct case when kind='active' then phone end) active,
count(distinct case when kind='work' then phone end) authors,
count(case when kind='work' then 1 end) works,
count(case when status='approved' then 1 end) approved,
count(case when status='pending' then 1 end) pending,
count(case when status='rejected' then 1 end) rejected,
count(case when kind='test' then 1 end) tests,
count(case when kind='joined' then 1 end) joined
"""
# Aggregate inside SQLite. No names or identifiers leave the database.
SQL=f"""
WITH students AS (
 SELECT phone,created FROM users WHERE role='user' AND phone NOT LIKE 'qa-reel-%'
), facts(phone,kind,status,stamp) AS (
 SELECT e.phone,e.kind,NULL,e.created FROM events e JOIN students USING(phone)
 WHERE e.kind IN ('login','test') AND e.created>=? AND e.created<?
 UNION ALL
 SELECT s.phone,'work',s.status,s.created FROM submissions s JOIN students USING(phone)
 WHERE s.created>=? AND s.created<? AND s.topic IN (SELECT value FROM json_each(?))
 UNION ALL
 SELECT phone,'joined',NULL,created FROM students WHERE created>=? AND created<?
 UNION ALL
 SELECT phone,'active',NULL,CAST(strftime('%s',day) AS INTEGER)-18000
 FROM days JOIN students USING(phone) WHERE day>=? AND day<?
), buckets AS (
 SELECT *,strftime(?,stamp+18000,'unixepoch') slot FROM facts
)
SELECT '*' slot,{COUNTS} FROM buckets
UNION ALL SELECT slot,{COUNTS} FROM buckets GROUP BY slot
"""

def bounds(d,period):
    if period=='day':
        return d,d+timedelta(days=1),'%H'
    if period=='week':
        start=d-timedelta(days=d.weekday())
        return start,start+timedelta(days=7),'%Y-%m-%d'
    if period=='month':
        start=d.replace(day=1)
        return start,(start+timedelta(days=32)).replace(day=1),'%Y-%m-%d'
    if period=='year':
        return d.replace(day=1,month=1),d.replace(year=d.year+1,day=1,month=1),'%Y-%m'
    abort(400)

def report(period,anchor,current,rows,topics):
    today=current.replace(hour=0,minute=0,second=0,microsecond=0)
    try:
        day=datetime.strptime(anchor,'%Y-%m-%d').replace(tzinfo=today.tzinfo) if anchor else today
    except ValueError:
        abort(400)
    if day>today or day.year<2000:abort(400)
    start,end,fmt=bounds(day,period)
    def iso(t):return t.date().isoformat()
    lo,hi=int(start.timestamp()),min(int(end.timestamp()),int(current.timestamp())+1)
    data=rows(SQL,lo,hi,lo,hi,topics,lo,hi,iso(start),iso(min(end,today+timedelta(days=1))),fmt)
    counts={r['slot']:{k:r[k] for k in METRICS} for r in data}
    points=[]
    t=start
    while t<end and t<=current:
        key=t.strftime(fmt)
        point=counts.get(key,dict.fromkeys(METRICS,0))
        # days has no hour. Never attribute daily active users to midnight.
        if period=='day':point.pop('active',None)
        points.append(dict(slot=key,**point))
        if period=='day':t+=timedelta(hours=1)
        elif period=='year':t=(t+timedelta(days=32)).replace(day=1)
        else:t+=timedelta(days=1)
    return dict(period=period,start=iso(start),last=iso(min(today,end-timedelta(days=1))),
                previous=iso(start-timedelta(days=1)) if iso(start)>'2000-01-01' else None,
                following=iso(end) if end<=today else None,today=iso(today),
                total=counts['*'],points=points)

def register(app,require_admin,rows,now,tz,topics):
    @app.get('/api/admin/activity')
    def admin_activity():
        require_admin()
        return jsonify(report(request.args.get('period','week'),request.args.get('date'),
                              datetime.fromtimestamp(now(),tz),rows,topics))
