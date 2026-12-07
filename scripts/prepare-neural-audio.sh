#!/usr/bin/env bash
# No credentials or project volumes are exposed to the pinned engine.
set -euo pipefail
image='ghcr.io/voicevox/voicevox_engine:cpu-0.26.2@sha256:ab39df76f9311ec1308e3bdcb1ad79d4c39ea469c7575ab469ae2480147f3ccf'
name="n5-voicevox-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
command -v ffmpeg >/dev/null
docker run -d --name "$name" --cpus=2 --memory=5g -p 127.0.0.1:50021:50021 "$image" >/dev/null
for i in $(seq 1 120); do
  if curl --fail --silent --max-time 3 http://127.0.0.1:50021/version >/dev/null; then
    node scripts/prepare-neural-audio.cjs "$@"
    exit 0
  fi
  sleep 3
done
docker logs --tail 50 "$name" >&2
echo "VOICEVOX engine did not start" >&2
exit 1
