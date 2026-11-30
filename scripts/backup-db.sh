#!/bin/bash
# Saves a copy of the live GymDesk database (read-only export) to ~/Backups/gymdesk, newest 20 kept.
# Run by hand or by the launchd job in scripts/launchd/com.gymdesk.backup.plist (Mon and Thu).
set -euo pipefail

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_DIR="${GYMDESK_BACKUP_DIR:-$HOME/Backups/gymdesk}"
KEEP=20
TARGET="$BACKUP_DIR/gymdesk-$(date +%F).sql"
PARTIAL="$TARGET.partial"

mkdir -p "$BACKUP_DIR"
cd "$PROJECT_DIR"

# One backup per day is enough; launchd may fire again after a wake.
if [ -s "$TARGET" ]; then
  echo "$(date '+%F %T') already backed up today: $TARGET"
  exit 0
fi

trap 'rm -f "$PARTIAL"' EXIT
npx wrangler d1 export gym-management-system --remote --output "$PARTIAL" >/dev/null

# A good dump has the schema and some rows; refuse to keep an empty or broken one.
if ! grep -q 'CREATE TABLE' "$PARTIAL" || [ "$(wc -c < "$PARTIAL")" -lt 10000 ]; then
  echo "$(date '+%F %T') export looks incomplete, not saved" >&2
  exit 1
fi
mv "$PARTIAL" "$TARGET"
chmod 600 "$TARGET"

# Keep only the newest $KEEP dumps.
ls -1t "$BACKUP_DIR"/gymdesk-*.sql | tail -n +$((KEEP + 1)) | while read -r old; do rm -f "$old"; done
echo "$(date '+%F %T') saved $TARGET ($(wc -c < "$TARGET") bytes)"
