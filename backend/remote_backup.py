"""Owner-only export of a small remote database to a consistent private SQLite ZIP.
For large databases, use Turso Dashboard -> Export Database -> Download SQLite File.
"""
from contextlib import closing
from pathlib import Path
import sqlite3
import tempfile
import zipfile
import os
import hashlib

def ident(name):
    return '"' + name.replace('"','""') + '"'

def snapshot(connect, target, daily=False):
    with closing(connect()) as source, closing(sqlite3.connect(target)) as dest:
        source.execute("BEGIN")
        try:
            size=0 if daily else source.execute("SELECT COALESCE(SUM(size),0) FROM stored_files").fetchone()[0]
            if size>50*1024*1024:
                raise ValueError("Large database: export a SQLite file from Turso Dashboard instead.")
            dest.execute("PRAGMA foreign_keys=OFF")
            objects=source.execute("SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND type IN ('table','index') ORDER BY type DESC,name").fetchall()
            for r in objects:
                if r["type"]=="table":dest.execute(r["sql"])
            for r in objects:
                if r["type"]!="table":continue
                if r["name"] in ("daily_runs","daily_blocks"):continue
                table=ident(r["name"])
                step=4 if r["name"] in ("stored_file_chunks","reel_blocks") else 100
                cursor_id=-(2**63)
                while True:
                    records=source.execute("SELECT rowid AS __backup_rowid,* FROM "+table+" WHERE rowid>? ORDER BY rowid LIMIT ?",(cursor_id,step)).fetchall()
                    if not records:break
                    cols=list(records[0].keys())[1:]
                    sql="INSERT INTO "+table+"("+",".join(ident(c) for c in cols)+") VALUES("+",".join("?" for _ in cols)+")"
                    dest.executemany(sql,[tuple(row)[1:] for row in records])
                    cursor_id=records[-1][0]
            for r in objects:
                if r["type"]=="index":dest.execute(r["sql"])
            has_seq=source.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='sqlite_sequence'").fetchone()
            if has_seq:
                dest.execute("DELETE FROM sqlite_sequence")
                dest.executemany("INSERT INTO sqlite_sequence(name,seq) VALUES(?,?)",
                    [tuple(r) for r in source.execute("SELECT name,seq FROM sqlite_sequence")])
            dest.commit()
            if dest.execute("PRAGMA integrity_check").fetchone()[0]!="ok" or dest.execute("PRAGMA foreign_key_check").fetchone():
                raise IOError("Backup integrity validation failed.")
            source.commit()
        except BaseException:
            try:source.rollback()
            except Exception:pass
            raise

def create_remote_backup(connect,output):
    output=Path(output)
    with tempfile.TemporaryDirectory() as temp:
        db=Path(temp)/"saiko.db"
        snapshot(connect,db)
        with zipfile.ZipFile(output,"w",compression=zipfile.ZIP_DEFLATED,compresslevel=4) as archive, closing(sqlite3.connect(db)) as conn:
            archive.write(db,"saiko.db")
            # Include ordinary files for compatibility with existing local restore workflow.
            for name,size,checksum in conn.execute("SELECT name,size,sha256 FROM stored_files WHERE complete=1"):
                from persistent_files import valid_name
                if not valid_name(name):raise IOError("Invalid file record.")
                total=0; digest=hashlib.sha256()
                with archive.open("uploads/"+name,"w") as out:
                    for data, in conn.execute("SELECT data FROM stored_file_chunks WHERE name=? ORDER BY part",(name,)):
                        out.write(data);digest.update(data);total+=len(data)
                if total!=size or digest.hexdigest()!=checksum:raise IOError("Backup file integrity validation failed.")
            archive.writestr("BACKUP-INFO.txt","SAIKO EDU private backup. Turso snapshot; includes student data and uploaded files. Do not publish.\n")
        os.chmod(output,0o600)
