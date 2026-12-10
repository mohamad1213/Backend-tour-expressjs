import logging

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Count, Q
from rest_framework import generics, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from .chatbot import answer_question
from .models import FAQ, BlogPost, Guide, GalleryCategory, GalleryPhoto, SiteSetting, Testimonial, TourPackage
from .serializers import (
    BlogPostSerializer, FAQSerializer, GalleryCategorySerializer, GalleryPhotoSerializer, GuideSerializer,
    InquirySerializer, PackageDetailSerializer, PackageListSerializer,
    SiteSettingSerializer, TestimonialSerializer, get_lang, pick,
)

log = logging.getLogger(__name__)


def ctx(request):
    return {"request": request}  # agar URL gambar menjadi absolut


class SiteSettingView(APIView):
    def get(self, request):
        return Response(SiteSettingSerializer(SiteSetting.load(), context=ctx(request)).data)


class HomeView(APIView):
    """Satu request untuk seluruh data beranda (mengurangi round-trip, mendukung target <3 detik)."""

    def get(self, request):
        c = ctx(request)
        lang = get_lang(c)
        packages = TourPackage.objects.filter(is_active=True, is_featured=True)[:6]
        if not packages:
            packages = TourPackage.objects.filter(is_active=True)[:6]

        categories = GalleryCategory.objects.annotate(photo_count=Count("photos")).filter(photo_count__gt=0)
        gallery_categories = [
            {
                "id": cat.id,
                "name": pick(cat, "name", lang),
                "slug": cat.slug,
                "count": cat.photo_count,
            }
            for cat in categories
        ]
        photos = GalleryPhoto.objects.select_related("category").all()[:24]

        return Response({
            "featured_packages": PackageListSerializer(packages, many=True, context=c).data,
            "guides": GuideSerializer(Guide.objects.filter(is_active=True), many=True, context=c).data,
            "testimonials": TestimonialSerializer(
                Testimonial.objects.filter(is_published=True).select_related("package")[:6], many=True, context=c
            ).data,
            "gallery_categories": gallery_categories,
            "gallery_preview": GalleryPhotoSerializer(photos, many=True, context=c).data,
        })


class PackageViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    pagination_class = None

    def get_queryset(self):
        qs = TourPackage.objects.filter(is_active=True)
        if self.action == "retrieve":
            return qs.prefetch_related("itinerary", "images")
        category = self.request.query_params.get("category")
        q = self.request.query_params.get("q")
        if category:
            qs = qs.filter(category=category)
        if q:
            qs = qs.filter(
                Q(name__icontains=q)
                | Q(name_en__icontains=q)
                | Q(destination__icontains=q)
                | Q(destination_en__icontains=q)
                | Q(summary__icontains=q)
                | Q(summary_en__icontains=q)
            )
        return qs

    def get_serializer_class(self):
        return PackageDetailSerializer if self.action == "retrieve" else PackageListSerializer

    def get_serializer_context(self):
        return {"request": self.request}


class GuideListView(generics.ListAPIView):
    queryset = Guide.objects.filter(is_active=True)
    serializer_class = GuideSerializer
    pagination_class = None


class GalleryView(generics.ListAPIView):
    queryset = GalleryCategory.objects.prefetch_related("photos").filter(photos__isnull=False).distinct()
    serializer_class = GalleryCategorySerializer
    pagination_class = None


class TestimonialListView(generics.ListAPIView):
    queryset = Testimonial.objects.filter(is_published=True).select_related("package")
    serializer_class = TestimonialSerializer
    pagination_class = None


class FAQListView(generics.ListAPIView):
    queryset = FAQ.objects.filter(is_published=True)
    serializer_class = FAQSerializer
    pagination_class = None


class BlogPostViewSet(viewsets.ReadOnlyModelViewSet):
    lookup_field = "slug"
    queryset = BlogPost.objects.filter(is_published=True).select_related("related_package")
    serializer_class = BlogPostSerializer
    pagination_class = None

    def get_serializer_context(self):
        return {"request": self.request}


class ChatbotView(APIView):
    throttle_scope = "chat"

    def post(self, request):
        message = (request.data.get("message") or "").strip()
        lang = (request.data.get("lang") or request.query_params.get("lang") or "id").lower()
        if len(message) > 500:
            return Response({"detail": "Pesan terlalu panjang (maks. 500 karakter)."}, status=status.HTTP_400_BAD_REQUEST)
        return Response(answer_question(message, lang))


class InquiryCreateView(generics.CreateAPIView):
    serializer_class = InquirySerializer
    throttle_scope = "inquiry"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Honeypot terisi -> bot. Pura-pura sukses, tidak disimpan.
        if serializer.validated_data.get("website"):
            return Response({"ok": True}, status=status.HTTP_201_CREATED)

        serializer.validated_data.pop("website", None)
        inquiry = serializer.save()
        transaction.on_commit(lambda: self._notify(inquiry))
        return Response({"ok": True}, status=status.HTTP_201_CREATED)

    @staticmethod
    def _notify(inq):
        recipients = settings.INQUIRY_NOTIFY_EMAIL or [e for e in [SiteSetting.load().contact_email] if e]
        if not recipients:
            log.warning("Inquiry #%s tersimpan tetapi email penerima belum diatur.", inq.pk)
            return
        body = (
            f"Inquiry baru dari website\n\n"
            f"Nama      : {inq.name}\n"
            f"Kontak    : {inq.contact}\n"
            f"Email     : {inq.email or '-'}\n"
            f"Paket     : {inq.package.name if inq.package else ('Custom trip' if inq.is_custom_trip else '-')}\n"
            f"Tanggal   : {inq.travel_date or '-'}\n"
            f"Peserta   : {inq.group_size}\n\n"
            f"Catatan:\n{inq.message or '-'}\n"
        )
        try:
            send_mail(f"[Website] Inquiry baru - {inq.name}", body, None, recipients,
                      fail_silently=False)
        except Exception:  # jangan gagalkan request pengunjung karena SMTP
            log.exception("Gagal mengirim email notifikasi inquiry #%s", inq.pk)
