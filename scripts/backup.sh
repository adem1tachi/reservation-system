#!/usr/bin/env bash
# Nightly Postgres backup for the reservation system's VPS deployment.
# Runs at the host/ops layer (crontab), independent of the app container's
# lifecycle. Add to crontab with: crontab -e
#   0 2 * * * /path/to/reservation-system/scripts/backup.sh >> /var/log/reservation-backup.log 2>&1
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

# shellcheck disable=SC1091
source .env

BACKUP_DIR="${BACKUP_DIR:-./backups}"
DAILY_RETENTION_DAYS=14
MONTHLY_RETENTION_MONTHS=6
TIMESTAMP=$(date +%Y%m%d-%H%M%S)

mkdir -p "$BACKUP_DIR/daily" "$BACKUP_DIR/monthly"

DUMP_FILE="$BACKUP_DIR/daily/reservation-${TIMESTAMP}.sql.gz"

docker compose exec -T db pg_dump -U "${POSTGRES_USER:-reservation}" "${POSTGRES_DB:-reservation}" | gzip > "$DUMP_FILE"

echo "Backup written to $DUMP_FILE"

# On the 1st of the month, also keep a copy in the monthly archive.
if [ "$(date +%d)" = "01" ]; then
  cp "$DUMP_FILE" "$BACKUP_DIR/monthly/reservation-${TIMESTAMP}.sql.gz"
fi

# Rotate: drop daily backups older than DAILY_RETENTION_DAYS, monthly ones
# older than MONTHLY_RETENTION_MONTHS.
find "$BACKUP_DIR/daily" -name "*.sql.gz" -mtime "+${DAILY_RETENTION_DAYS}" -delete
find "$BACKUP_DIR/monthly" -name "*.sql.gz" -mtime "+$((MONTHLY_RETENTION_MONTHS * 31))" -delete
