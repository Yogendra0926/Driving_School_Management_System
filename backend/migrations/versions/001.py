from alembic import op

from db import meta, settings

revision = "001"
down_revision = None


def upgrade():
    c = op.get_bind()
    meta.create_all(c)
    c.execute(
        settings.insert().values(
            id=1,
            data=dict(
                open=6,
                close=20,
                buffer=0,
                late=180,
                noShow=True,
                extra=450,
                tax=0,
                expiry=7,
                weights=[60, 25, 15],
                threshold=3,
            ),
        )
    )
