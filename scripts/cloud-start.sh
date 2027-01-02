#!/bin/bash
set -euo pipefail
umask 077
cd /opt/achu
# Each checkpoint boots in a new VM. Block private/metadata networks for the
# unprivileged build account. Preserve localhost for preview and browser tests.
uid=$(id -u achu)
nft -f - <<RULES
table inet achu {
 chain egress {
  type filter hook output priority 0; policy accept;
  meta skuid $uid udp dport 53 accept
  meta skuid $uid tcp dport 53 accept
  meta skuid $uid ip daddr { 0.0.0.0/8, 10.0.0.0/8, 100.64.0.0/10, 169.254.0.0/16, 172.16.0.0/12, 192.168.0.0/16, 224.0.0.0/4 } reject
  meta skuid $uid ip6 daddr { fc00::/7, fe80::/10, ff00::/8 } reject
 }
}
RULES
exec setpriv --reuid=achu --regid=achu --clear-groups --no-new-privs --bounding-set=-all \
 env -i PATH=/opt/bin:/usr/local/bin:/usr/bin:/bin HOME=/home/achu LANG=C.UTF-8 PLAYWRIGHT_BROWSERS_PATH=/opt/browsers \
 ACHU_RUN_ENDPOINT="$ACHU_RUN_ENDPOINT" ACHU_RUN_TOKEN="$ACHU_RUN_TOKEN" \
 timeout -k 5 1790 node /opt/achu/dist/cloud/runner.js
