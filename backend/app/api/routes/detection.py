"""Phase 3 only: stateless detection, no report creation/database writes."""
import logging
from typing import Annotated

from fastapi import APIRouter, File, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

from app.ai.detection_service import DetectionBusy, InferenceError
from app.ai.model_loader import ModelUnavailable
from app.ai.preprocessing import ImageValidationError, MAX_IMAGE_BYTES, decode_image
from app.schemas.detection import DetectionResponse

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1", tags=["detection"])


class DetectionBodyLimit:
    """Bound the multipart envelope BEFORE the framework parses/spools any upload.

    This endpoint's maximum body is 10 MiB + 64 KiB multipart overhead. Bounded
    memory buffering also handles chunked bodies without trusting Content-Length.
    Standard UploadFile may spool >1 MiB to disk; it is always closed below.
    """
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope.get("path", "").rstrip("/") not in ("/api/v1/detect", "/api/v1/reports") or scope["method"] != "POST":
            return await self.app(scope, receive, send)
        limit = MAX_IMAGE_BYTES + 64 * 1024
        headers = dict(scope.get("headers", []))
        try:
            length = int(headers.get(b"content-length", b"0"))
        except ValueError:
            return await JSONResponse({"detail": "Invalid Content-Length."}, status_code=400)(scope, receive, send)
        if length > limit:
            return await JSONResponse({"detail": "Upload exceeds the multipart request limit."}, status_code=413)(scope, receive, send)
        chunks, size = [], 0
        while True:
            message = await receive()
            if message["type"] == "http.disconnect":
                return
            chunk = message.get("body", b"")
            size += len(chunk)
            if size > limit:
                return await JSONResponse({"detail": "Upload exceeds the multipart request limit."}, status_code=413)(scope, receive, send)
            chunks.append(chunk)
            if not message.get("more_body", False):
                break
        body = b"".join(chunks)
        sent = False

        async def replay():
            nonlocal sent
            if not sent:
                sent = True
                return {"type": "http.request", "body": body, "more_body": False}
            return await receive()

        await self.app(scope, replay, send)


@router.post("/detect", response_model=DetectionResponse, responses={
    400: {"description": "Empty or corrupt image"},
    413: {"description": "Image/body/dimensions exceed limits"},
    415: {"description": "Unsupported format or MIME/signature mismatch"},
    422: {"description": "Missing required multipart image field"},
    500: {"description": "Inference failure (no fabricated results)"},
    503: {"description": "Model unavailable or detector busy"},
})
async def detect(request: Request, image: Annotated[UploadFile, File(description="JPEG/PNG/WebP, at most 10 MiB")]):
    try:
        data = await image.read(MAX_IMAGE_BYTES + 1)
        decoded = await run_in_threadpool(decode_image, data, image.content_type)
        return await run_in_threadpool(request.app.state.detector.detect, decoded)
    except ImageValidationError as exc:
        raise HTTPException(exc.status_code, exc.detail) from exc
    except DetectionBusy as exc:
        raise HTTPException(503, str(exc), headers={"Retry-After": "2"}) from exc
    except ModelUnavailable as exc:
        logger.warning("Verified road-damage model unavailable (no request data logged).")
        raise HTTPException(503, str(exc)) from exc
    except InferenceError as exc:
        logger.error("Road-damage inference failed (no request data logged).")
        raise HTTPException(500, str(exc)) from exc
    finally:
        await image.close()
