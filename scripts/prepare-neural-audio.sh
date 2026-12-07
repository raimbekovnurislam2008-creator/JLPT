#!/usr/bin/env bash
# No credentials or project volumes are exposed to the pinned engine.
set -euo pipefail
image='ghcr.io/voicevox/voicevox_engine:cpu-0.26.2@sha256:4d3d3572fb177bc0b64d0cab518f0d9625af63c7e5c84648261b9fae6915d78c'
name="n5-voicevox-$$"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
command -v ffmpeg >/dev/null || { echo 'FFmpeg must be installed' >&2; exit 1; }
command -v docker >/dev/null || { echo 'Docker must be installed' >&2; exit 1; }
echo 'Starting pinned amd64 VOICEVOX engine'
docker run -d --platform linux/amd64 --name "$name" --cpus=2 --memory=5g -p 127.0.0.1:50021:50021 "$image" >/dev/null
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
