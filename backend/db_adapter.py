"""SAIKO database selection. Render uses a remote libSQL database, never a local replica."""
import os
import sqlite3
from urllib.parse import urlsplit

class RemoteDatabaseError(RuntimeError):
    pass

def config():
    mode = os.getenv("SAIKO_DB_MODE", "").strip().lower()
    url = os.getenv("TURSO_DATABASE_URL", "").strip()
    token = os.getenv("TURSO_AUTH_TOKEN", "").strip()
    if mode not in ("", "local", "turso"):
        raise RuntimeError("SAIKO_DB_MODE must be local or turso.")
    # Render cannot silently open an empty instance-local database.
    if mode == "local" and (url or token or os.getenv("RENDER") == "true"):
        raise RuntimeError("Local database mode cannot be used with Turso credentials or on Render.")
    remote = mode == "turso" or bool(url or token) or os.getenv("RENDER") == "true"
    if remote:
        if not url or not token:
            raise RuntimeError("Turso mode requires TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.")
        parsed=urlsplit(url)
        if parsed.scheme not in ("libsql", "https") or not parsed.hostname or not parsed.hostname.endswith(".turso.io") or parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path not in ("","/"):
            raise RuntimeError("TURSO_DATABASE_URL must be a secure Turso database URL without credentials.")
    return remote, url, token

class Row:
    """Subset of sqlite3.Row used by the existing Flask app."""
    def __init__(self, columns, values):
        self._columns = tuple(columns)
        self._values = tuple(values)
        self._by_name = dict(zip(columns, values))
    def keys(self):
        return list(self._columns)
    def __getitem__(self, key):
        return self._by_name[key] if isinstance(key, str) else self._values[key]
    def __iter__(self):
        return iter(self._values)
    def __len__(self):
        return len(self._values)

class Cursor:
    """Materialize result once, so no stream/cursor is left open."""
    def __init__(self, cursor):
        self.description = cursor.description or ()
        self.rowcount = cursor.rowcount
        self.lastrowid = cursor.lastrowid
        self._rows = [Row([d[0] for d in self.description], r)
                      for r in (cursor.fetchall() or [])] if self.description else []
        self._at = 0
    def fetchone(self):
        return next(iter(self), None)
    def fetchall(self):
        return list(self)
    def __iter__(self):
        while self._at < len(self._rows):
            row = self._rows[self._at]
            self._at += 1
            yield row

class LibsqlConnection:
    def __init__(self, native):
        self._native=native
        self._closed=False
    def execute(self, sql, args=()):
        try:
            cursor=self._native.execute(sql, tuple(args))
            try:
                return Cursor(cursor)
            finally:
                cursor.close()
        except Exception:
            raise RemoteDatabaseError("Turso query failed. Check database connectivity, quota and access permissions.") from None
    def executescript(self, script):
        # All schema SQL is constant (no semicolons inside literals).
        for statement in script.split(";"):
            if statement.strip():
                self.execute(statement)
    def commit(self):
        try:
            self._native.commit()
        except Exception:
            raise RemoteDatabaseError("Turso commit failed; write outcome must be checked.") from None
    def rollback(self):
        if not self._closed:
            try:
                self._native.rollback()
            except Exception:
                raise RemoteDatabaseError("Turso rollback failed.") from None
    def close(self):
        if self._closed: return
        self._closed=True
        try:
            if self._native.in_transaction:
                self._native.rollback()
        except Exception:pass
        try:
            self._native.close()
        except Exception:
            pass
    def __enter__(self):
        return self
    def __exit__(self, t, v, tb):
        if t is None:
            self.commit()
        else:
            try:self.rollback()
            except RemoteDatabaseError:pass
        return False

def remote_connect(url, token):
    try:
        import libsql
        # Remote-only connection: do NOT provide a local file or sync_url.
        native=libsql.connect(database=url, auth_token=token)
    except Exception:
        raise RemoteDatabaseError("Unable to open remote Turso connection.") from None
    return LibsqlConnection(native)

def connect(path, remote, url="", token=""):
    if remote:
        con=remote_connect(url,token)
        try:
            con.execute("PRAGMA foreign_keys=ON")
            if con.execute("PRAGMA foreign_keys").fetchone()[0] != 1:
                raise RemoteDatabaseError("Turso foreign-key enforcement unavailable.")
            return con
        except Exception:
            con.close()
            raise
    con=sqlite3.connect(path,timeout=10)
    con.row_factory=sqlite3.Row
    con.execute("PRAGMA foreign_keys=ON")
    return con
