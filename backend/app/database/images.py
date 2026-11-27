"""GridFS storage: generated names, original bytes, validated by the caller."""
from datetime import datetime, timezone
import hashlib
from uuid import uuid4
from gridfs import GridFS
from gridfs.errors import NoFile
from fastapi import HTTPException
from app.ai.preprocessing import MAX_IMAGE_BYTES


class ImageStorage:
    def __init__(self, database):
        self.fs = GridFS(database)

    def save(self, data: bytes, mime: str):
        extension = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp'}[mime]
        return self.fs.put(data, filename=f'{uuid4()}.{extension}', content_type=mime,
                           metadata={'content_type': mime, 'bytes': len(data),
                                     'sha256': hashlib.sha256(data).hexdigest(),
                                     'created_at': datetime.now(timezone.utc)})

    def delete(self, file_id):
        self.fs.delete(file_id)

    def read(self, file_id):
        try:
            with self.fs.get(file_id) as image:
                if image.length > MAX_IMAGE_BYTES:
                    raise HTTPException(500, 'Stored image exceeds the permitted limit.')
                mime = (image.metadata or {}).get('content_type')
                if mime not in ('image/jpeg', 'image/png', 'image/webp'):
                    raise HTTPException(500, 'Stored image metadata is invalid.')
                return image.read(), mime
        except NoFile as exc:
            raise HTTPException(404, 'Report image was not found.') from exc
