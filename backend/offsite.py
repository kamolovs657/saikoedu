"""Encrypted snapshot export. No network until explicitly enabled."""
import gzip, hashlib, os, re, secrets, shutil, sqlite3, tempfile
from pathlib import Path
from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes

MAGIC=b'SAIKO1'
def key():
    value=bytes.fromhex(os.environ['BACKUP_KEY_HEX'])
    if len(value)!=32:raise ValueError('Invalid backup key length')
    return value

class Writer:
    def __init__(self,stream,enc):
        self.stream,self.enc=stream,enc
    def write(self,data):
        self.stream.write(self.enc.update(data))
        return len(data)
    def flush(self):self.stream.flush()

def encrypt(source,stream):
    nonce=secrets.token_bytes(12)
    enc=Cipher(algorithms.AES(key()),modes.GCM(nonce)).encryptor()
    stream.write(MAGIC+nonce)
    with gzip.GzipFile(fileobj=Writer(stream,enc),mode='wb',compresslevel=5) as gz, source.open('rb') as f:
        shutil.copyfileobj(f,gz,524288)
    stream.write(enc.finalize()+enc.tag)
    stream.seek(0)

def restore(archive,destination):
    # Never replace an existing database. Authenticate before decompressing.
    with archive.open('rb') as f, tempfile.TemporaryFile() as raw, tempfile.TemporaryDirectory() as folder:
        if f.read(6)!=MAGIC:raise ValueError('Invalid archive')
        nonce=f.read(12)
        end=f.seek(-16,2)
        dec=Cipher(algorithms.AES(key()),modes.GCM(nonce,f.read(16))).decryptor()
        f.seek(18)
        while f.tell()<end:
            raw.write(dec.update(f.read(min(524288,end-f.tell()))))
        raw.write(dec.finalize())
        raw.seek(0)
        target=Path(folder)/'verify.db'
        with gzip.GzipFile(fileobj=raw) as gz,target.open('wb') as out:shutil.copyfileobj(gz,out)
        con=sqlite3.connect(target)
        try:
            if con.execute('PRAGMA integrity_check').fetchone()[0]!='ok' or con.execute('PRAGMA foreign_key_check').fetchone():
                raise ValueError('Invalid SQLite snapshot')
            con.execute('SELECT 1 FROM users LIMIT 1')
        finally:con.close()
        with target.open('rb') as src, destination.open('xb') as dest:shutil.copyfileobj(src,dest)

def upload(path,day):
    if os.getenv('BACKUP_ENABLED')!='1':return 'disabled'
    import boto3
    from botocore.config import Config
    provider=os.environ['BACKUP_PROVIDER']
    bucket=os.environ['BACKUP_BUCKET']
    if not re.fullmatch('[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]',bucket):raise ValueError('Invalid bucket')
    if provider=='r2':
        account=os.environ['R2_ACCOUNT_ID']
        if not re.fullmatch('[a-f0-9]{32}',account):raise ValueError('Invalid account')
        endpoint=f'https://{account}.r2.cloudflarestorage.com'
        region='auto'
    elif provider=='s3':
        region=os.environ['BACKUP_REGION']
        if not re.fullmatch('[a-z]{2}-[a-z-]+-[0-9]+',region):raise ValueError('Invalid region')
        endpoint=f'https://s3.{region}.amazonaws.com'
    else:raise ValueError('Invalid provider')
    with tempfile.TemporaryFile() as stream:
        encrypt(path,stream)
        obj='saiko/'+day+'-'+secrets.token_hex(8)+'.db.gz.enc'
        size=stream.seek(0,2)
        stream.seek(0)
        digest=hashlib.file_digest(stream,'sha256').hexdigest()
        stream.seek(0)
        client=boto3.client('s3',endpoint_url=endpoint,region_name=region,
            aws_access_key_id=os.environ['BACKUP_ACCESS_KEY_ID'],
            aws_secret_access_key=os.environ['BACKUP_SECRET_ACCESS_KEY'],
            config=Config(signature_version='s3v4',connect_timeout=5,read_timeout=30,
                          request_checksum_calculation='when_required',retries={'max_attempts':1}))
        client.put_object(Bucket=bucket,Key=obj,Body=stream,ContentLength=size,Metadata={'sha256':digest})
        info=client.head_object(Bucket=bucket,Key=obj)
        if info['ContentLength']!=size or info['Metadata'].get('sha256')!=digest:raise IOError('Upload mismatch')
    return 'uploaded'

if __name__=='__main__':
    import sys
    restore(Path(sys.argv[1]),Path(sys.argv[2]))
