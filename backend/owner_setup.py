"""Mahalliy terminalda ishga tushiring. Javoblar diskka yozilmaydi."""
from getpass import getpass
import secrets
from werkzeug.security import generate_password_hash

print("OWNER_RECOVERY_KEY="+secrets.token_urlsafe(40))
if input("Qo‘shimcha savollar ham kerakmi? (ha/yo‘q) ").strip().lower()=="ha":
    fields=["Ism","Taxallus","Tug‘ilgan sana YYYY-MM-DD","Ota ismi","Bobo ismi","Qo‘shiq (Blinding Lights / Let It Happen / Believer / Shape of You)"]
    values=[getpass(k+" > ").strip().casefold() for k in fields]
    if not all(values):raise SystemExit("Hamma javoblarni kiriting")
    if values[0]=="said":values[0]="saidbek"
    print("OWNER_PROFILE_HASH="+generate_password_hash("|".join(values)))
