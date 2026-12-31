#!/usr/bin/env bash
# Runs ON THE SERVER, called by deploy.sh. Safe to repeat: existing secrets and data are kept.
set -euo pipefail
cd ~/pokeplanner/src

create_secret() {
    podman secret exists "$1" || openssl rand -hex 32 | tr -d '\n' | podman secret create "$1" - > /dev/null
}
create_secret pokeplanner-db-password
create_secret pokeplanner-db-root-password
create_secret pokeplanner-jwt-secret

podman build -t localhost/pokeplanner-app:latest .

mkdir -p ~/.config/containers/systemd ~/.config/systemd/user
cp deploy/quadlet/* ~/.config/containers/systemd/
cp deploy/server/pokeplanner-backup.{service,timer} ~/.config/systemd/user/
systemctl --user daemon-reload

systemctl --user start pokeplanner-db.service
systemctl --user restart pokeplanner-app.service
systemctl --user enable --now pokeplanner-backup.timer

# The tunnel starts only after its token was saved, see the comment in pokeplanner-tunnel.container
if podman secret exists pokeplanner-tunnel-token; then
    systemctl --user start pokeplanner-tunnel.service
else
    echo "No tunnel token yet: the app is running, but it is not public."
fi

podman exec pokeplanner-app curl -fsS --retry 10 --retry-connrefused --retry-delay 1 'http://localhost/backend/pokemon?limit=1'
echo
podman image prune -f > /dev/null
