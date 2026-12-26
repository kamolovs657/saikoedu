"""Interactive local launch: ask for a new owner's password only on first startup."""
import os, getpass, runpy, sqlite3
from pathlib import Path

base = Path(__file__).resolve().parent
db_file = Path(os.environ.get("DATA_DIR", str(base))) / "saiko.db"
owner_exists = False
if db_file.is_file():
    with sqlite3.connect(db_file) as db:
        if db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='users'").fetchone():
            owner_exists = bool(db.execute("SELECT 1 FROM users WHERE phone=?", ("+998942236823",)).fetchone())
if not owner_exists and not os.environ.get("ADMIN_PASSWORD"):
    print("Yangi bosh admin: +998942236823")
    while True:
        password = getpass.getpass("Yangi parol (kamida 8 belgi): ")
        if 8 <= len(password) <= 128 and password == getpass.getpass("Parolni qayta kiriting: "):
            os.environ["ADMIN_PASSWORD"] = password
            break
        print("Parol mos kelmadi yoki uzunligi noto‘g‘ri.")
runpy.run_path(str(base / "app.py"), run_name="__main__")
