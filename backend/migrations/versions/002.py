import sqlalchemy as sa
from alembic import op

revision = "002"
down_revision = "001"


def upgrade():
    op.alter_column("licences", "issued", nullable=True, existing_type=sa.Date())
