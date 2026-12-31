set -euo pipefail
python3 -m venv "$RUNNER_TEMP/gp-voice"
py="$RUNNER_TEMP/gp-voice/bin/python"
"$py" -m pip install --disable-pip-version-check piper-tts==1.9.3 numpy scipy
cd "$RUNNER_TEMP"
for ext in onnx onnx.json; do
 curl -fsSL --retry 3 --proto '=https' --max-time 150 "https://huggingface.co/rhasspy/piper-voices/resolve/main/vi/vi_VN/vais1000/medium/vi_VN-vais1000-medium.$ext" -o "voice.$ext"
done
sha256sum -c <<'HASH'
0567643f67b8329a46b3f0b549befc58e1e7e21ef558677768068d23a41d8471  voice.onnx
19240ab1eb13e5eb9c7dd00f9d1de5db08ff88d591c5008cbd24f1a25f51e13a  voice.onnx.json
HASH
echo "VOICE_MODEL=$RUNNER_TEMP/voice.onnx" >> "$GITHUB_ENV"
echo "MUSIC_PYTHON=$py" >> "$GITHUB_ENV"
