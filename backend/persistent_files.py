"""Durable private uploads in Turso. Local mode keeps existing filesystem workflow.

Files are split into bounded blocks. A file is visible only after every block has committed.
Large lessons use lesson_media for uploads and stream_media for bounded reads.
"""
from contextlib import closing
from io import BytesIO
import hashlib
import re

CHUNK=128*1024
CLOUD_MAX=20*1024*1024
SCHEMA="""
CREATE TABLE IF NOT EXISTS stored_files(
  name TEXT PRIMARY KEY, size INTEGER NOT NULL DEFAULT 0, sha256 TEXT NOT NULL DEFAULT '',
  complete INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS stored_file_chunks(
  name TEXT NOT NULL REFERENCES stored_files(name) ON DELETE CASCADE,
  part INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(name,part));
"""

def valid_name(name):
    return isinstance(name,str) and bool(re.fullmatch(r"[0-9a-f]{32}\.[a-z0-9]{1,10}", name))

class FileStore:
    def __init__(self, connect, uploads, remote):
        self.connect=connect
        self.uploads=uploads
        self.remote=remote

    def put(self, name, source):
        if not valid_name(name):raise ValueError("Invalid file name.")
        if not self.remote:
            with (self.uploads/name).open("wb") as dst:
                while chunk:=source.read(CHUNK):dst.write(chunk)
            return
        import time
        # Read only one bounded file in memory, then commit small groups.
        data=source.read(CLOUD_MAX+1)
        if len(data)>CLOUD_MAX:
            from werkzeug.exceptions import RequestEntityTooLarge
            raise RequestEntityTooLarge(description="Turso rejimida fayl 20 MB gacha. Katta videolar uchun YouTube havolasini kiriting.")
        digest=hashlib.sha256(data).hexdigest()
        with closing(self.connect()) as con:
            try:
                con.execute("INSERT INTO stored_files(name,created) VALUES(?,?)",(name,int(time.time())))
                con.commit()
                # 4 x 128 KiB per commit, no oversized SQL request or long write lock.
                for offset in range(0,len(data),4*CHUNK):
                    parts=[(name,pos//CHUNK,data[pos:pos+CHUNK]) for pos in range(offset,min(offset+4*CHUNK,len(data)),CHUNK)]
                    params=tuple(v for part in parts for v in part)
                    con.execute("INSERT INTO stored_file_chunks(name,part,data) VALUES "+",".join("(?,?,?)" for _ in parts),params)
                    con.commit()
                con.execute("UPDATE stored_files SET size=?,sha256=?,complete=1 WHERE name=?",(len(data),digest,name))
                con.commit()
            except Exception:
                try:
                    con.rollback()
                    con.execute("DELETE FROM stored_files WHERE name=? AND complete=0",(name,))
                    con.commit()
                except Exception:pass
                raise

    def remove(self,name):
        if not valid_name(name):return
        if self.remote:
            with closing(self.connect()) as con:
                with con:
                    con.execute("DELETE FROM stored_files WHERE name=?",(name,))
        else:
            (self.uploads/name).unlink(missing_ok=True)

    def get(self,name):
        if not valid_name(name):raise FileNotFoundError(name)
        if not self.remote:
            return (self.uploads/name).read_bytes()
        with closing(self.connect()) as con:
            m=con.execute("SELECT size,sha256 FROM stored_files WHERE name=? AND complete=1",(name,)).fetchone()
            if not m:raise FileNotFoundError(name)
            if m["size"]>CLOUD_MAX:raise ValueError("Stored file exceeds cloud limit.")
            output=BytesIO()
            # Do not hold an interactive transaction during a large media transfer.
            expected=(m["size"]+CHUNK-1)//CHUNK
            part=0
            while part<expected:
                results=con.execute("SELECT part,data FROM stored_file_chunks WHERE name=? AND part>=? ORDER BY part LIMIT 4",(name,part)).fetchall()
                if not results:raise IOError("Stored file part missing.")
                for r in results:
                    if r["part"]!=part:raise IOError("Stored file part missing.")
                    output.write(r["data"])
                    part+=1
            data=output.getvalue()
            if len(data)!=m["size"] or hashlib.sha256(data).hexdigest()!=m["sha256"]:
                raise IOError("Stored file integrity check failed.")
            return data

    def send(self,name,**kwargs):
        from flask import abort,send_file,send_from_directory
        if not valid_name(name):abort(404)
        if not self.remote:
            return send_from_directory(self.uploads,name,**kwargs)
        try:data=self.get(name)
        except FileNotFoundError:abort(404)
        kwargs.pop("conditional",None)
        kwargs.setdefault("download_name",name)
        return send_file(BytesIO(data),conditional=True,**kwargs)

    def size(self):
        if not self.remote:return sum(f.stat().st_size for f in self.uploads.iterdir() if f.is_file())
        with closing(self.connect()) as con:
            return con.execute("SELECT COALESCE(SUM(size),0) FROM stored_files WHERE complete=1").fetchone()[0]

    def stream_media(self, name):
        """Serve only authenticated lesson media. Range reads also work for old uploads."""
        import mimetypes
        from flask import Response, abort, request
        from werkzeug.http import parse_range_header
        with closing(self.connect()) as con:
            meta=con.execute("SELECT size,sha256 FROM stored_files WHERE name=? AND complete=1",(name,)).fetchone()
        if not meta: abort(404)
        size=meta["size"]
        start,stop=0,size
        partial="Range" in request.headers
        if partial:
            header=parse_range_header(request.headers["Range"])
            bounds=header.range_for_length(size) if header else None
            if not bounds:
                return Response(status=416,headers={"Content-Range":f"bytes */{size}"})
            start,stop=bounds
            stop=min(stop,start+2*1024*1024)
        def read_bytes():
            i=start//CHUNK
            with closing(self.connect()) as con:
                while i*CHUNK<stop:
                    group=con.execute("SELECT part,data FROM stored_file_chunks WHERE name=? AND part BETWEEN ? AND ? ORDER BY part",
                                      (name,i,min(i+3,(stop-1)//CHUNK))).fetchall()
                    if not group: raise IOError("Missing media block")
                    for part,block in group:
                        offset=i*CHUNK
                        if part!=i or len(block)!=min(CHUNK,size-offset): raise IOError("Invalid media block")
                        yield block[max(0,start-offset):stop-offset]
                        i+=1
        headers={"Content-Length":str(stop-start),"Accept-Ranges":"bytes","Cache-Control":"private, no-store"}
        if partial: headers["Content-Range"]=f"bytes {start}-{stop-1}/{size}"
        return Response(read_bytes(), status=206 if partial else 200,headers=headers,
                        mimetype=mimetypes.guess_type(name)[0] or "application/octet-stream")
