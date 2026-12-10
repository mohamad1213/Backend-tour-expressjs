import json
import logging
import re
import sys
import urllib.parse
import urllib.request

from django.conf import settings
from django.core.cache import cache

from .models import (
    FAQ, BlogPost, GalleryCategory, GalleryPhoto, Guide, ItineraryDay,
    SiteSetting, Testimonial, TourPackage,
)

log = logging.getLogger(__name__)

# Peta field bilingual per model: (field_id, field_en, multiline)
MODEL_TRANSLATION_FIELDS = {
    BlogPost: [
        ("title", "title_en", False),
        ("excerpt", "excerpt_en", False),
        ("content", "content_en", True),
    ],
    SiteSetting: [
        ("tagline", "tagline_en", False),
        ("hero_title", "hero_title_en", False),
        ("hero_subtitle", "hero_subtitle_en", False),
        ("address", "address_en", False),
        ("terms_conditions", "terms_conditions_en", True),
        ("meta_title", "meta_title_en", False),
        ("meta_description", "meta_description_en", False),
    ],
    Guide: [
        ("role", "role_en", False),
        ("bio", "bio_en", False),
        ("specialties", "specialties_en", False),
        ("certifications", "certifications_en", True),
    ],
    TourPackage: [
        ("name", "name_en", False),
        ("destination", "destination_en", False),
        ("summary", "summary_en", False),
        ("description", "description_en", False),
        ("price_note", "price_note_en", False),
        ("highlights", "highlights_en", True),
        ("includes", "includes_en", True),
        ("excludes", "excludes_en", True),
    ],
    ItineraryDay: [
        ("title", "title_en", False),
        ("description", "description_en", False),
    ],
    GalleryCategory: [
        ("name", "name_en", False),
    ],
    GalleryPhoto: [
        ("caption", "caption_en", False),
    ],
    Testimonial: [
        ("origin", "origin_en", False),
        ("quote", "quote_en", False),
    ],
    FAQ: [
        ("question", "question_en", False),
        ("answer", "answer_en", False),
    ],
}

# Kamus frasa & istilah wisata Borneo sebagai fallback offline / pengujian
_PHRASES_ID_TO_EN = [
    ("per orang, min. 2 peserta", "per person, min. 2 guests"),
    ("per orang, min. 4 peserta", "per person, min. 4 guests"),
    ("per orang", "per person"),
    ("min. 2 peserta", "min. 2 guests"),
    ("Kalimantan Tengah", "Central Kalimantan"),
    ("Kalimantan Timur", "East Kalimantan"),
    ("Kalimantan Selatan", "South Kalimantan"),
    ("Kalimantan Barat", "West Kalimantan"),
    ("Kalimantan Utara", "North Kalimantan"),
    ("Taman Nasional", "National Park"),
    ("Pemandu wisata lokal", "Local tour guide"),
    ("Pemandu wisata", "Tour guide"),
    ("Guide berlisensi", "Licensed guide"),
    ("Jemput & antar hotel", "Hotel pickup & drop-off"),
    ("Antar jemput bandara", "Airport transfers"),
    ("Tiket masuk objek wisata", "Entrance tickets"),
    ("Tiket masuk", "Entrance tickets"),
    ("Tiket pesawat", "Flight tickets"),
    ("Pengeluaran pribadi", "Personal expenses"),
    ("Asuransi perjalanan", "Travel insurance"),
    ("Air mineral", "Mineral water"),
    ("Makan siang", "Lunch"),
    ("Makan malam", "Dinner"),
    ("Sarapan", "Breakfast"),
    ("Makan 3x sehari", "3x daily meals"),
    ("Transportasi AC", "Air-conditioned transport"),
    ("Transport AC", "AC transport"),
    ("Tip guide", "Guide tips"),
    ("Sungai & Hutan Borneo", "Borneo Rivers & Rainforest"),
    ("Budaya Kalimantan", "Kalimantan Heritage"),
    ("Wisata Alam", "Nature Tour"),
    ("Wisata Sungai", "River Tour"),
    ("Hari", "Day"),
    ("Malam", "Night"),
]

_PHRASES_EN_TO_ID = [(en, id_) for id_, en in _PHRASES_ID_TO_EN]


def _external_enabled():
    if getattr(settings, "DISABLE_EXTERNAL_TRANSLATE", False):
        return False
    return "test" not in sys.argv


def _local_fallback(text, target="en"):
    pairs = _PHRASES_ID_TO_EN if target == "en" else _PHRASES_EN_TO_ID
    out = text
    for src, dst in pairs:
        out = re.sub(rf"\b{re.escape(src)}\b", dst, out, flags=re.IGNORECASE)
    return out


def _call_google_translate(text, source="auto", target="en"):
    url = (
        "https://translate.googleapis.com/translate_a/single"
        f"?client=gtx&sl={urllib.parse.quote(source)}&tl={urllib.parse.quote(target)}"
        f"&dt=t&q={urllib.parse.quote(text)}"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=2.5) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
    if not isinstance(payload, list) or not payload or not isinstance(payload[0], list):
        return None
    translated = "".join(seg[0] for seg in payload[0] if isinstance(seg, list) and seg and seg[0])
    return translated.strip() or None


def translate_text(text, source="auto", target="en"):
    raw = (text or "").strip()
    if not raw:
        return ""
    if source == target:
        return raw

    cache_key = f"tr:{source}:{target}:{hash(raw)}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    result = None
    if _external_enabled():
        try:
            result = _call_google_translate(raw, source=source, target=target)
        except Exception as exc:
            log.debug("External translate unavailable (%s); using local fallback.", exc)

    if not result:
        # Hanya pakai kamus lokal jika mode offline/test atau frasa pendek yang cocok
        fallback = _local_fallback(raw, target=target)
        if fallback != raw and (not _external_enabled() or len(raw.split()) <= 5):
            result = fallback

    if result:
        cache.set(cache_key, result, 60 * 60 * 24)
    return result or ""


def translate_value(text, source="auto", target="en", multiline=False):
    raw = (text or "").strip()
    if not raw:
        return ""
    if not multiline:
        return translate_text(raw, source=source, target=target)

    lines_in = [ln.strip() for ln in raw.splitlines() if ln.strip()]
    if not lines_in:
        return ""
    joined = "\n".join(lines_in)
    translated = translate_text(joined, source=source, target=target)
    if translated:
        return translated
    return "\n".join(translate_text(ln, source=source, target=target) or ln for ln in lines_in)


def populate_missing_translations(instance, force=False, commit=True):
    """Isi field *_en yang masih kosong (atau semua jika force=True), atau isi ID jika hanya EN yang diisi."""
    specs = MODEL_TRANSLATION_FIELDS.get(type(instance), [])
    updated_fields = []
    for id_field, en_field, multiline in specs:
        id_val = (getattr(instance, id_field, "") or "").strip()
        en_val = (getattr(instance, en_field, "") or "").strip()

        if id_val and (force or not en_val):
            tr = translate_value(id_val, source="id", target="en", multiline=multiline)
            if tr and tr != en_val:
                setattr(instance, en_field, tr)
                updated_fields.append(en_field)
        elif en_val and not id_val:
            tr = translate_value(en_val, source="en", target="id", multiline=multiline)
            if tr:
                setattr(instance, id_field, tr)
                updated_fields.append(id_field)

    if updated_fields and commit and instance.pk:
        instance.save(update_fields=updated_fields)
    return updated_fields
