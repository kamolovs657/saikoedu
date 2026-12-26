"""SQLite online snapshot + upload files; no overwriting on restore.

CLI: python backup_data.py backup --data-dir /data --output /tmp/saiko-backup.zip
     python backup_data.py restore --archive /tmp/saiko-backup.zip --data-dir /new-data
For complete consistent uploaded files pause media-changing operations during backup.
"""
from pathlib import Path
from contextlib import closing
import argparse, os, sqlite3, tempfile, zipfile, shutil
def backup_database(source:Path,dest:Path):
    source,dest=Path(source).resolve(),Path(dest).resolve()
    if not source.is_file():raise FileNotFoundError(source)
    dest.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(dir=dest.parent,suffix='.db'); os.close(fd);tmp=Path(tmp)
    try:
        with closing(sqlite3.connect(source.as_uri()+'?mode=ro',uri=True)) as src, closing(sqlite3.connect(tmp)) as dst:
            src.backup(dst)
            if dst.execute('PRAGMA integrity_check').fetchone()[0]!='ok':
                raise RuntimeError('SQLite integrity check failed')
        os.chmod(tmp,0o600)
        os.replace(tmp,dest)
    finally:tmp.unlink(missing_ok=True)
def create_backup(data_dir:Path,output:Path,include_secret=True):
    data_dir,output=Path(data_dir).resolve(),Path(output).resolve()
    output.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        snapshot=Path(tmp)/'saiko.db'; backup_database(data_dir/'saiko.db',snapshot)
        # ZIP not stored in web-accessible directory.
        with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
            z.write(snapshot,'saiko.db')
            if include_secret and (data_dir/'secret.key').is_file():z.write(data_dir/'secret.key','secret.key')
            uploads=data_dir/'uploads'
            if uploads.is_dir():
                for path in uploads.rglob('*'):
                    if path.is_file() and not path.is_symlink():
                        z.write(path,path.relative_to(data_dir).as_posix())
            z.writestr('BACKUP-INFO.txt','SAIKO EDU private backup. Contains student data. Do not publish.\n')
        os.chmod(output,0o600)
def restore(archive:Path,dest:Path):
    dest=Path(dest).resolve()
    if dest.exists() and (not dest.is_dir() or any(dest.iterdir())):raise FileExistsError('Destination must be absent or empty; existing live data is never overwritten.')
    dest.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as temp:
        stage=Path(temp)/'restore';stage.mkdir()
        with zipfile.ZipFile(archive) as z:
            for obj in z.infolist():
                n=obj.filename
                if n=='BACKUP-INFO.txt':continue
                parts=n.split('/')
                if n not in ('saiko.db','secret.key') and (not n.startswith('uploads/') or any(p in ('','.','..') for p in parts)):raise ValueError('Invalid archive path')
                if '\\' in n or ':' in n or (obj.external_attr>>16)&0o170000==0o120000:raise ValueError('Invalid archive entry')
                target=stage.joinpath(*parts)
                if obj.is_dir():continue
                target.parent.mkdir(parents=True,exist_ok=True)
                with z.open(obj) as src,target.open('xb') as dst:shutil.copyfileobj(src,dst)
        if not (stage/'saiko.db').is_file():raise ValueError('Missing database')
        with closing(sqlite3.connect(stage/'saiko.db')) as db:
            if db.execute('PRAGMA integrity_check').fetchone()[0]!='ok':raise ValueError('Corrupt backup')
        if dest.exists():dest.rmdir()
        os.replace(stage,dest)
        print('Restored into separate directory:',dest)
if __name__=='__main__':
    p=argparse.ArgumentParser(); subs=p.add_subparsers(dest='command',required=True)
    a=subs.add_parser('backup');a.add_argument('--data-dir',type=Path,required=True);a.add_argument('--output',type=Path,required=True)
    a=subs.add_parser('restore');a.add_argument('--archive',type=Path,required=True);a.add_argument('--data-dir',type=Path,required=True)
    a=p.parse_args()
    if a.command=='backup':
        if a.output.exists():raise FileExistsError('Choose a new output filename.')
        create_backup(a.data_dir,a.output)
        print('Backup ready:',a.output.resolve())
    else:restore(a.archive,a.data_dir)
