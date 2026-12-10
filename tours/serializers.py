from rest_framework import serializers

from .models import (
    FAQ, BlogPost, Guide, GalleryCategory, GalleryPhoto, Inquiry, ItineraryDay, PackageImage,
    SiteSetting, Testimonial, TourPackage, csv, lines,
)
from .translator import translate_value

CATEGORY_LABELS_EN = {
    "trekking": "Trekking & Adventure",
    "culture": "Culture & Heritage",
    "culinary": "Culinary",
    "nature": "Nature & Wildlife",
    "city": "City Tour",
    "other": "Other",
}

FAQ_CATEGORY_LABELS_EN = {
    "policy": "Cancellation & Reschedule",
    "payment": "Payment & Deposit",
    "packing": "Personal Gear",
    "general": "General",
}

SOURCE_LABELS_EN = {
    "google": "Google Review",
    "tripadvisor": "TripAdvisor",
    "whatsapp": "WhatsApp",
    "other": "Other",
}


def get_lang(context):
    req = context.get("request") if context else None
    if not req:
        return "id"
    lang = (req.query_params.get("lang") or req.headers.get("Accept-Language") or "id").lower()
    return "en" if lang.startswith("en") else "id"


def pick(obj, field, lang, multiline=False):
    id_val = getattr(obj, field, "") or ""
    en_field = f"{field}_en"
    has_en = hasattr(obj, en_field)
    en_val = getattr(obj, en_field, "") or "" if has_en else ""

    if lang == "en" and has_en:
        if en_val:
            return en_val
        if id_val and getattr(obj, "pk", None):
            tr = translate_value(id_val, source="id", target="en", multiline=multiline)
            if tr:
                setattr(obj, en_field, tr)
                type(obj).objects.filter(pk=obj.pk).update(**{en_field: tr})
                return tr
        return id_val

    if id_val:
        return id_val
    if en_val and getattr(obj, "pk", None):
        tr = translate_value(en_val, source="en", target="id", multiline=multiline)
        if tr:
            setattr(obj, field, tr)
            type(obj).objects.filter(pk=obj.pk).update(**{field: tr})
            return tr
    return en_val


class SiteSettingSerializer(serializers.ModelSerializer):
    tagline = serializers.SerializerMethodField()
    hero_title = serializers.SerializerMethodField()
    hero_subtitle = serializers.SerializerMethodField()
    address = serializers.SerializerMethodField()
    meta_title = serializers.SerializerMethodField()
    meta_description = serializers.SerializerMethodField()
    stats = serializers.SerializerMethodField()
    terms = serializers.SerializerMethodField()

    class Meta:
        model = SiteSetting
        fields = [
            "brand_name", "tagline", "hero_title", "hero_subtitle", "hero_image",
            "whatsapp_number", "contact_email", "address",
            "facebook_url", "facebook_page_name",
            "instagram_url", "tripadvisor_url", "google_review_url",
            "stats", "terms", "meta_title", "meta_description", "og_image", "google_analytics_id",
        ]

    def _lang(self):
        return get_lang(self.context)

    def get_tagline(self, obj):
        return pick(obj, "tagline", self._lang())

    def get_hero_title(self, obj):
        return pick(obj, "hero_title", self._lang())

    def get_hero_subtitle(self, obj):
        return pick(obj, "hero_subtitle", self._lang())

    def get_address(self, obj):
        return pick(obj, "address", self._lang())

    def get_meta_title(self, obj):
        return pick(obj, "meta_title", self._lang())

    def get_meta_description(self, obj):
        return pick(obj, "meta_description", self._lang())

    def get_stats(self, obj):
        return {
            "guests_served": obj.guests_served,
            "tours_completed": obj.tours_completed,
            "years_experience": obj.years_experience,
            "average_rating": float(obj.average_rating),
        }

    def get_terms(self, obj):
        return lines(pick(obj, "terms_conditions", self._lang(), multiline=True))


class GuideSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()
    bio = serializers.SerializerMethodField()
    specialties = serializers.SerializerMethodField()
    languages = serializers.SerializerMethodField()
    certifications = serializers.SerializerMethodField()

    class Meta:
        model = Guide
        fields = [
            "id", "name", "role", "photo", "bio", "years_experience", "specialties",
            "languages", "license_number", "license_issuer", "certifications",
        ]

    def _lang(self):
        return get_lang(self.context)

    def get_role(self, obj):
        return pick(obj, "role", self._lang())

    def get_bio(self, obj):
        return pick(obj, "bio", self._lang())

    def get_specialties(self, obj):
        return csv(pick(obj, "specialties", self._lang()))

    def get_languages(self, obj):
        return csv(obj.languages)

    def get_certifications(self, obj):
        return lines(pick(obj, "certifications", self._lang(), multiline=True))


class ItinerarySerializer(serializers.ModelSerializer):
    title = serializers.SerializerMethodField()
    description = serializers.SerializerMethodField()

    class Meta:
        model = ItineraryDay
        fields = ["day_number", "title", "description"]

    def get_title(self, obj):
        return pick(obj, "title", get_lang(self.context))

    def get_description(self, obj):
        return pick(obj, "description", get_lang(self.context))


class PackageImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = PackageImage
        fields = ["id", "image", "caption"]


class PackageListSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    summary = serializers.SerializerMethodField()
    destination = serializers.SerializerMethodField()
    price_note = serializers.SerializerMethodField()
    category_label = serializers.SerializerMethodField()
    duration_label = serializers.SerializerMethodField()
    highlights = serializers.SerializerMethodField()

    class Meta:
        model = TourPackage
        fields = [
            "id", "slug", "name", "summary", "destination", "category", "category_label",
            "duration_days", "duration_nights", "duration_label", "price_from", "price_note",
            "cover_image", "highlights", "is_featured",
        ]

    def _lang(self):
        return get_lang(self.context)

    def get_name(self, obj):
        return pick(obj, "name", self._lang())

    def get_summary(self, obj):
        return pick(obj, "summary", self._lang())

    def get_destination(self, obj):
        return pick(obj, "destination", self._lang())

    def get_price_note(self, obj):
        return pick(obj, "price_note", self._lang())

    def get_category_label(self, obj):
        if self._lang() == "en":
            return CATEGORY_LABELS_EN.get(obj.category, obj.get_category_display())
        return obj.get_category_display()

    def get_duration_label(self, obj):
        return obj.duration_label_en if self._lang() == "en" else obj.duration_label

    def get_highlights(self, obj):
        return lines(pick(obj, "highlights", self._lang(), multiline=True))[:4]


class PackageDetailSerializer(PackageListSerializer):
    description = serializers.SerializerMethodField()
    itinerary = ItinerarySerializer(many=True, read_only=True)
    images = PackageImageSerializer(many=True, read_only=True)
    includes = serializers.SerializerMethodField()
    excludes = serializers.SerializerMethodField()
    reviews = serializers.SerializerMethodField()

    class Meta(PackageListSerializer.Meta):
        fields = PackageListSerializer.Meta.fields + [
            "description", "includes", "excludes", "itinerary", "images", "reviews",
        ]

    def get_description(self, obj):
        return pick(obj, "description", self._lang())

    def get_highlights(self, obj):  # detail: tampilkan semua highlight
        return lines(pick(obj, "highlights", self._lang(), multiline=True))

    def get_includes(self, obj):
        return lines(pick(obj, "includes", self._lang(), multiline=True))

    def get_excludes(self, obj):
        return lines(pick(obj, "excludes", self._lang(), multiline=True))

    def get_reviews(self, obj):
        qs = obj.testimonial_set.filter(is_published=True)
        return TestimonialSerializer(qs, many=True, context=self.context).data


class GalleryPhotoSerializer(serializers.ModelSerializer):
    caption = serializers.SerializerMethodField()
    category_id = serializers.IntegerField(source="category.id", read_only=True)
    category_slug = serializers.CharField(source="category.slug", read_only=True)
    category_name = serializers.SerializerMethodField()

    class Meta:
        model = GalleryPhoto
        fields = ["id", "image", "caption", "category_id", "category_slug", "category_name"]

    def get_caption(self, obj):
        return pick(obj, "caption", get_lang(self.context))

    def get_category_name(self, obj):
        return pick(obj.category, "name", get_lang(self.context))


class GalleryCategorySerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    photos = GalleryPhotoSerializer(many=True, read_only=True)

    class Meta:
        model = GalleryCategory
        fields = ["id", "name", "slug", "photos"]

    def get_name(self, obj):
        return pick(obj, "name", get_lang(self.context))


class TestimonialSerializer(serializers.ModelSerializer):
    origin = serializers.SerializerMethodField()
    quote = serializers.SerializerMethodField()
    source_label = serializers.SerializerMethodField()
    package_name = serializers.SerializerMethodField()

    class Meta:
        model = Testimonial
        fields = ["id", "guest_name", "origin", "source", "source_label", "rating", "quote", "package_name", "trip_date"]

    def _lang(self):
        return get_lang(self.context)

    def get_origin(self, obj):
        return pick(obj, "origin", self._lang())

    def get_quote(self, obj):
        return pick(obj, "quote", self._lang())

    def get_source_label(self, obj):
        if self._lang() == "en":
            return SOURCE_LABELS_EN.get(obj.source, obj.get_source_display())
        return obj.get_source_display()

    def get_package_name(self, obj):
        if not obj.package:
            return None
        return pick(obj.package, "name", self._lang())


class FAQSerializer(serializers.ModelSerializer):
    category_label = serializers.SerializerMethodField()
    question = serializers.SerializerMethodField()
    answer = serializers.SerializerMethodField()

    class Meta:
        model = FAQ
        fields = ["id", "category", "category_label", "question", "answer"]

    def _lang(self):
        return get_lang(self.context)

    def get_category_label(self, obj):
        if self._lang() == "en":
            return FAQ_CATEGORY_LABELS_EN.get(obj.category, obj.get_category_display())
        return obj.get_category_display()

    def get_question(self, obj):
        return pick(obj, "question", self._lang())

    def get_answer(self, obj):
        return pick(obj, "answer", self._lang())


class BlogPostSerializer(serializers.ModelSerializer):
    title = serializers.SerializerMethodField()
    excerpt = serializers.SerializerMethodField()
    content = serializers.SerializerMethodField()
    related_package_slug = serializers.CharField(source="related_package.slug", read_only=True, default="")
    related_package_name = serializers.SerializerMethodField()

    class Meta:
        model = BlogPost
        fields = [
            "id", "slug", "title", "excerpt", "content", "cover_image",
            "author_name", "destination_slug", "related_package_slug", "related_package_name",
            "published_at", "updated_at",
        ]

    def _lang(self):
        return get_lang(self.context)

    def get_title(self, obj):
        return pick(obj, "title", self._lang())

    def get_excerpt(self, obj):
        return pick(obj, "excerpt", self._lang())

    def get_content(self, obj):
        return pick(obj, "content", self._lang(), multiline=True)

    def get_related_package_name(self, obj):
        if not obj.related_package:
            return ""
        return pick(obj.related_package, "name", self._lang())


class InquirySerializer(serializers.ModelSerializer):
    package = serializers.SlugRelatedField(
        slug_field="slug", queryset=TourPackage.objects.filter(is_active=True), required=False, allow_null=True
    )
    # Honeypot: manusia tidak melihat field ini, bot biasanya mengisinya.
    website = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = Inquiry
        fields = ["name", "contact", "email", "package", "is_custom_trip", "travel_date", "group_size", "message", "website"]

    def validate_contact(self, value):
        digits = "".join(c for c in value if c.isdigit())
        if len(digits) < 8:
            raise serializers.ValidationError("Masukkan nomor WhatsApp/telepon yang valid.")
        return value.strip()

    def validate_message(self, value):
        if len(value) > 2000:
            raise serializers.ValidationError("Catatan terlalu panjang (maks. 2000 karakter).")
        if value.lower().count("http") > 2:
            raise serializers.ValidationError("Terlalu banyak tautan.")
        return value

    def validate_travel_date(self, value):
        from django.utils import timezone

        if value and value < timezone.localdate():
            raise serializers.ValidationError("Tanggal rencana tidak boleh di masa lalu.")
        return value
