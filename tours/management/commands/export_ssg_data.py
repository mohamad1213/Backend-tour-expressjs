import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db.models import Count
from django.test import RequestFactory

from tours.models import FAQ, BlogPost, GalleryCategory, GalleryPhoto, Guide, SiteSetting, Testimonial, TourPackage
from tours.serializers import (
    BlogPostSerializer, FAQSerializer, GalleryCategorySerializer, GalleryPhotoSerializer,
    GuideSerializer, PackageDetailSerializer, SiteSettingSerializer, TestimonialSerializer, pick,
)


def _dump_lang(lang):
    rf = RequestFactory()
    req = rf.get(f"/?lang={lang}", HTTP_HOST="localhost")
    # DRF Request expects query_params; wrap via simple adapter or pass DRF Request
    from rest_framework.request import Request
    drf_req = Request(req)
    ctx = {"request": drf_req}

    site = SiteSettingSerializer(SiteSetting.load(), context=ctx).data
    packages_qs = TourPackage.objects.filter(is_active=True).prefetch_related("itinerary", "images")
    packages = PackageDetailSerializer(packages_qs, many=True, context=ctx).data
    guides = GuideSerializer(Guide.objects.filter(is_active=True), many=True, context=ctx).data
    gallery = GalleryCategorySerializer(
        GalleryCategory.objects.prefetch_related("photos").filter(photos__isnull=False).distinct(),
        many=True,
        context=ctx,
    ).data
    gallery_categories = [
        {
            "id": c.id,
            "name": pick(c, "name", lang),
            "slug": c.slug,
            "count": c.photo_count,
        }
        for c in GalleryCategory.objects.annotate(photo_count=Count("photos")).filter(photo_count__gt=0)
    ]
    gallery_preview = GalleryPhotoSerializer(
        GalleryPhoto.objects.select_related("category").all()[:24],
        many=True,
        context=ctx,
    ).data
    testimonials = TestimonialSerializer(
        Testimonial.objects.filter(is_published=True).select_related("package"),
        many=True,
        context=ctx,
    ).data
    faqs = FAQSerializer(FAQ.objects.filter(is_published=True), many=True, context=ctx).data
    posts = BlogPostSerializer(
        BlogPost.objects.filter(is_published=True).select_related("related_package"),
        many=True,
        context=ctx,
    ).data

    # Strip testserver host so URLs stay clean relative paths (/media/...)
    def clean_urls(val):
        if isinstance(val, str):
            return val.replace("http://localhost", "").replace("http://testserver", "")
        if isinstance(val, list):
            return [clean_urls(x) for x in val]
        if isinstance(val, dict):
            return {k: clean_urls(v) for k, v in val.items()}
        return val

    return clean_urls({
        "site": site,
        "packages": packages,
        "guides": guides,
        "gallery": gallery,
        "gallery_categories": gallery_categories,
        "gallery_preview": gallery_preview,
        "testimonials": testimonials,
        "faqs": faqs,
        "posts": posts,
    })


class Command(BaseCommand):
    help = "Ekspor data publik ke frontend/src/data/ssg-snapshot.json untuk prerender vite-react-ssg."

    def handle(self, *args, **options):
        out_path = Path(settings.BASE_DIR).parent / "frontend" / "src" / "data" / "ssg-snapshot.json"
        out_path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "id": _dump_lang("id"),
            "en": _dump_lang("en"),
        }
        out_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        self.stdout.write(self.style.SUCCESS(f"Snapshot SSG berhasil ditulis ke {out_path}"))
