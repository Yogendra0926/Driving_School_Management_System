from alembic import op

from db import stream

revision = "003"
down_revision = "002"


def upgrade():
    stream.create(op.get_bind(), checkfirst=True)
