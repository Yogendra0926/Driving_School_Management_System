"""Add composite performance indexes for scheduling, finance, licences, and users."""

import sqlalchemy as sa
from alembic import op

revision = "008"
down_revision = "007"

INDEXES = [
    ("ix_bookings_student_status_start", "bookings", ["student", "status", "start"]),
    ("ix_bookings_teacher_status_start", "bookings", ["teacher", "status", "start"]),
    ("ix_bookings_vehicle_status_start", "bookings", ["vehicle", "status", "start"]),
    ("ix_bookings_start_end", "bookings", ["start", "end"]),
    ("ix_money_student_kind", "transactions", ["student", "kind"]),
    ("ix_money_teacher_kind", "transactions", ["teacher", "kind"]),
    ("ix_licences_status_expiry", "licences", ["status", "expiry"]),
    ("ix_vehicles_status", "vehicles", ["status"]),
    ("ix_users_role_active", "users", ["role", "active"]),
]


def upgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_by_table = {}
    for idx_name, table_name, cols in INDEXES:
        if table_name not in existing_by_table:
            existing_by_table[table_name] = {
                idx["name"] for idx in inspector.get_indexes(table_name)
            }
        if idx_name not in existing_by_table[table_name]:
            op.create_index(idx_name, table_name, cols)


def downgrade():
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_by_table = {}
    for idx_name, table_name, _cols in INDEXES:
        if table_name not in existing_by_table:
            existing_by_table[table_name] = {
                idx["name"] for idx in inspector.get_indexes(table_name)
            }
        if idx_name in existing_by_table[table_name]:
            op.drop_index(idx_name, table_name=table_name)
