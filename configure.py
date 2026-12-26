"""Generate local demo secrets once. Run from the repository root."""
from pathlib import Path
import secrets
import sys

password=secrets.token_hex(24)
content=Path(".env.example").read_text().replace("replace",password).replace("JWT_SECRET_KEY=","JWT_SECRET_KEY="+secrets.token_hex(40)).replace("DEMO_PASSWORD=","DEMO_PASSWORD="+secrets.token_urlsafe(14))
if "--portable" in sys.argv:content=content.replace("localhost:3306","127.0.0.1:3368")
with Path(".env").open("x") as f:f.write(content)
Path(".env").chmod(0o600)
print("Demo configuration created. See DEMO_PASSWORD in .env.")

