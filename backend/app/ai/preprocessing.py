"""Validated, bounded image decoding and explicit RGB NCHW letterboxing."""
import io
import warnings
from dataclasses import dataclass

import cv2
import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_PIXELS = 20_000_000
MIME_FORMATS = {"image/jpeg": "JPEG", "image/png": "PNG", "image/webp": "WEBP"}


class ImageValidationError(ValueError):
    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


@dataclass(frozen=True)
class DecodedImage:
    rgb: np.ndarray
    width: int
    height: int


def decode_image(data: bytes, content_type: str | None) -> DecodedImage:
    if not data:
        raise ImageValidationError(400, "The image is empty.")
    if len(data) > MAX_IMAGE_BYTES:
        raise ImageValidationError(413, "Image exceeds the 10 MiB limit.")
    mime = (content_type or "").lower().strip()
    if mime not in MIME_FORMATS:
        raise ImageValidationError(415, "Use a JPEG, PNG or WebP image with its matching MIME type.")
    signature = (
        "JPEG" if data.startswith(b"\xff\xd8\xff") else
        "PNG" if data.startswith(b"\x89PNG\r\n\x1a\n") else
        "WEBP" if data[:4] == b"RIFF" and data[8:12] == b"WEBP" else None
    )
    if signature != MIME_FORMATS[mime]:
        raise ImageValidationError(415, "Image signature does not match its declared MIME type.")
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(data)) as image:
                if image.format != signature:
                    raise ImageValidationError(415, "Unsupported image format.")
                if image.width * image.height > MAX_PIXELS:
                    raise ImageValidationError(413, "Image exceeds the 20 megapixel decoded limit.")
                if getattr(image, "n_frames", 1) != 1:
                    raise ImageValidationError(415, "Animated images are not supported.")
                image.verify()
            with Image.open(io.BytesIO(data)) as image:
                image.load()  # Do not enable Pillow's truncated-image bypass.
                oriented = ImageOps.exif_transpose(image)
                try:
                    with oriented.convert("RGB") as rgb_image:
                        rgb = np.array(rgb_image, dtype=np.uint8, copy=True)
                finally:
                    if oriented is not image:
                        oriented.close()
    except ImageValidationError:
        raise
    except (Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
        raise ImageValidationError(413, "Image dimensions exceed the decoded limit.") from exc
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError) as exc:
        raise ImageValidationError(400, "The image is corrupt or cannot be decoded.") from exc
    height, width = rgb.shape[:2]
    return DecodedImage(rgb, width, height)


def letterbox(image: DecodedImage, size: int = 640):
    """Return contiguous float32 1x3x640x640 RGB [0,1], gain and integer padding."""
    gain = min(size / image.width, size / image.height)
    width, height = max(1, round(image.width * gain)), max(1, round(image.height * gain))
    left = round((size - width) / 2 - 0.1)
    top = round((size - height) / 2 - 0.1)
    resized = cv2.resize(image.rgb, (width, height), interpolation=cv2.INTER_LINEAR)
    padded = cv2.copyMakeBorder(resized, top, size-height-top, left, size-width-left,
                               cv2.BORDER_CONSTANT, value=(114, 114, 114))
    array = np.ascontiguousarray(padded.transpose(2, 0, 1)[None], dtype=np.float32) / 255.0
    return array, gain, (left, top)
