#!/usr/bin/env bash
# Runs ON THE MAC: sends the last commit to the homelab, builds the image there and restarts the app.
# Uncommitted changes are not deployed. The database, logs and secrets on the server are kept.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "Deploying $(git log -1 --format='%h %s')"
git archive HEAD | ssh homelab 'set -e
    mkdir -p ~/pokeplanner
    rm -rf ~/pokeplanner/src.new
    mkdir ~/pokeplanner/src.new
    tar -x -C ~/pokeplanner/src.new
    rm -rf ~/pokeplanner/src
    mv ~/pokeplanner/src.new ~/pokeplanner/src'
ssh homelab 'bash ~/pokeplanner/src/deploy/server/setup.sh'
