from alembic import op

from db import purchases, resets

revision = "004"
down_revision = "003"


def upgrade():
    for table in (resets, purchases):
        table.create(op.get_bind(), checkfirst=True)
