from decimal import Decimal

from django.core.validators import MaxValueValidator, MinValueValidator, RegexValidator
from django.db import models
from django.utils.text import slugify

from .imaging import OptimizedImageMixin

digits_only = RegexValidator(r"^\d{8,16}$", "Hanya angka, format internasional tanpa +, contoh: 6281234567890")


def lines(text):
    """Pecah teks multi-baris (satu item per baris) menjadi list."""
    return [ln.strip(" -•\t") for ln in (text or "").splitlines() if ln.strip()]


def csv(text):
    return [p.strip() for p in (text or "").split(",") if p.strip()]


# --------------------------------------------------------------------------
# Pengaturan situs (singleton) - FR-01, FR-05 (statistik), FR-06, FR-07, SEO
# --------------------------------------------------------------------------
class SiteSetting(OptimizedImageMixin, models.Model):
    image_fields = ("hero_image", "og_image")

    brand_name = models.CharField("Nama brand", max_length=100, default="Rudi Tour Guide Borneo")
    tagline = models.CharField("Tagline (ID)", max_length=160, default="Jelajahi keindahan Borneo Kalimantan bersama pemandu lokal terpercaya")
    tagline_en = models.CharField("Tagline (EN)", max_length=160, blank=True)
    hero_title = models.CharField("Judul hero (ID)", max_length=160, default="Petualangan tak terlupakan di Borneo dimulai di sini")
    hero_title_en = models.CharField("Judul hero (EN)", max_length=160, blank=True)
    hero_subtitle = models.TextField("Subjudul hero (ID)", blank=True)
    hero_subtitle_en = models.TextField("Subjudul hero (EN)", blank=True)
    hero_image = models.ImageField("Foto hero", upload_to="site/", blank=True)

    whatsapp_number = models.CharField(
        "Nomor WhatsApp", max_length=16, validators=[digits_only], default="6280000000000",
        help_text="Format internasional tanpa + atau spasi. Contoh: 6281234567890",
    )
    contact_email = models.EmailField("Email penerima inquiry", blank=True)
    address = models.CharField("Alamat / wilayah operasi (ID)", max_length=200, blank=True)
    address_en = models.CharField("Alamat / wilayah operasi (EN)", max_length=200, blank=True)
    facebook_url = models.URLField("URL Halaman / Profil Facebook", blank=True, help_text="Contoh: https://www.facebook.com/namahalaman")
    facebook_page_name = models.CharField("Nama tampilan Facebook", max_length=120, blank=True, help_text="Contoh: Rudi Borneo Tour")
    instagram_url = models.URLField(blank=True)
    tripadvisor_url = models.URLField(blank=True)
    google_review_url = models.URLField(blank=True)

    # Statistik social proof (FR-05)
    guests_served = models.PositiveIntegerField("Jumlah tamu dilayani", default=0)
    tours_completed = models.PositiveIntegerField("Jumlah tur selesai", default=0)
    years_experience = models.PositiveIntegerField("Tahun pengalaman", default=0)
    average_rating = models.DecimalField(
        "Rating rata-rata", max_digits=2, decimal_places=1, default=Decimal("5.0"),
        validators=[MinValueValidator(Decimal("1.0")), MaxValueValidator(Decimal("5.0"))],
    )

    terms_conditions = models.TextField("Syarat & ketentuan (ID)", blank=True, help_text="Satu butir per baris.")
    terms_conditions_en = models.TextField("Syarat & ketentuan (EN)", blank=True, help_text="Satu butir per baris dalam bahasa Inggris.")

    # SEO dasar
    meta_title = models.CharField("Meta title (ID)", max_length=70, blank=True)
    meta_title_en = models.CharField("Meta title (EN)", max_length=70, blank=True)
    meta_description = models.CharField("Meta description (ID)", max_length=170, blank=True)
    meta_description_en = models.CharField("Meta description (EN)", max_length=170, blank=True)
    og_image = models.ImageField("Gambar Open Graph", upload_to="site/", blank=True)
    google_analytics_id = models.CharField("Google Analytics ID", max_length=30, blank=True, help_text="Contoh: G-XXXXXXXXXX")

    class Meta:
        verbose_name = "Pengaturan situs"
        verbose_name_plural = "Pengaturan situs"

    def __str__(self):
        return self.brand_name

    def save(self, *args, **kwargs):
        self.pk = 1  # singleton
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        pass

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


# --------------------------------------------------------------------------
# FR-02 Profil Tour Guide / Tim
# --------------------------------------------------------------------------
class Guide(OptimizedImageMixin, models.Model):
    image_fields = ("photo",)

    name = models.CharField(max_length=100)
    role = models.CharField("Jabatan (ID)", max_length=100, default="Tour Guide")
    role_en = models.CharField("Jabatan (EN)", max_length=100, blank=True)
    photo = models.ImageField(upload_to="guides/", blank=True)
    bio = models.TextField("Bio (ID)")
    bio_en = models.TextField("Bio (EN)", blank=True)
    years_experience = models.PositiveIntegerField("Pengalaman (tahun)", default=0)
    specialties = models.CharField("Keahlian (ID)", max_length=250, blank=True, help_text="Pisahkan dengan koma: Trekking, Culture, Culinary")
    specialties_en = models.CharField("Keahlian (EN)", max_length=250, blank=True)
    languages = models.CharField("Bahasa", max_length=200, blank=True, help_text="Pisahkan dengan koma: Indonesia, English, 日本語")
    license_number = models.CharField("Nomor lisensi / sertifikasi", max_length=100, blank=True)
    license_issuer = models.CharField("Penerbit lisensi", max_length=150, blank=True, help_text="Contoh: HPI / Kemenparekraf")
    certifications = models.TextField("Sertifikasi lain (ID)", blank=True, help_text="Satu per baris.")
    certifications_en = models.TextField("Sertifikasi lain (EN)", blank=True, help_text="Satu per baris dalam bahasa Inggris.")
    order = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField("Tampilkan", default=True)

    class Meta:
        ordering = ["order", "id"]
        verbose_name = "Tour guide"
        verbose_name_plural = "Tour guide / tim"

    def __str__(self):
        return self.name


# --------------------------------------------------------------------------
# FR-03 Katalog Paket & Itinerary
# --------------------------------------------------------------------------
class TourPackage(OptimizedImageMixin, models.Model):
    image_fields = ("cover_image",)

    class Category(models.TextChoices):
        TREKKING = "trekking", "Trekking & Petualangan"
        CULTURE = "culture", "Budaya & Sejarah"
        CULINARY = "culinary", "Kuliner"
        NATURE = "nature", "Alam & Pantai"
        CITY = "city", "City Tour"
        OTHER = "other", "Lainnya"

    name = models.CharField("Nama paket (ID)", max_length=150)
    name_en = models.CharField("Nama paket (EN)", max_length=150, blank=True)
    slug = models.SlugField(max_length=170, unique=True, blank=True, help_text="Otomatis dari nama jika dikosongkan.")
    category = models.CharField(max_length=20, choices=Category.choices, default=Category.NATURE)
    destination = models.CharField("Destinasi utama (ID)", max_length=150)
    destination_en = models.CharField("Destinasi utama (EN)", max_length=150, blank=True)
    summary = models.CharField("Ringkasan singkat (ID)", max_length=220)
    summary_en = models.CharField("Ringkasan singkat (EN)", max_length=220, blank=True)
    description = models.TextField("Deskripsi lengkap (ID)", blank=True)
    description_en = models.TextField("Deskripsi lengkap (EN)", blank=True)
    duration_days = models.PositiveIntegerField("Durasi (hari)", default=1, validators=[MinValueValidator(1)])
    duration_nights = models.PositiveIntegerField("Durasi (malam)", default=0)
    price_from = models.DecimalField("Harga mulai (Rp)", max_digits=12, decimal_places=0, help_text="Estimasi harga per orang.")
    price_note = models.CharField("Catatan harga (ID)", max_length=120, blank=True, default="per orang, min. 2 peserta")
    price_note_en = models.CharField("Catatan harga (EN)", max_length=120, blank=True)
    cover_image = models.ImageField(upload_to="packages/", blank=True)
    highlights = models.TextField("Highlights (ID)", help_text="Satu highlight per baris.", blank=True)
    highlights_en = models.TextField("Highlights (EN)", help_text="Satu highlight per baris (EN).", blank=True)
    includes = models.TextField("Termasuk (ID)", help_text="Satu per baris.", blank=True)
    includes_en = models.TextField("Termasuk (EN)", help_text="Satu per baris (EN).", blank=True)
    excludes = models.TextField("Tidak termasuk (ID)", help_text="Satu per baris.", blank=True)
    excludes_en = models.TextField("Tidak termasuk (EN)", help_text="Satu per baris (EN).", blank=True)
    is_featured = models.BooleanField("Tampilkan di beranda", default=False)
    is_active = models.BooleanField("Tampilkan", default=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "-created_at"]
        verbose_name = "Paket wisata"
        verbose_name_plural = "Paket wisata"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)[:160] or "paket"
            slug, n = base, 2
            while TourPackage.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug, n = f"{base}-{n}", n + 1
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def duration_label(self):
        if self.duration_days <= 1 and not self.duration_nights:
            return "1 Hari"
        if self.duration_nights:
            return f"{self.duration_days} Hari {self.duration_nights} Malam"
        return f"{self.duration_days} Hari"

    @property
    def duration_label_en(self):
        if self.duration_days <= 1 and not self.duration_nights:
            return "1 Day"
        d_unit = "Day" if self.duration_days == 1 else "Days"
        n_unit = "Night" if self.duration_nights == 1 else "Nights"
        if self.duration_nights:
            return f"{self.duration_days} {d_unit} {self.duration_nights} {n_unit}"
        return f"{self.duration_days} {d_unit}"


class ItineraryDay(models.Model):
    package = models.ForeignKey(TourPackage, related_name="itinerary", on_delete=models.CASCADE)
    day_number = models.PositiveIntegerField("Hari ke-", default=1)
    title = models.CharField("Judul (ID)", max_length=150)
    title_en = models.CharField("Judul (EN)", max_length=150, blank=True)
    description = models.TextField("Deskripsi (ID)")
    description_en = models.TextField("Deskripsi (EN)", blank=True)

    class Meta:
        ordering = ["day_number", "id"]
        verbose_name = "Itinerary"
        verbose_name_plural = "Itinerary per hari"

    def __str__(self):
        return f"{self.package.name} - Hari {self.day_number}"


class PackageImage(OptimizedImageMixin, models.Model):
    image_fields = ("image",)

    package = models.ForeignKey(TourPackage, related_name="images", on_delete=models.CASCADE)
    image = models.ImageField(upload_to="packages/")
    caption = models.CharField(max_length=150, blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "id"]
        verbose_name = "Foto paket"
        verbose_name_plural = "Foto tambahan paket"


# --------------------------------------------------------------------------
# FR-04 Galeri dokumentasi
# --------------------------------------------------------------------------
class GalleryCategory(models.Model):
    name = models.CharField("Nama kategori / destinasi (ID)", max_length=100)
    name_en = models.CharField("Nama kategori / destinasi (EN)", max_length=100, blank=True)
    slug = models.SlugField(unique=True, blank=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "name"]
        verbose_name = "Kategori galeri"
        verbose_name_plural = "Kategori galeri"

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)[:45] or "kategori"
            slug, n = base, 2
            while GalleryCategory.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug, n = f"{base}-{n}", n + 1
            self.slug = slug
        super().save(*args, **kwargs)


class GalleryPhoto(OptimizedImageMixin, models.Model):
    image_fields = ("image",)

    category = models.ForeignKey(GalleryCategory, related_name="photos", on_delete=models.CASCADE)
    image = models.ImageField(upload_to="gallery/")
    caption = models.CharField("Keterangan (ID)", max_length=160, blank=True)
    caption_en = models.CharField("Keterangan (EN)", max_length=160, blank=True)
    order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "-created_at"]
        verbose_name = "Foto galeri"
        verbose_name_plural = "Foto galeri"

    def __str__(self):
        return self.caption or f"Foto #{self.pk}"


# --------------------------------------------------------------------------
# FR-05 Testimoni
# --------------------------------------------------------------------------
class Testimonial(models.Model):
    class Source(models.TextChoices):
        GOOGLE = "google", "Google Review"
        TRIPADVISOR = "tripadvisor", "TripAdvisor"
        WHATSAPP = "whatsapp", "WhatsApp"
        OTHER = "other", "Lainnya"

    guest_name = models.CharField("Nama tamu", max_length=100)
    origin = models.CharField("Asal (ID)", max_length=100, blank=True, help_text="Contoh: Jakarta / Belanda")
    origin_en = models.CharField("Asal (EN)", max_length=100, blank=True)
    source = models.CharField(max_length=20, choices=Source.choices, default=Source.GOOGLE)
    rating = models.PositiveSmallIntegerField(default=5, validators=[MinValueValidator(1), MaxValueValidator(5)])
    quote = models.TextField("Isi testimoni (ID)")
    quote_en = models.TextField("Isi testimoni (EN)", blank=True)
    package = models.ForeignKey(TourPackage, null=True, blank=True, on_delete=models.SET_NULL, verbose_name="Paket diikuti")
    trip_date = models.DateField("Tanggal trip", null=True, blank=True)
    is_published = models.BooleanField("Tampilkan", default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "-id"]
        verbose_name = "Testimoni"
        verbose_name_plural = "Testimoni"

    def __str__(self):
        return f"{self.guest_name} ({self.get_source_display()})"


# --------------------------------------------------------------------------
# FR-07 FAQ
# --------------------------------------------------------------------------
class FAQ(models.Model):
    class Category(models.TextChoices):
        POLICY = "policy", "Pembatalan & Reschedule"
        PAYMENT = "payment", "Pembayaran & DP"
        PACKING = "packing", "Perlengkapan Pribadi"
        GENERAL = "general", "Umum"

    category = models.CharField(max_length=20, choices=Category.choices, default=Category.GENERAL)
    question = models.CharField("Pertanyaan (ID)", max_length=250)
    question_en = models.CharField("Pertanyaan (EN)", max_length=250, blank=True)
    answer = models.TextField("Jawaban (ID)")
    answer_en = models.TextField("Jawaban (EN)", blank=True)
    order = models.PositiveIntegerField(default=0)
    is_published = models.BooleanField("Tampilkan", default=True)

    class Meta:
        ordering = ["category", "order", "id"]
        verbose_name = "FAQ"
        verbose_name_plural = "FAQ"

    def __str__(self):
        return self.question


# --------------------------------------------------------------------------
# FR-06 Inquiry / custom trip
# --------------------------------------------------------------------------
class Inquiry(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "Baru"
        CONTACTED = "contacted", "Sudah dihubungi"
        CLOSED = "closed", "Selesai"

    name = models.CharField("Nama", max_length=100)
    contact = models.CharField("No. WhatsApp / telepon", max_length=40)
    email = models.EmailField(blank=True)
    package = models.ForeignKey(TourPackage, null=True, blank=True, on_delete=models.SET_NULL, verbose_name="Paket")
    is_custom_trip = models.BooleanField("Custom trip", default=False)
    travel_date = models.DateField("Rencana tanggal", null=True, blank=True)
    group_size = models.PositiveIntegerField("Jumlah peserta", default=1, validators=[MinValueValidator(1), MaxValueValidator(500)])
    message = models.TextField("Catatan", blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.NEW)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Inquiry masuk"
        verbose_name_plural = "Inquiry masuk"

    def __str__(self):
        return f"{self.name} - {self.created_at:%d/%m/%Y}"


# --------------------------------------------------------------------------
# Blog & Panduan Wisata Borneo (SEO)
# --------------------------------------------------------------------------
class BlogPost(OptimizedImageMixin, models.Model):
    image_fields = ("cover_image",)

    title = models.CharField("Judul (ID)", max_length=180)
    title_en = models.CharField("Judul (EN)", max_length=180, blank=True)
    slug = models.SlugField(max_length=200, unique=True, blank=True)
    excerpt = models.CharField("Ringkasan (ID)", max_length=260)
    excerpt_en = models.CharField("Ringkasan (EN)", max_length=260, blank=True)
    content = models.TextField("Isi artikel (ID)", help_text="Pisahkan paragraf dengan baris kosong.")
    content_en = models.TextField("Isi artikel (EN)", blank=True)
    cover_image = models.ImageField(upload_to="blog/", blank=True)
    author_name = models.CharField("Penulis", max_length=100, default="Rudi Borneo")
    destination_slug = models.SlugField("Slug destinasi terkait", max_length=100, blank=True)
    related_package = models.ForeignKey(
        TourPackage, null=True, blank=True, on_delete=models.SET_NULL, verbose_name="Paket terkait"
    )
    published_at = models.DateField("Tanggal terbit", auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_published = models.BooleanField("Terbitkan", default=True)

    class Meta:
        ordering = ["-published_at", "-id"]
        verbose_name = "Artikel blog"
        verbose_name_plural = "Artikel blog"

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.title)[:180] or "artikel"
            slug, n = base, 2
            while BlogPost.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug, n = f"{base}-{n}", n + 1
            self.slug = slug
        super().save(*args, **kwargs)
