#!/usr/bin/env bash
# Saves the database to ~/pokeplanner/backups and keeps the newest 14 files.
set -euo pipefail
umask 077
dir=~/pokeplanner/backups
file="$dir/pokeplanner-$(date +%Y%m%d-%H%M%S).sql.gz"
mkdir -p "$dir"

# Written to a .tmp file first, so a failed dump never looks like a finished backup
podman exec pokeplanner-db sh -c \
    'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump -uroot --single-transaction --add-drop-database --databases pokeplanner' \
    | gzip > "$file.tmp"
mv "$file.tmp" "$file"
echo "Saved $file"

find "$dir" -name 'pokeplanner-*.sql.gz' | sort -r | tail -n +15 | xargs -r rm --
