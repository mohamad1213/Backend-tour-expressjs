"""Panel admin = CMS sederhana (FR-08): klien dapat mengubah harga, menambah
paket, dan mengunggah foto sendiri."""
from django.contrib import admin
from django.utils.html import format_html

from .models import (
    FAQ, BlogPost, Guide, GalleryCategory, GalleryPhoto, Inquiry, ItineraryDay, PackageImage,
    SiteSetting, Testimonial, TourPackage,
)
from .translator import populate_missing_translations


def thumb(field, size=56):
    def _thumb(self, obj):
        f = getattr(obj, field)
        if not f:
            return "-"
        return format_html('<img src="{}" style="height:{}px;border-radius:6px;object-fit:cover">', f.url, size)

    _thumb.short_description = "Foto"
    return _thumb


class AutoTranslateAdminMixin:
    def save_model(self, request, obj, form, change):
        super().save_model(request, obj, form, change)
        populate_missing_translations(obj, force=False, commit=True)

    def save_formset(self, request, form, formset, change):
        instances = formset.save()
        for inst in instances:
            populate_missing_translations(inst, force=False, commit=True)


@admin.register(SiteSetting)
class SiteSettingAdmin(AutoTranslateAdminMixin, admin.ModelAdmin):
    fieldsets = (
        ("Brand & Hero (Indonesia)", {"fields": ("brand_name", "tagline", "hero_title", "hero_subtitle", "hero_image")}),
        ("Brand & Hero (English)", {"classes": ("collapse",), "fields": ("tagline_en", "hero_title_en", "hero_subtitle_en")}),
        ("Kontak & Media Sosial", {"fields": ("whatsapp_number", "contact_email", "address", "address_en", "facebook_url", "facebook_page_name", "instagram_url", "tripadvisor_url", "google_review_url")}),
        ("Statistik (Social Proof)", {"fields": ("guests_served", "tours_completed", "years_experience", "average_rating")}),
        ("Syarat & Ketentuan", {"fields": ("terms_conditions", "terms_conditions_en")}),
        ("SEO & Analytics", {"classes": ("collapse",), "fields": ("meta_title", "meta_title_en", "meta_description", "meta_description_en", "og_image", "google_analytics_id")}),
    )

    def has_add_permission(self, request):
        return not SiteSetting.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False

    def changelist_view(self, request, extra_context=None):
        from django.shortcuts import redirect

        obj = SiteSetting.load()
        return redirect("admin:tours_sitesetting_change", obj.pk)


@admin.register(Guide)
class GuideAdmin(AutoTranslateAdminMixin, admin.ModelAdmin):
    list_display = ("avatar", "name", "role", "years_experience", "license_number", "order", "is_active")
    list_display_links = ("avatar", "name")
    list_editable = ("order", "is_active")
    avatar = thumb("photo", 44)


class ItineraryInline(admin.TabularInline):
    model = ItineraryDay
    extra = 1


class PackageImageInline(admin.TabularInline):
    model = PackageImage
    extra = 1


@admin.register(TourPackage)
class TourPackageAdmin(AutoTranslateAdminMixin, admin.ModelAdmin):
    list_display = ("cover", "name", "category", "destination", "duration_label", "price_from", "is_featured", "is_active", "order")
    list_display_links = ("cover", "name")
    list_editable = ("price_from", "is_featured", "is_active", "order")
    list_filter = ("category", "is_featured", "is_active")
    search_fields = ("name", "name_en", "destination", "destination_en")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ItineraryInline, PackageImageInline]
    cover = thumb("cover_image")


class GalleryPhotoInline(admin.TabularInline):
    model = GalleryPhoto
    extra = 3


@admin.register(GalleryCategory)
class GalleryCategoryAdmin(AutoTranslateAdminMixin, admin.ModelAdmin):
    list_display = ("name", "name_en", "order")
    list_editable = ("order",)
    inlines = [GalleryPhotoInline]


@admin.register(GalleryPhoto)
class GalleryPhotoAdmin(AutoTranslateAdminMixin, admin.ModelAdmin):
    list_display = ("preview", "caption", "caption_en", "category", "order")
    list_editable = ("order",)
    list_filter = ("category",)
    preview = thumb("image")


@admin.register(Testimonial)
class TestimonialAdmin(AutoTranslateAdminMixin, admin.ModelAdmin):
    list_display = ("guest_name", "origin", "source", "rating", "is_published", "order")
    list_editable = ("is_published", "order")
    list_filter = ("source", "is_published")


@admin.register(FAQ)
class FAQAdmin(AutoTranslateAdminMixin, admin.ModelAdmin):
    list_display = ("question", "category", "order", "is_published")
    list_editable = ("order", "is_published")
    list_filter = ("category",)


@admin.register(BlogPost)
class BlogPostAdmin(AutoTranslateAdminMixin, admin.ModelAdmin):
    list_display = ("cover", "title", "destination_slug", "published_at", "is_published")
    list_display_links = ("cover", "title")
    list_editable = ("is_published",)
    prepopulated_fields = {"slug": ("title",)}
    search_fields = ("title", "title_en", "excerpt")
    cover = thumb("cover_image")


@admin.register(Inquiry)
class InquiryAdmin(admin.ModelAdmin):
    list_display = ("created_at", "name", "contact", "package", "is_custom_trip", "travel_date", "group_size", "status")
    list_editable = ("status",)
    list_filter = ("status", "is_custom_trip", "package")
    search_fields = ("name", "contact", "email", "message")
    date_hierarchy = "created_at"
    readonly_fields = ("created_at",)
