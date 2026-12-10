import json

from rest_framework import serializers

from .models import (
    FAQ, BlogPost, Guide, GalleryCategory, GalleryPhoto, Inquiry, ItineraryDay,
    SiteSetting, Testimonial, TourPackage,
)


class SiteSettingManageSerializer(serializers.ModelSerializer):
    class Meta:
        model = SiteSetting
        fields = "__all__"


class ItineraryDayManageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ItineraryDay
        fields = ["id", "day_number", "title", "title_en", "description", "description_en"]


class TourPackageManageSerializer(serializers.ModelSerializer):
    itinerary = ItineraryDayManageSerializer(many=True, read_only=True)
    itinerary_data = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = TourPackage
        fields = [
            "id", "name", "name_en", "slug", "category",
            "destination", "destination_en", "summary", "summary_en",
            "description", "description_en", "duration_days", "duration_nights",
            "price_from", "price_note", "price_note_en", "cover_image",
            "highlights", "highlights_en", "includes", "includes_en",
            "excludes", "excludes_en", "is_featured", "is_active", "order",
            "itinerary", "itinerary_data",
        ]

    def _sync_itinerary(self, package, raw):
        if raw is None or raw == "":
            return
        try:
            items = json.loads(raw) if isinstance(raw, str) else raw
        except (TypeError, ValueError) as exc:
            raise serializers.ValidationError({"itinerary_data": "Format itinerary tidak valid."}) from exc
        if not isinstance(items, list):
            raise serializers.ValidationError({"itinerary_data": "Itinerary harus berupa list."})
        package.itinerary.all().delete()
        rows = []
        for idx, item in enumerate(items, start=1):
            title = (item.get("title") or "").strip()
            desc = (item.get("description") or "").strip()
            if not title and not desc:
                continue
            rows.append(
                ItineraryDay(
                    package=package,
                    day_number=max(1, int(item.get("day_number") or idx)),
                    title=title or f"Hari {idx}",
                    title_en=(item.get("title_en") or "").strip(),
                    description=desc or title,
                    description_en=(item.get("description_en") or "").strip(),
                )
            )
        if rows:
            ItineraryDay.objects.bulk_create(rows)

    def create(self, validated_data):
        raw = validated_data.pop("itinerary_data", None)
        pkg = super().create(validated_data)
        self._sync_itinerary(pkg, raw)
        return pkg

    def update(self, instance, validated_data):
        raw = validated_data.pop("itinerary_data", None)
        pkg = super().update(instance, validated_data)
        self._sync_itinerary(pkg, raw)
        return pkg


class GuideManageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Guide
        fields = "__all__"


class GalleryCategoryManageSerializer(serializers.ModelSerializer):
    photo_count = serializers.IntegerField(source="photos.count", read_only=True)

    class Meta:
        model = GalleryCategory
        fields = ["id", "name", "name_en", "slug", "order", "photo_count"]


class GalleryPhotoManageSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)

    class Meta:
        model = GalleryPhoto
        fields = ["id", "category", "category_name", "image", "caption", "caption_en", "order", "created_at"]


class TestimonialManageSerializer(serializers.ModelSerializer):
    package_name = serializers.CharField(source="package.name", read_only=True, default="")

    class Meta:
        model = Testimonial
        fields = [
            "id", "guest_name", "origin", "origin_en", "source", "rating",
            "quote", "quote_en", "package", "package_name", "trip_date",
            "is_published", "order",
        ]


class FAQManageSerializer(serializers.ModelSerializer):
    class Meta:
        model = FAQ
        fields = ["id", "category", "question", "question_en", "answer", "answer_en", "order", "is_published"]


class InquiryManageSerializer(serializers.ModelSerializer):
    package_name = serializers.CharField(source="package.name", read_only=True, default="")

    class Meta:
        model = Inquiry
        fields = [
            "id", "name", "contact", "email", "package", "package_name",
            "is_custom_trip", "travel_date", "group_size", "message", "status", "created_at",
        ]
        read_only_fields = ["created_at"]


class BlogPostManageSerializer(serializers.ModelSerializer):
    related_package_name = serializers.CharField(source="related_package.name", read_only=True, default="")

    class Meta:
        model = BlogPost
        fields = [
            "id", "title", "title_en", "slug", "excerpt", "excerpt_en",
            "content", "content_en", "cover_image", "author_name",
            "destination_slug", "related_package", "related_package_name",
            "published_at", "updated_at", "is_published",
        ]
        read_only_fields = ["published_at", "updated_at"]
