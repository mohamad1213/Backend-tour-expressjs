"""Optimasi gambar otomatis: setiap upload dikonversi ke WebP & diperkecil.

Memenuhi kebutuhan PRD: "Optimasi gambar wisata (image compression)" dan
NFR performa (gambar WebP). Klien cukup upload JPG/PNG dari HP/kamera.
"""
import os
from io import BytesIO

from django.core.files.base import ContentFile
from PIL import Image, ImageOps

MAX_SIDE = 1920
QUALITY = 80


def to_webp(file_obj, max_side=MAX_SIDE, quality=QUALITY):
    img = Image.open(file_obj)
    img = ImageOps.exif_transpose(img)  # hormati rotasi dari foto HP
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    img.thumbnail((max_side, max_side), Image.LANCZOS)
    buf = BytesIO()
    img.save(buf, "WEBP", quality=quality, method=6)
    base = os.path.splitext(os.path.basename(file_obj.name))[0]
    return f"{base}.webp", ContentFile(buf.getvalue())


class OptimizedImageMixin:
    """Mixin (taruh SEBELUM models.Model): field di `image_fields` dikompres saat save()."""

    image_fields = ()

    def save(self, *args, **kwargs):
        for name in self.image_fields:
            f = getattr(self, name)
            # `_committed` False = file baru dari upload & belum disimpan ke storage
            if f and not getattr(f, "_committed", True):
                new_name, content = to_webp(f.file)
                f.save(new_name, content, save=False)
        super().save(*args, **kwargs)
