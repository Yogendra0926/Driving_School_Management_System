"""Add persistent AI conversation and message tables for Drivora RAG Assistant."""

from alembic import op

from db import ai_conversations, ai_messages

revision = "007"
down_revision = "006"


def upgrade():
    bind = op.get_bind()
    ai_conversations.create(bind, checkfirst=True)
    ai_messages.create(bind, checkfirst=True)


def downgrade():
    bind = op.get_bind()
    ai_messages.drop(bind, checkfirst=True)
    ai_conversations.drop(bind, checkfirst=True)
