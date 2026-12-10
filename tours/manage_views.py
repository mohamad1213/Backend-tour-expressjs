from django.contrib.auth import authenticate, get_user_model
from django.core.signing import BadSignature, SignatureExpired, TimestampSigner
from rest_framework import authentication, exceptions, permissions, status, viewsets
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .manage_serializers import (
    BlogPostManageSerializer, FAQManageSerializer, GalleryCategoryManageSerializer,
    GalleryPhotoManageSerializer, GuideManageSerializer, InquiryManageSerializer,
    SiteSettingManageSerializer, TestimonialManageSerializer, TourPackageManageSerializer,
)
from .models import (
    FAQ, BlogPost, Guide, GalleryCategory, GalleryPhoto, Inquiry,
    SiteSetting, Testimonial, TourPackage,
)
from .translator import populate_missing_translations, translate_value

TOKEN_MAX_AGE = 60 * 60 * 24 * 7  # 7 hari
signer = TimestampSigner(salt="tours.manage")


class StaffBearerAuthentication(authentication.BaseAuthentication):
    keyword = "Bearer"

    def authenticate(self, request):
        header = request.headers.get("Authorization", "")
        if not header.startswith(f"{self.keyword} "):
            return None
        token = header[len(self.keyword) + 1 :].strip()
        if not token:
            return None
        try:
            user_id = signer.unsign(token, max_age=TOKEN_MAX_AGE)
        except (BadSignature, SignatureExpired) as exc:
            raise exceptions.AuthenticationFailed("Sesi login tidak valid atau kedaluwarsa.") from exc
        User = get_user_model()
        try:
            user = User.objects.get(pk=user_id, is_active=True, is_staff=True)
        except User.DoesNotExist as exc:
            raise exceptions.AuthenticationFailed("Akun admin tidak ditemukan atau nonaktif.") from exc
        return (user, token)


class IsStaffUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)


class ManageBaseMixin:
    authentication_classes = [StaffBearerAuthentication]
    permission_classes = [IsStaffUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    pagination_class = None

    def get_serializer_context(self):
        return {"request": self.request}

    def _auto_translate_instance(self, instance):
        force = str(self.request.data.get("force_translate", "")).lower() in ("1", "true", "yes")
        populate_missing_translations(instance, force=force, commit=True)
        if isinstance(instance, TourPackage):
            for day in instance.itinerary.all():
                populate_missing_translations(day, force=force, commit=True)

    def perform_create(self, serializer):
        instance = serializer.save()
        self._auto_translate_instance(instance)

    def perform_update(self, serializer):
        instance = serializer.save()
        self._auto_translate_instance(instance)


class ManageLoginView(APIView):
    authentication_classes = []
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        username = (request.data.get("username") or "").strip()
        password = request.data.get("password") or ""
        if not username or not password:
            return Response({"detail": "Username dan password wajib diisi."}, status=status.HTTP_400_BAD_REQUEST)
        user = authenticate(request, username=username, password=password)
        if not user or not user.is_active or not user.is_staff:
            return Response({"detail": "Username atau password salah."}, status=status.HTTP_401_UNAUTHORIZED)
        token = signer.sign(str(user.pk))
        return Response({
            "token": token,
            "user": {"username": user.username, "is_superuser": user.is_superuser},
        })


class ManageOverviewView(ManageBaseMixin, APIView):
    def get(self, request):
        return Response({
            "user": {"username": request.user.username, "is_superuser": request.user.is_superuser},
            "counts": {
                "packages": TourPackage.objects.count(),
                "gallery_categories": GalleryCategory.objects.count(),
                "gallery_photos": GalleryPhoto.objects.count(),
                "guides": Guide.objects.count(),
                "testimonials": Testimonial.objects.count(),
                "faqs": FAQ.objects.count(),
                "posts": BlogPost.objects.count(),
                "inquiries_new": Inquiry.objects.filter(status=Inquiry.Status.NEW).count(),
                "inquiries_total": Inquiry.objects.count(),
            },
        })


class ManageSiteSettingView(ManageBaseMixin, APIView):
    def get(self, request):
        ser = SiteSettingManageSerializer(SiteSetting.load(), context={"request": request})
        return Response(ser.data)

    def patch(self, request):
        obj = SiteSetting.load()
        ser = SiteSettingManageSerializer(obj, data=request.data, partial=True, context={"request": request})
        ser.is_valid(raise_exception=True)
        obj = ser.save()
        self._auto_translate_instance(obj)
        return Response(SiteSettingManageSerializer(obj, context={"request": request}).data)

    def put(self, request):
        return self.patch(request)


class ManageTranslateView(ManageBaseMixin, APIView):
    """Terjemahan batch ID <-> EN untuk tombol Auto-Translate di Panel Kelola."""

    def post(self, request):
        source = (request.data.get("source") or "id").lower()
        target = (request.data.get("target") or ("en" if source == "id" else "id")).lower()
        items = request.data.get("items") or []
        if not isinstance(items, list):
            return Response({"detail": "Format items tidak valid."}, status=status.HTTP_400_BAD_REQUEST)
        translations = {}
        for entry in items[:40]:
            if not isinstance(entry, dict):
                continue
            key = entry.get("key")
            text = entry.get("text") or ""
            multiline = bool(entry.get("multiline"))
            if key:
                translations[key] = translate_value(text, source=source, target=target, multiline=multiline)
        return Response({"translations": translations})


class ManagePackageViewSet(ManageBaseMixin, viewsets.ModelViewSet):
    queryset = TourPackage.objects.prefetch_related("itinerary").all()
    serializer_class = TourPackageManageSerializer


class ManageGuideViewSet(ManageBaseMixin, viewsets.ModelViewSet):
    queryset = Guide.objects.all()
    serializer_class = GuideManageSerializer


class ManageGalleryCategoryViewSet(ManageBaseMixin, viewsets.ModelViewSet):
    queryset = GalleryCategory.objects.prefetch_related("photos").all()
    serializer_class = GalleryCategoryManageSerializer


class ManageGalleryPhotoViewSet(ManageBaseMixin, viewsets.ModelViewSet):
    queryset = GalleryPhoto.objects.select_related("category").all()
    serializer_class = GalleryPhotoManageSerializer


class ManageTestimonialViewSet(ManageBaseMixin, viewsets.ModelViewSet):
    queryset = Testimonial.objects.select_related("package").all()
    serializer_class = TestimonialManageSerializer


class ManageFAQViewSet(ManageBaseMixin, viewsets.ModelViewSet):
    queryset = FAQ.objects.all()
    serializer_class = FAQManageSerializer


class ManageInquiryViewSet(ManageBaseMixin, viewsets.ModelViewSet):
    queryset = Inquiry.objects.select_related("package").all()
    serializer_class = InquiryManageSerializer
    http_method_names = ["get", "patch", "delete", "head", "options"]


class ManageBlogPostViewSet(ManageBaseMixin, viewsets.ModelViewSet):
    queryset = BlogPost.objects.select_related("related_package").all()
    serializer_class = BlogPostManageSerializer
