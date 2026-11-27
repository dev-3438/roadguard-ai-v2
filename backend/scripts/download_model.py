"""Explicit operator action only: download a revision/hash-pinned safe checkpoint.

Run from backend/: python scripts/download_model.py
No .pt files, remote Python code, runtime downloads, or arbitrary model URLs.
"""
import hashlib
from pathlib import Path
import sys
from urllib.request import urlopen

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app.ai.model_loader import DEFAULT_MODEL_PATH, MODEL_REPO, MODEL_REVISION, MODEL_SHA256


def main():
    url = f"https://huggingface.co/{MODEL_REPO}/resolve/{MODEL_REVISION}/model.safetensors"
    with urlopen(url, timeout=60) as response:
        data = response.read(6_077_073)
    if len(data) != 6_077_072 or hashlib.sha256(data).hexdigest() != MODEL_SHA256:
        raise SystemExit("Download rejected: checkpoint size or SHA-256 mismatch. No model file was written.")
    DEFAULT_MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    temporary = DEFAULT_MODEL_PATH.with_suffix(".download")
    try:
        temporary.write_bytes(data)
        temporary.replace(DEFAULT_MODEL_PATH)
    finally:
        temporary.unlink(missing_ok=True)
    print(f"Verified {DEFAULT_MODEL_PATH.name}: SHA-256 {MODEL_SHA256}")


if __name__ == "__main__":
    main()
