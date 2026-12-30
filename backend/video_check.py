"""Read-only availability check for lesson videos. Metadata alone does not prove playback."""
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
import re
import time

import requests
from flask import abort, jsonify


@lru_cache(maxsize=3000)
def lookup(code, hour):
    res = requests.get('https://www.youtube.com/oembed', params={
        'url': 'https://www.youtube.com/watch?v=' + code, 'format': 'json'
    }, timeout=5, allow_redirects=False)
    if res.status_code in (401,403,404,410):
        return dict(code=code,status=res.status_code)
    res.raise_for_status()
    data=res.json()
    return dict(code=code,status=200,title=data['title'],author=data['author_name'])


def check(code):
    try:
        return lookup(code,int(time.time()//3600))
    except (requests.RequestException,KeyError,ValueError):
        return dict(code=code,status=0)


def register(app, require_admin, body):
    @app.post('/api/admin/video-check')
    def video_check():
        require_admin()
        codes=body().get('codes')
        if (not isinstance(codes,list) or not 1<=len(codes)<=12 or
            any(not isinstance(c,str) or not re.fullmatch('[a-zA-Z0-9_-]{11}',c) for c in codes)):
            abort(400)
        with ThreadPoolExecutor(max_workers=4) as pool:
            return jsonify(items=list(pool.map(check,dict.fromkeys(codes))))
