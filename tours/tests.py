from datetime import date, timedelta
from io import BytesIO

from django.contrib.auth.models import User
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from .models import (
    FAQ, GalleryCategory, GalleryPhoto, Guide, Inquiry,
    ItineraryDay, SiteSetting, TourPackage, lines,
)


def make_test_image(name="sample.png"):
    buf = BytesIO()
    Image.new("RGB", (40, 40), color=(30, 90, 60)).save(buf, format="PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


@override_settings(SECURE_SSL_REDIRECT=False)
class ApiTests(APITestCase):
    def setUp(self):
        self.site = SiteSetting.load()
        self.site.facebook_url = "https://www.facebook.com/rudie.hartono.2025"
        self.site.facebook_page_name = "Rudi Borneo Tour"
        self.site.hero_title = "Jelajahi Borneo"
        self.site.hero_title_en = "Explore Borneo"
        self.site.save()

        self.pkg = TourPackage.objects.create(
            name="Tanjung Puting 3D2N",
            name_en="Tanjung Puting Orangutan 3D2N",
            category="nature",
            destination="Kalimantan Tengah",
            destination_en="Central Kalimantan",
            summary="Wisata sungai melihat orangutan",
            summary_en="River cruise to see wild orangutans",
            duration_days=3,
            duration_nights=2,
            price_from=3500000,
            highlights="Klotok\nCamp Leakey",
            includes="- Guide\n- Meals",
            is_featured=True,
        )
        ItineraryDay.objects.create(
            package=self.pkg,
            day_number=1,
            title="Kumai ke Tanjung Harapan",
            title_en="Kumai to Tanjung Harapan",
            description="Naik klotok",
            description_en="Board klotok boat",
        )
        self.guide = Guide.objects.create(
            name="Rudi",
            role="Pemandu Utama",
            role_en="Lead Guide",
            bio="Berpengalaman di Borneo",
            bio_en="Experienced in Borneo",
            years_experience=8,
            languages="Indonesia, English",
            license_number="HPI-01",
            license_issuer="HPI",
        )
        self.cat = GalleryCategory.objects.create(name="Tanjung Puting", name_en="Tanjung Puting")
        self.photo = GalleryPhoto.objects.create(
            category=self.cat,
            image=make_test_image(),
            caption="Sungai Sekonyer",
            caption_en="Sekonyer River",
        )
        self.faq = FAQ.objects.create(
            category="payment",
            question="Bagaimana bayar DP?",
            question_en="How to pay deposit?",
            answer="DP 50% transfer bank.",
            answer_en="50% deposit via bank transfer.",
        )

    def test_lines_helper(self):
        self.assertEqual(lines("- a\n\n• b\n c "), ["a", "b", "c"])

    def test_slug_is_generated_and_unique(self):
        other = TourPackage.objects.create(name="Tanjung Puting 3D2N", destination="Borneo", summary="x", price_from=1)
        self.assertEqual(self.pkg.slug, "tanjung-puting-3d2n")
        self.assertEqual(other.slug, "tanjung-puting-3d2n-2")

    def test_bilingual_site_and_packages(self):
        id_site = self.client.get("/api/site/?lang=id").json()
        en_site = self.client.get("/api/site/?lang=en").json()
        self.assertEqual(id_site["hero_title"], "Jelajahi Borneo")
        self.assertEqual(en_site["hero_title"], "Explore Borneo")
        self.assertEqual(en_site["facebook_url"], "https://www.facebook.com/rudie.hartono.2025")

        en_pkg = self.client.get("/api/packages/?lang=en").json()[0]
        self.assertEqual(en_pkg["name"], "Tanjung Puting Orangutan 3D2N")
        self.assertEqual(en_pkg["duration_label"], "3 Days 2 Nights")
        self.assertEqual(en_pkg["category_label"], "Nature & Wildlife")

        detail_en = self.client.get(f"/api/packages/{self.pkg.slug}/?lang=en").json()
        self.assertEqual(detail_en["itinerary"][0]["title"], "Kumai to Tanjung Harapan")

    def test_home_includes_gallery_categories_and_photos(self):
        r = self.client.get("/api/home/?lang=en")
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual(len(body["gallery_categories"]), 1)
        self.assertEqual(body["gallery_preview"][0]["caption"], "Sekonyer River")
        self.assertEqual(body["gallery_preview"][0]["category_slug"], "tanjung-puting")

    def test_inactive_package_hidden(self):
        TourPackage.objects.filter(pk=self.pkg.pk).update(is_active=False)
        self.assertEqual(self.client.get("/api/packages/").json(), [])

    def test_chatbot_answers_website_topics(self):
        r_pkg = self.client.post("/api/chat/", {"message": "Berapa harga Tanjung Puting?", "lang": "id"}, format="json")
        self.assertEqual(r_pkg.status_code, 200)
        self.assertIn("3.500.000", r_pkg.json()["reply"])

        r_fb = self.client.post("/api/chat/", {"message": "Where is your Facebook?", "lang": "en"}, format="json")
        self.assertEqual(r_fb.status_code, 200)
        self.assertIn("facebook.com/rudie.hartono.2025", r_fb.json()["reply"])

        r_faq = self.client.post("/api/chat/", {"message": "How to pay deposit?", "lang": "en"}, format="json")
        self.assertEqual(r_faq.status_code, 200)
        self.assertIn("50% deposit", r_faq.json()["reply"])

    def test_manage_crud_requires_auth_and_works(self):
        unauth = self.client.get("/api/manage/overview/")
        self.assertIn(unauth.status_code, (401, 403))

        User.objects.create_user(username="staff", password="secret-password", is_staff=True)
        login = self.client.post("/api/manage/login/", {"username": "staff", "password": "secret-password"}, format="json")
        self.assertEqual(login.status_code, 200)
        token = login.json()["token"]
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"}

        ov = self.client.get("/api/manage/overview/", **headers)
        self.assertEqual(ov.status_code, 200)
        self.assertEqual(ov.json()["counts"]["packages"], 1)

        created = self.client.post(
            "/api/manage/packages/",
            {
                "name": "Loksado Rafting",
                "name_en": "Loksado Bamboo Rafting",
                "destination": "Kalimantan Selatan",
                "summary": "Arung jeram bambu",
                "price_from": 1500000,
                "itinerary_data": '[{"day_number": 1, "title": "Meratus", "description": "Rafting"}]',
            },
            format="json",
            **headers,
        )
        self.assertEqual(created.status_code, 201)
        new_id = created.json()["id"]
        self.assertEqual(len(created.json()["itinerary"]), 1)

        patched = self.client.patch(f"/api/manage/packages/{new_id}/", {"price_from": 1600000}, format="json", **headers)
        self.assertEqual(patched.status_code, 200)
        self.assertEqual(patched.json()["price_from"], "1600000")

        # Auto-translate endpoint & auto-populate on save
        tr_res = self.client.post(
            "/api/manage/translate/",
            {"items": [{"key": "destination_en", "text": "Kalimantan Tengah", "multiline": False}]},
            format="json",
            **headers,
        )
        self.assertEqual(tr_res.status_code, 200)
        self.assertEqual(tr_res.json()["translations"]["destination_en"], "Central Kalimantan")

        deleted = self.client.delete(f"/api/manage/packages/{new_id}/", **headers)
        self.assertEqual(deleted.status_code, 204)

        # Blog CRUD
        post_created = self.client.post(
            "/api/manage/posts/",
            {
                "title": "Panduan Wisata Borneo",
                "excerpt": "Tips perjalanan",
                "content": "Isi artikel panduan.",
                "destination_slug": "tanjung-puting",
            },
            format="json",
            **headers,
        )
        self.assertEqual(post_created.status_code, 201)
        post_id = post_created.json()["id"]
        self.assertEqual(self.client.get("/api/posts/").status_code, 200)
        self.assertEqual(self.client.delete(f"/api/manage/posts/{post_id}/", **headers).status_code, 204)

        # Image upload on SiteSetting & TourPackage
        site_img = self.client.patch(
            "/api/manage/site/",
            {"hero_image": make_test_image("hero.png")},
            format="multipart",
            **headers,
        )
        self.assertEqual(site_img.status_code, 200)
        self.assertIn(".webp", site_img.json()["hero_image"])

    def test_lazy_auto_translate_for_existing_untranslated_content(self):
        untranslated = TourPackage.objects.create(
            name="Wisata Sungai",
            destination="Kalimantan Tengah",
            summary="Wisata Alam",
            price_from=1200000,
            price_note="per orang, min. 2 peserta",
            includes="Guide berlisensi\nTiket masuk",
        )
        r = self.client.get(f"/api/packages/{untranslated.slug}/?lang=en")
        self.assertEqual(r.status_code, 200)
        data = r.json()
        self.assertEqual(data["destination"], "Central Kalimantan")
        self.assertEqual(data["price_note"], "per person, min. 2 guests")
        self.assertEqual(data["includes"], ["Licensed guide", "Entrance tickets"])
        untranslated.refresh_from_db()
        self.assertEqual(untranslated.destination_en, "Central Kalimantan")

    @override_settings(INQUIRY_NOTIFY_EMAIL=["owner@example.com"])
    def test_inquiry_created_and_email_sent(self):
        payload = {
            "name": "Budi", "contact": "081234567890", "package": self.pkg.slug,
            "travel_date": (date.today() + timedelta(days=10)).isoformat(), "group_size": 3,
        }
        with self.captureOnCommitCallbacks(execute=True):
            r = self.client.post("/api/inquiries/", payload, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(Inquiry.objects.count(), 1)
        self.assertEqual(len(mail.outbox), 1)

    def test_honeypot_is_silently_dropped(self):
        r = self.client.post("/api/inquiries/", {"name": "Bot", "contact": "081234567890", "website": "http://spam"}, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(Inquiry.objects.count(), 0)

    def test_inquiry_validation(self):
        r = self.client.post("/api/inquiries/", {"name": "X", "contact": "12"}, format="json")
        self.assertEqual(r.status_code, 400)
        self.assertIn("contact", r.json())
