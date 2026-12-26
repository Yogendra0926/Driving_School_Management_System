"""Initialize an empty non-demo school. Passwords come from a hidden prompt."""

import getpass

from auth import account
from bank import bank
from db import check, demo, engine, lock, one, questions, users
from seed import catalog

if __name__ == "__main__":
    check(not demo, "Use seed.py for demo databases")
    email = input("Owner email: ").strip()
    name = input("Owner name: ").strip()
    password = getpass.getpass("Initial password: ")
    with engine.begin() as c:
        lock(c)
        check(not one(c, users), "Already initialized")
        account(c, email, password, name, "Owner")
        catalog(c)
        c.execute(questions.insert(), list(bank()))
