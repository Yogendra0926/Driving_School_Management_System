"""Single-use email challenges for registration and password recovery."""

from alembic import op

from db import email_otps

revision = "005"
down_revision = "004"


def upgrade():
    email_otps.create(op.get_bind(), checkfirst=True)


def downgrade():
    email_otps.drop(op.get_bind(), checkfirst=True)
