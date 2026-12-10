import re

from .models import (
    FAQ, GalleryCategory, GalleryPhoto, Guide, SiteSetting,
    Testimonial, TourPackage, lines,
)
from .serializers import pick


def _norm(text):
    return re.sub(r"[^a-z0-9\s]", " ", (text or "").lower()).split()


def _format_rp(amount):
    try:
        return f"Rp {int(amount):,}".replace(",", ".")
    except (TypeError, ValueError):
        return f"Rp {amount}"


def _detect_lang(message, preferred_lang="id"):
    tokens = set(_norm(message))
    en_markers = {
        "hello", "hi", "hey", "how", "what", "where", "when", "who", "much",
        "price", "tours", "package", "packages", "booking", "book", "contact",
        "gallery", "photos", "review", "reviews", "custom", "include", "included",
        "itinerary", "payment", "cancel", "cancellation", "english", "help",
        "available", "about", "please", "tell", "many", "cost", "your", "are",
    }
    id_markers = {
        "halo", "hai", "apa", "berapa", "harga", "paket", "wisata", "pemandu",
        "pesan", "kontak", "galeri", "foto", "ulasan", "testimoni", "bayar",
        "pembayaran", "batal", "pembatalan", "jadwal", "termasuk", "indonesia",
        "tanya", "tolong", "bantu", "murah", "perjalanan", "saja", "siapa",
        "tersedia", "cara", "bagaimana", "tentang", "kapan", "dimana",
    }
    en_score = len(tokens & en_markers)
    id_score = len(tokens & id_markers)
    if en_score > id_score:
        return "en"
    if id_score > en_score:
        return "id"
    return "en" if str(preferred_lang).lower().startswith("en") else "id"


def _score_text(query_tokens, target_text):
    if not query_tokens or not target_text:
        return 0
    target_tokens = set(_norm(target_text))
    if not target_tokens:
        return 0
    hits = sum(1 for tok in query_tokens if len(tok) > 2 and tok in target_tokens)
    substr_hits = sum(1 for tok in query_tokens if len(tok) > 3 and tok in target_text.lower())
    return hits * 3 + substr_hits


def answer_question(message, preferred_lang="id"):
    msg = (message or "").strip()
    lang = _detect_lang(msg, preferred_lang)
    site = SiteSetting.load()
    brand = site.brand_name or "Rudi Tour Guide Borneo"
    wa_link = f"https://wa.me/{site.whatsapp_number}"
    packages = list(TourPackage.objects.filter(is_active=True).prefetch_related("itinerary"))
    guides = list(Guide.objects.filter(is_active=True))
    faqs = list(FAQ.objects.filter(is_published=True))
    reviews = list(Testimonial.objects.filter(is_published=True).select_related("package"))
    categories = list(GalleryCategory.objects.prefetch_related("photos").all())
    photo_count = GalleryPhoto.objects.count()

    default_suggestions = (
        [
            "What tour packages are available?",
            "Who is the tour guide?",
            "How do I book & pay?",
            "Facebook & WhatsApp contact",
        ]
        if lang == "en"
        else [
            "Paket wisata apa saja yang tersedia?",
            "Siapa pemandu wisatanya?",
            "Cara booking & pembayaran DP?",
            "Info Facebook & WhatsApp",
        ]
    )

    if not msg:
        reply = (
            f"Hello! I'm the travel assistant for {brand}. Ask me anything about our Borneo tour packages, prices, itineraries, guide profile, gallery, reviews, FAQ, or contact info."
            if lang == "en"
            else f"Halo! Saya asisten wisata {brand}. Silakan tanyakan apa saja tentang paket wisata Borneo, harga, itinerary, profil pemandu, galeri, testimoni, syarat booking, atau kontak."
        )
        return {"reply": reply, "lang": lang, "links": [], "suggestions": default_suggestions}

    q_tokens = _norm(msg)
    q_set = set(q_tokens)
    lower = msg.lower()

    # 1. Cek salam / bantuan umum
    greetings = {"halo", "hai", "hi", "hello", "hey", "pagi", "siang", "sore", "malam", "permisi", "help", "bantu", "bantuan"}
    if q_set and q_set.issubset(greetings) or lower in {"menu", "info", "mulai", "start"}:
        reply = (
            f"Hello! Welcome to {brand}. We currently offer {len(packages)} active tour packages in Kalimantan / Borneo.\n"
            "You can ask me about:\n"
            "• Tour packages, prices & day-by-day itineraries\n"
            "• Guide profile, experience & languages\n"
            "• Photo gallery, guest reviews & ratings\n"
            "• Payment, DP, cancellation & packing tips\n"
            "• WhatsApp, Facebook & Custom Trip requests"
            if lang == "en"
            else f"Halo! Selamat datang di {brand}. Saat ini tersedia {len(packages)} paket wisata aktif.\n"
            "Anda bisa menanyakan:\n"
            "• Daftar paket wisata, harga & itinerary per hari\n"
            "• Profil pemandu, pengalaman & sertifikasi\n"
            "• Galeri dokumentasi & ulasan tamu\n"
            "• Cara pembayaran DP, reschedule & perlengkapan\n"
            "• Kontak WhatsApp, Facebook & pengajuan custom trip"
        )
        return {
            "reply": reply,
            "lang": lang,
            "links": [
                {"label": "View Packages" if lang == "en" else "Lihat Paket", "to": "/paket"},
                {"label": "Custom Trip", "to": "/kontak"},
            ],
            "suggestions": default_suggestions,
        }

    # 2. Cek kecocokan spesifik ke salah satu paket wisata
    best_pkg, best_pkg_score = None, 0
    for p in packages:
        blob = " ".join([
            p.name, p.name_en, p.destination, p.destination_en,
            p.summary, p.summary_en, p.description, p.description_en, p.highlights, p.highlights_en,
        ])
        sc = _score_text(q_tokens, blob)
        if sc > best_pkg_score:
            best_pkg, best_pkg_score = p, sc

    wants_itinerary = any(w in lower for w in ["itinerary", "jadwal", "rute", "hari ke", "kegiatan", "schedule", "day"])
    wants_include = any(w in lower for w in ["termasuk", "include", "exclude", "fasilitas", "dapat apa", "included"])

    if best_pkg and best_pkg_score >= 4:
        p = best_pkg
        p_name = pick(p, "name", lang)
        p_dest = pick(p, "destination", lang)
        p_sum = pick(p, "summary", lang)
        p_dur = p.duration_label_en if lang == "en" else p.duration_label
        p_note = pick(p, "price_note", lang)
        inc = lines(pick(p, "includes", lang))
        exc = lines(pick(p, "excludes", lang))
        itin = list(p.itinerary.all())

        parts = [f"📍 {p_name} ({p_dest} · {p_dur})"]
        parts.append(f"{'Price from' if lang == 'en' else 'Harga mulai'}: {_format_rp(p.price_from)} {f'({p_note})' if p_note else ''}".strip())
        parts.append(p_sum)

        if wants_include or (inc and not wants_itinerary):
            if inc:
                parts.append(f"\n{'Included' if lang == 'en' else 'Termasuk'}: " + ", ".join(inc[:6]))
            if exc:
                parts.append(f"{'Excluded' if lang == 'en' else 'Tidak termasuk'}: " + ", ".join(exc[:4]))
        if wants_itinerary or (itin and len(parts) <= 4):
            if itin:
                itin_lines = [f"• {'Day' if lang == 'en' else 'Hari'} {d.day_number}: {pick(d, 'title', lang)}" for d in itin[:5]]
                parts.append(f"\n{'Itinerary' if lang == 'en' else 'Ringkasan Itinerary'}:\n" + "\n".join(itin_lines))

        return {
            "reply": "\n".join(parts),
            "lang": lang,
            "links": [
                {"label": "Package Detail" if lang == "en" else "Detail Paket", "to": f"/paket/{p.slug}"},
                {"label": "Book via WhatsApp" if lang == "en" else "Pesan via WhatsApp", "href": wa_link},
            ],
            "suggestions": (
                ["What else is included?", "How to book & pay DP?", "Other packages"]
                if lang == "en"
                else ["Apa saja fasilitasnya?", "Cara booking & DP?", "Lihat paket lainnya"]
            ),
        }

    # 3. Cek pertanyaan Facebook / Instagram / WhatsApp / Kontak / Lokasi / Custom Trip
    if any(w in lower for w in ["facebook", "fb", "sosmed", "social", "instagram", "ig", "kontak", "contact", "whatsapp", "wa", "telepon", "hubungi", "email", "alamat", "lokasi", "address", "location", "maps", "custom"]):
        lines_out = []
        links = []
        if lang == "en":
            lines_out.append(f"You can reach {brand} directly through:")
            lines_out.append(f"• WhatsApp: +{site.whatsapp_number}")
            if site.facebook_url:
                lines_out.append(f"• Facebook: {site.facebook_page_name or brand} ({site.facebook_url})")
            else:
                lines_out.append("• Facebook link is managed in Site Settings (not set yet).")
            if site.contact_email:
                lines_out.append(f"• Email: {site.contact_email}")
            if site.address or site.address_en:
                lines_out.append(f"• Operating area: {pick(site, 'address', lang)}")
            if site.instagram_url:
                lines_out.append(f"• Instagram: {site.instagram_url}")
            lines_out.append("\nWant a custom Borneo itinerary? Fill out our Custom Trip inquiry form.")
        else:
            lines_out.append(f"Anda dapat menghubungi {brand} melalui:")
            lines_out.append(f"• WhatsApp: +{site.whatsapp_number}")
            if site.facebook_url:
                lines_out.append(f"• Facebook: {site.facebook_page_name or brand} ({site.facebook_url})")
            else:
                lines_out.append("• Tautan Facebook dapat diatur melalui Pengaturan Situs.")
            if site.contact_email:
                lines_out.append(f"• Email: {site.contact_email}")
            if site.address:
                lines_out.append(f"• Wilayah operasi: {pick(site, 'address', lang)}")
            if site.instagram_url:
                lines_out.append(f"• Instagram: {site.instagram_url}")
            lines_out.append("\nIngin trip khusus (custom trip)? Anda bisa langsung mengisi formulir inquiry kami.")

        links.append({"label": "WhatsApp", "href": wa_link})
        if site.facebook_url:
            links.append({"label": "Facebook", "href": site.facebook_url})
        links.append({"label": "Contact Form" if lang == "en" else "Form Kontak", "to": "/kontak"})
        return {"reply": "\n".join(lines_out), "lang": lang, "links": links, "suggestions": default_suggestions}

    # 4. Cek pertanyaan tentang semua paket / harga / destinasi / borneo
    if any(w in lower for w in ["paket", "package", "packages", "tour", "trip", "harga", "price", "biaya", "cost", "murah", "cheap", "destinasi", "destination", "borneo", "kalimantan", "orangutan", "tanjung puting", "derawan", "rekomendasi", "recommend"]):
        if not packages:
            reply = (
                "No active packages are listed yet. Please contact us on WhatsApp for a custom Borneo itinerary!"
                if lang == "en"
                else "Belum ada paket aktif yang ditampilkan. Hubungi kami via WhatsApp untuk merancang perjalanan khusus!"
            )
            return {"reply": reply, "lang": lang, "links": [{"label": "WhatsApp", "href": wa_link}], "suggestions": default_suggestions}

        sorted_pkgs = sorted(packages, key=lambda x: x.price_from) if any(w in lower for w in ["murah", "cheap", "terjangkau", "budget"]) else packages
        lines_out = [
            f"Here are our {len(packages)} available tour packages:"
            if lang == "en"
            else f"Berikut daftar {len(packages)} paket wisata yang tersedia:"
        ]
        for p in sorted_pkgs[:6]:
            dur = p.duration_label_en if lang == "en" else p.duration_label
            lines_out.append(f"• {pick(p, 'name', lang)} — {pick(p, 'destination', lang)} ({dur}) · {_format_rp(p.price_from)}")
        lines_out.append(
            "\nAsk me the name of any package for its full itinerary & inclusions, or request a custom trip!"
            if lang == "en"
            else "\nTanyakan nama paket tertentu untuk melihat itinerary & fasilitasnya, atau ajukan custom trip!"
        )
        return {
            "reply": "\n".join(lines_out),
            "lang": lang,
            "links": [
                {"label": "All Packages" if lang == "en" else "Semua Paket", "to": "/paket"},
                {"label": "Custom Trip", "to": "/kontak"},
            ],
            "suggestions": [pick(p, "name", lang) for p in sorted_pkgs[:3]],
        }

    # 5. Cek pertanyaan tentang Guide / Pemandu / Lisensi
    if any(w in lower for w in ["guide", "pemandu", "profil", "profile", "tentang", "about", "siapa", "who", "lisensi", "license", "sertifikat", "certificate", "bahasa", "language", "pengalaman", "experience", "rudi", "gimmy"]):
        if guides:
            g = guides[0]
            parts = [f"🧭 {g.name} — {pick(g, 'role', lang)} ({g.years_experience} {'years experience' if lang == 'en' else 'tahun pengalaman'})"]
            parts.append(pick(g, "bio", lang))
            if g.languages:
                parts.append(f"{'Languages' if lang == 'en' else 'Bahasa'}: {g.languages}")
            if g.license_number:
                parts.append(f"{'License' if lang == 'en' else 'Lisensi'}: {g.license_issuer} {g.license_number}".strip())
            reply = "\n".join(parts)
        else:
            reply = (
                f"{brand} is operated by experienced local Borneo guides."
                if lang == "en"
                else f"{brand} dikelola oleh pemandu wisata lokal berpengalaman."
            )
        return {
            "reply": reply,
            "lang": lang,
            "links": [{"label": "Guide Profile" if lang == "en" else "Profil Pemandu", "to": "/tentang"}],
            "suggestions": default_suggestions,
        }

    # 6. Cek pertanyaan Galeri / Foto
    if any(w in lower for w in ["galeri", "gallery", "foto", "photo", "photos", "gambar", "dokumentasi", "picture"]):
        cat_names = [f"{pick(c, 'name', lang)} ({c.photos.count()})" for c in categories if c.photos.count() > 0]
        if lang == "en":
            reply = f"We have {photo_count} documented trip photos across {len(cat_names)} categories: {', '.join(cat_names) or 'coming soon'}. You can browse and zoom every photo directly in the Gallery section on the Home page!"
        else:
            reply = f"Tersedia {photo_count} foto dokumentasi perjalanan dalam {len(cat_names)} kategori: {', '.join(cat_names) or 'segera hadir'}. Anda dapat melihat & memperbesar semua foto langsung di bagian Galeri pada Beranda!"
        return {
            "reply": reply,
            "lang": lang,
            "links": [
                {"label": "Open Gallery" if lang == "en" else "Buka Galeri", "to": "/#galeri"},
            ],
            "suggestions": default_suggestions,
        }

    # 7. Cek Testimoni / Review / Rating / Statistik
    if any(w in lower for w in ["testimoni", "testimonial", "ulasan", "review", "reviews", "rating", "bintang", "star", "tamu", "guest", "percaya", "trust"]):
        if lang == "en":
            lines_out = [
                f"{brand} holds a {site.average_rating}/5.0 average rating from {site.guests_served}+ guests across {site.tours_completed}+ completed tours ({site.years_experience} years experience)."
            ]
        else:
            lines_out = [
                f"{brand} memiliki rating rata-rata {site.average_rating}/5.0 dari {site.guests_served}+ tamu dan {site.tours_completed}+ tur selesai ({site.years_experience} tahun pengalaman)."
            ]
        for r in reviews[:2]:
            lines_out.append(f"★ {r.rating}/5 — {r.guest_name}: “{pick(r, 'quote', lang)}”")
        links = [{"label": "About & Reviews" if lang == "en" else "Lihat Testimoni", "to": "/tentang"}]
        if site.google_review_url:
            links.append({"label": "Google Reviews", "href": site.google_review_url})
        return {"reply": "\n".join(lines_out), "lang": lang, "links": links, "suggestions": default_suggestions}

    # 8. Cek FAQ & Syarat Ketentuan (DP, Pembatalan, Perlengkapan, Booking)
    best_faq, best_faq_score = None, 0
    for f in faqs:
        blob = " ".join([f.question, f.question_en, f.answer, f.answer_en])
        sc = _score_text(q_tokens, blob)
        if sc > best_faq_score:
            best_faq, best_faq_score = f, sc

    if best_faq and best_faq_score >= 3:
        reply = f"❓ {pick(best_faq, 'question', lang)}\n{pick(best_faq, 'answer', lang)}"
        return {
            "reply": reply,
            "lang": lang,
            "links": [{"label": "All FAQs & Terms" if lang == "en" else "Semua FAQ & S&K", "to": "/faq"}],
            "suggestions": default_suggestions,
        }

    if any(w in lower for w in ["syarat", "ketentuan", "terms", "dp", "bayar", "payment", "pay", "booking", "book", "pesan", "reschedule", "batal", "cancel", "bawa", "packing", "gear", "perlengkapan"]):
        terms = lines(pick(site, "terms_conditions", lang))
        parts = []
        if faqs:
            for f in faqs[:3]:
                parts.append(f"• {pick(f, 'question', lang)}\n  {pick(f, 'answer', lang)}")
        if terms:
            parts.append(f"\n{'Terms & Conditions' if lang == 'en' else 'Syarat & Ketentuan'}:\n" + "\n".join(f"- {t}" for t in terms[:5]))
        reply = "\n".join(parts) if parts else (
            "Please contact us on WhatsApp for booking and payment details."
            if lang == "en"
            else "Silakan hubungi kami via WhatsApp untuk informasi pemesanan dan pembayaran."
        )
        return {
            "reply": reply,
            "lang": lang,
            "links": [
                {"label": "FAQ & Terms" if lang == "en" else "FAQ & Syarat", "to": "/faq"},
                {"label": "WhatsApp", "href": wa_link},
            ],
            "suggestions": default_suggestions,
        }

    # 9. Fallback cerdas
    reply = (
        f"I didn't find an exact match for that in {brand}'s catalog, but I can help with tour packages, prices, itineraries, guide info, gallery, reviews, FAQ, Facebook, or WhatsApp booking. Would you like to chat directly with our guide on WhatsApp?"
        if lang == "en"
        else f"Maaf, saya belum menemukan informasi spesifik untuk pertanyaan tersebut. Anda bisa menanyakan paket wisata, harga, itinerary, profil pemandu, galeri, testimoni, FAQ, Facebook, atau langsung berkonsultasi via WhatsApp."
    )
    return {
        "reply": reply,
        "lang": lang,
        "links": [
            {"label": "View Packages" if lang == "en" else "Lihat Paket", "to": "/paket"},
            {"label": "Chat WhatsApp", "href": wa_link},
        ],
        "suggestions": default_suggestions,
    }
