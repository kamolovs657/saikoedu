from app import connect, now, generate_password_hash
from getpass import getpass
import re
phone=input('Telefon (+998...): ').strip()
name=input('Ism: ').strip()
pw=getpass('Parol (kamida 8 belgi): ')
if not re.fullmatch(r'\+[0-9]{8,15}',phone) or not 8<=len(pw)<=128: raise SystemExit('Telefon yoki parol noto‘g‘ri')
with connect() as c:
    c.execute('INSERT INTO users(phone,role,password_hash,name,created) VALUES(?,?,?,?,?)',(phone,'admin',generate_password_hash(pw),name,now()))
print('Admin yaratildi')
