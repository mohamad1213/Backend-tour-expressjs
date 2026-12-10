"""Isi data contoh bertema Borneo Kalimantan agar website langsung terlihat lengkap saat development.

    python manage.py seed_demo

Aman dijalankan berulang (idempotent). Semua teks/harga hanyalah CONTOH -
ganti lewat panel /kelola atau /admin/ dengan data asli klien.
"""
from decimal import Decimal

from django.core.management.base import BaseCommand

from tours.models import (
    FAQ, Guide, GalleryCategory, ItineraryDay, SiteSetting, Testimonial, TourPackage,
)

PACKAGES = [
    dict(
        name="Tanjung Puting Orangutan Houseboat 3D2N",
        name_en="Tanjung Puting Orangutan Houseboat 3D2N",
        category="nature",
        destination="Pangkalan Bun, Kalimantan Tengah",
        destination_en="Pangkalan Bun, Central Kalimantan",
        summary="Menyusuri Sungai Sekonyer dengan klotok tradisional untuk melihat orangutan liar di habitat aslinya.",
        summary_en="Cruise along the Sekonyer River aboard a traditional klotok boat to meet wild orangutans in their rainforest home.",
        description="Ekspedisi sungai terbaik di Borneo menuju Tanjung Harapan, Pondok Tanggui, dan Camp Leakey dengan akomodasi klotok nyaman dan juru masak lokal.",
        description_en="An unforgettable river expedition to Tanjung Harapan, Pondok Tanggui, and Camp Leakey with a comfortable klotok houseboat and onboard local chef.",
        duration_days=3,
        duration_nights=2,
        price_from=3950000,
        price_note="per orang, min. 2 peserta",
        price_note_en="per person, min. 2 guests",
        is_featured=True,
        highlights="Menginap di klotok Sungai Sekonyer\nFeeding Orangutan di Camp Leakey\nKunang-kunang malam di tepi sungai\nPengamatan bekantan & burung rangkong",
        highlights_en="Overnight on Sekonyer River klotok\nOrangutan observation at Camp Leakey\nNight fireflies along the riverbanks\nProboscis monkeys & hornbill spotting",
        includes="Sewa kapal klotok private\nGuide lokal berlisensi\nMakan 3x sehari & camilan\nTiket masuk Taman Nasional\nAntar jemput Bandara Iskandar",
        includes_en="Private klotok houseboat\nLicensed local Borneo guide\n3x daily meals & snacks\nNational Park permits\nIskandar Airport transfers",
        excludes="Tiket pesawat ke Pangkalan Bun\nAsuransi pribadi\nTipping crew & guide",
        excludes_en="Flights to Pangkalan Bun\nPersonal travel insurance\nCrew & guide tips",
        itinerary=[
            (1, "Kumai & Tanjung Harapan", "Penjemputan bandara, naik klotok di Kumai, menyusuri Sungai Sekonyer menuju pos Tanjung Harapan.", "Kumai & Tanjung Harapan", "Airport pickup, board your private klotok in Kumai, and cruise Sekonyer River to Tanjung Harapan."),
            (2, "Pondok Tanggui & Camp Leakey", "Pengamatan orangutan di Pondok Tanggui dan Camp Leakey serta makan malam ditemani kunang-kunang.", "Pondok Tanggui & Camp Leakey", "Morning & afternoon orangutan visits at Pondok Tanggui and Camp Leakey, followed by firefly dinner."),
            (3, "Pagi di Hutan Hujan & Kembali", "Sarapan di atas sungai sambil menyapa burung hutan, kembali ke Kumai dan antar ke bandara.", "Rainforest Morning & Return", "Breakfast on the river watching hornbills, cruise back to Kumai and transfer to airport."),
        ],
    ),
    dict(
        name="Loksado Bamboo Rafting & Meratus Trek 2D1N",
        name_en="Loksado Bamboo Rafting & Meratus Trek 2D1N",
        category="trekking",
        destination="Loksado, Kalimantan Selatan",
        destination_en="Loksado, South Kalimantan",
        summary="Arung jeram rakit bambu khas Dayak Meratus dan trekking air terjun di hutan pegunungan.",
        summary_en="Experience traditional Dayak Meratus bamboo rafting and rainforest waterfall trekking.",
        duration_days=2,
        duration_nights=1,
        price_from=1650000,
        price_note="per orang, min. 2 peserta",
        price_note_en="per person, min. 2 guests",
        is_featured=True,
        highlights="Bamboo rafting Sungai Amandit\nTrekking Air Terjun Haratai\nKunjungan Rumah Adat Balai\nPemandian air panas Tanuhi",
        highlights_en="Amandit River bamboo rafting\nHaratai Waterfall jungle trek\nDayak Meratus longhouse visit\nTanuhi natural hot springs",
        includes="Transportasi AC dari Banjarmasin\nGuide lokal & joki rakit bambu\nPenginapan 1 malam\nMakan sesuai itinerary",
        includes_en="AC transport from Banjarmasin\nLocal guide & bamboo raft captain\n1-night lodge stay\nMeals per itinerary",
        excludes="Tiket pesawat\nPengeluaran pribadi",
        excludes_en="Flights\nPersonal expenses",
        itinerary=[
            (1, "Banjarmasin ke Pegunungan Meratus", "Perjalanan menuju Loksado, trekking ringan ke Air Terjun Haratai dan mengunjungi Balai Adat.", "Banjarmasin to Meratus Range", "Drive to Loksado, light jungle trek to Haratai Waterfall and visit a traditional Dayak Balai."),
            (2, "Bamboo Rafting Sungai Amandit", "Menikmati sensasi menyusuri sungai berbatu dengan rakit bambu sebelum kembali ke kota.", "Amandit Bamboo Rafting", "Ride a traditional bamboo raft down the scenic Amandit River before returning to the city."),
        ],
    ),
    dict(
        name="Eksplorasi Budaya Dayak & Sungai Mahakam 3D2N",
        name_en="Dayak Heritage & Mahakam River 3D2N",
        category="culture",
        destination="Kutai & Mahakam, Kalimantan Timur",
        destination_en="Kutai & Mahakam, East Kalimantan",
        summary="Mengenal tradisi suku Dayak di Lamin Adat, Danau Jempang, dan habitat pesut Mahakam.",
        summary_en="Immerse in Dayak longhouse heritage, Lake Jempang, and rare Mahakam freshwater dolphins.",
        duration_days=3,
        duration_nights=2,
        price_from=3450000,
        price_note="per orang, min. 2 peserta",
        price_note_en="per person, min. 2 guests",
        is_featured=True,
        highlights="Rumah Lamin Mancong\nUpacara & ukiran khas Dayak\nPengamatan Pesut Mahakam\nKuliner sungai khas Kutai",
        highlights_en="Mancong Dayak Longhouse\nTraditional woodcraft & culture\nMahakam Irrawaddy dolphin watch\nAuthentic Kutai river cuisine",
        includes="Guide berlisensi\nKapal sungai & mobil\nAkomodasi 2 malam\nMakan & tiket masuk",
        includes_en="Licensed guide\nRiver boat & private car\n2-night accommodation\nMeals & entrance tickets",
        excludes="Tiket pesawat ke Balikpapan/Samarinda\nPengeluaran pribadi",
        excludes_en="Flights to Balikpapan/Samarinda\nPersonal expenses",
        itinerary=[
            (1, "Samarinda & Menyusuri Mahakam", "Berangkat dari Samarinda menyusuri Sungai Mahakam menuju kawasan Muara Muntai.", "Samarinda & Mahakam Cruise", "Depart Samarinda up the mighty Mahakam River toward Muara Muntai."),
            (2, "Danau Jempang & Lamin Mancong", "Mengunjungi desa tenun ulap doyo dan Lamin Mancong, sore hari berburu foto pesut.", "Lake Jempang & Mancong", "Visit traditional ulap doyo weavers and Mancong Longhouse; sunset dolphin spotting."),
            (3, "Kembali ke Samarinda", "Sarapan di tepi sungai dan perjalanan kembali.", "Return to Samarinda", "Riverside breakfast and return transfer."),
        ],
    ),
    dict(
        name="Derawan, Kakaban & Sangalaki 4D3N",
        name_en="Derawan, Kakaban & Sangalaki 4D3N",
        category="nature",
        destination="Berau, Kalimantan Timur",
        destination_en="Berau, East Kalimantan",
        summary="Berenang bersama ubur-ubur tak menyengat di Kakaban dan menyaksikan penyu hijau di Sangalaki.",
        summary_en="Swim with stingless jellyfish in Kakaban Lake and spot green sea turtles around Sangalaki.",
        duration_days=4,
        duration_nights=3,
        price_from=4200000,
        price_note="per orang, min. 4 peserta",
        price_note_en="per person, min. 4 guests",
        is_featured=False,
        highlights="Danau Ubur-Ubur Kakaban\nManta & Penyu Sangalaki\nLaguna Kehe Daing\nPulau Maratua & Gusung Sanggalau",
        highlights_en="Kakaban Stingless Jellyfish Lake\nSangalaki Manta & Sea Turtles\nKehe Daing Lagoon\nMaratua Island & sandbars",
        includes="Speedboat hopping island\nResort tepi pantai 3 malam\nMakan 3x sehari\nAlat snorkeling & guide",
        includes_en="Island-hopping speedboat\n3-night beachfront resort\n3x daily meals\nSnorkel gear & guide",
        excludes="Tiket pesawat ke Berau\nTipping",
        excludes_en="Flights to Berau\nTipping",
        itinerary=[
            (1, "Berau ke Pulau Derawan", "Tiba di Berau, lanjut perjalanan darat & speedboat menuju Pulau Derawan.", "Berau to Derawan Island", "Arrive in Berau and transfer by car and speedboat to Derawan Island."),
            (2, "Maratua & Kakaban", "Snorkeling di karang Maratua dan berenang di Danau Kakaban.", "Maratua & Kakaban", "Snorkel vibrant Maratua reefs and swim in Kakaban's ancient jellyfish lake."),
            (3, "Sangalaki & Gusung", "Bertemu pari manta di Sangalaki dan menikmati pasir timbul Gusung.", "Sangalaki & Sandbar", "Look for manta rays around Sangalaki and relax on crystal sandbars."),
            (4, "Kembali ke Bandara Kalimarau", "Sarapan di tepi laut lalu kembali ke Berau.", "Return to Kalimarau Airport", "Seaside breakfast and boat transfer back to Berau."),
        ],
    ),
]


class Command(BaseCommand):
    help = "Isi data contoh bertema Borneo Kalimantan (idempotent)."

    def handle(self, *args, **options):
        s = SiteSetting.load()
        if not s.brand_name or s.brand_name == "Gimmy Tour Guide":
            s.brand_name = "Rudi Tour Guide Borneo"
        if not s.tagline or "Indonesia" in s.tagline:
            s.tagline = "Pemandu wisata lokal Borneo Kalimantan berlisensi"
        s.tagline_en = s.tagline_en or "Licensed local Borneo & Kalimantan tour guide"
        s.hero_title_en = s.hero_title_en or "Explore Borneo with a local guide who truly knows the rainforest"
        s.hero_subtitle_en = s.hero_subtitle_en or "Private & open trips across Kalimantan with clear itineraries, transparent pricing, and direct WhatsApp support."
        s.address = s.address or "Pangkalan Bun & seluruh Kalimantan (Borneo)"
        s.address_en = s.address_en or "Pangkalan Bun & across Kalimantan (Borneo)"
        s.whatsapp_number = s.whatsapp_number if s.whatsapp_number != "6280000000000" else "6281234567890"
        s.guests_served = s.guests_served or 850
        s.tours_completed = s.tours_completed or 420
        s.years_experience = s.years_experience or 8
        s.average_rating = s.average_rating or Decimal("4.9")
        s.terms_conditions = s.terms_conditions or (
            "DP 50% dibayarkan untuk mengunci tanggal perjalanan.\n"
            "Pelunasan paling lambat H-3 sebelum keberangkatan.\n"
            "Harga dapat berubah pada musim liburan dan hari besar.\n"
            "Itinerary dapat disesuaikan karena cuaca atau kondisi sungai demi keselamatan."
        )
        s.terms_conditions_en = s.terms_conditions_en or (
            "50% deposit is required to lock your travel dates.\n"
            "Final balance is due at least 3 days before departure.\n"
            "Prices may adjust during peak holidays and national festive seasons.\n"
            "Itineraries may be adapted for weather or river conditions to ensure safety."
        )
        s.meta_title = s.meta_title or "Rudi Tour Guide Borneo - Wisata Kalimantan & Orangutan Tour"
        s.meta_title_en = s.meta_title_en or "Rudi Tour Guide Borneo - Licensed Kalimantan & Orangutan Tours"
        s.meta_description = s.meta_description or "Paket wisata Borneo Kalimantan, Sungai Sekonyer, Tanjung Puting, Derawan & Meratus bersama pemandu berlisensi."
        s.meta_description_en = s.meta_description_en or "Curated Borneo & Kalimantan tours with clear itineraries and licensed local guides."
        s.save()

        Guide.objects.get_or_create(
            name="Rudi Borneo",
            defaults=dict(
                role="Founder & Lead Borneo Guide",
                role_en="Founder & Lead Borneo Guide",
                bio="Pemandu wisata lokal Kalimantan dengan pengalaman lebih dari 8 tahun mendampingi wisatawan domestik dan mancanegara di Sungai Sekonyer, Tanjung Puting, hingga pedalaman Borneo.",
                bio_en="Local Kalimantan tour guide with over 8 years of experience leading domestic and international travelers through Sekonyer River, Tanjung Puting, and the heart of Borneo.",
                years_experience=8,
                specialties="Sungai & Houseboat, Orangutan Wildlife, Budaya Dayak",
                specialties_en="River & Houseboat, Orangutan Wildlife, Dayak Culture",
                languages="Indonesia, English",
                license_number="HPI-KALTENG",
                license_issuer="HPI",
                certifications="First Aid & CPR\nEco-Tourism River Guide",
                certifications_en="First Aid & CPR\nEco-Tourism River Guide",
            ),
        )

        for i, p in enumerate(PACKAGES):
            data = {k: v for k, v in p.items() if k != "itinerary"}
            pkg, created = TourPackage.objects.get_or_create(name=p["name"], defaults={**data, "order": i})
            if created:
                for n, title, desc, title_en, desc_en in p["itinerary"]:
                    ItineraryDay.objects.create(
                        package=pkg, day_number=n,
                        title=title, description=desc,
                        title_en=title_en, description_en=desc_en,
                    )

        for i, (name, name_en) in enumerate([
            ("Tanjung Puting", "Tanjung Puting"),
            ("Sungai & Hutan Borneo", "Borneo Rivers & Rainforest"),
            ("Budaya Kalimantan", "Kalimantan Heritage"),
        ]):
            GalleryCategory.objects.get_or_create(name=name, defaults={"name_en": name_en, "order": i})

        if not Testimonial.objects.exists():
            Testimonial.objects.bulk_create([
                Testimonial(
                    guest_name="Sarah & Mark", origin="Belanda", origin_en="Netherlands",
                    source="google", rating=5,
                    quote="Pengalaman tak terlupakan menyusuri Sungai Sekonyer bersama pemandu lokal yang sangat memahami habitat orangutan.",
                    quote_en="An unforgettable experience cruising the Sekonyer River with a knowledgeable local guide who deeply respects wildlife.",
                ),
                Testimonial(
                    guest_name="Andi Pratama", origin="Jakarta", origin_en="Jakarta",
                    source="whatsapp", rating=5,
                    quote="Pelayanan ramah, jadwal fleksibel, dan klotoknya sangat nyaman untuk keluarga.",
                    quote_en="Warm hospitality, flexible itinerary, and a very comfortable klotok houseboat for our family.",
                ),
            ])

        if not FAQ.objects.exists():
            FAQ.objects.bulk_create([
                FAQ(
                    category="policy", order=1,
                    question="Bagaimana kebijakan pembatalan dan reschedule?",
                    question_en="What is the cancellation and reschedule policy?",
                    answer="Reschedule gratis maksimal 1x jika diajukan paling lambat H-7. Pembatalan di bawah H-3 mengikuti kesepakatan operasional.",
                    answer_en="One free reschedule is available if requested at least 7 days before departure. Cancellations under 3 days follow operational terms.",
                ),
                FAQ(
                    category="payment", order=1,
                    question="Bagaimana metode pembayaran DP?",
                    question_en="How do deposit (DP) and payments work?",
                    answer="DP 50% melalui transfer bank untuk mengunci jadwal klotok & guide, pelunasan paling lambat H-3.",
                    answer_en="A 50% deposit via bank transfer locks your boat and guide schedule; the remaining balance is due 3 days prior.",
                ),
                FAQ(
                    category="packing", order=1,
                    question="Apa yang perlu saya bawa untuk trip Borneo?",
                    question_en="What should I pack for a Borneo trip?",
                    answer="Pakaian ringan menyerap keringat, sepatu/sandal trekking, topi, sunblock, losion anti-nyamuk, jas hujan tipis, dan obat pribadi.",
                    answer_en="Lightweight breathable clothing, trekking shoes/sandals, hat, sunscreen, insect repellent, light poncho, and personal medication.",
                ),
            ])

        self.stdout.write(self.style.SUCCESS("Data contoh Borneo berhasil disiapkan."))
