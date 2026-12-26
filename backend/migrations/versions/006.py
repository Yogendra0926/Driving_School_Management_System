"""Add email verification columns, OTP metadata, and single-use password reset tokens."""

import sqlalchemy as sa
from alembic import op

from db import D, I, password_reset_tokens

revision = "006"
down_revision = "005"


def _add_column_if_missing(bind, table_name, column):
    inspector = sa.inspect(bind)
    existing = {col["name"] for col in inspector.get_columns(table_name)}
    if column.name not in existing:
        op.add_column(table_name, column)


def upgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    tables = set(inspector.get_table_names())

    if "users" in tables:
        _add_column_if_missing(
            bind, "users", sa.Column("is_email_verified", sa.Boolean, nullable=True)
        )
        _add_column_if_missing(
            bind, "users", sa.Column("email_verified_at", D, nullable=True)
        )
        _add_column_if_missing(
            bind, "users", sa.Column("password_changed_at", D, nullable=True)
        )

    if "email_otps" in tables:
        _add_column_if_missing(
            bind, "email_otps", sa.Column("user_id", I, sa.ForeignKey("users.id"), nullable=True)
        )
        _add_column_if_missing(
            bind, "email_otps", sa.Column("used_at", D, nullable=True)
        )
        _add_column_if_missing(
            bind,
            "email_otps",
            sa.Column("resend_count", I, nullable=False, server_default="0"),
        )

    password_reset_tokens.create(bind, checkfirst=True)


def downgrade():
    bind = op.get_bind()
    password_reset_tokens.drop(bind, checkfirst=True)
    # Non-destructive downgrade: preserve user and OTP columns to avoid data loss on production DBs.
