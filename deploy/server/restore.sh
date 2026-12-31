#!/usr/bin/env bash
# Replaces ALL data in the live database. The current data is backed up first.
#   restore.sh                    back to the original sample data (database/pokeplanner.sql), which has no admin
#   restore.sh <file.sql.gz>      back to a backup from ~/pokeplanner/backups
set -euo pipefail
file="${1:-$HOME/pokeplanner/src/database/pokeplanner.sql}"
[ -r "$file" ] || { echo "Cannot read $file" >&2; exit 1; }

read -rp "Replace all live data with $file? Type yes: " answer
[ "$answer" = yes ] || exit 1

~/pokeplanner/src/deploy/server/backup.sh
# zcat -f also accepts files that are not compressed
zcat -f "$file" | podman exec -i pokeplanner-db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot'
echo "Restored $file"
[ $# -gt 0 ] || echo "Create the admin again: podman exec -it pokeplanner-app php backend/bin/create_admin.php"
