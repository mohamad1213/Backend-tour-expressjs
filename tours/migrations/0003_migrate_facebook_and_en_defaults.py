from django.db import migrations


def forward(apps, schema_editor):
    SiteSetting = apps.get_model("tours", "SiteSetting")
    for s in SiteSetting.objects.all():
        changed = False
        if s.instagram_url and "facebook.com" in s.instagram_url.lower() and not s.facebook_url:
            s.facebook_url = s.instagram_url
            s.instagram_url = ""
            if not s.facebook_page_name:
                s.facebook_page_name = s.brand_name or "Rudi Tour Guide Borneo"
            changed = True
        if not s.tagline_en and s.tagline:
            if "Rudi" in s.tagline:
                s.tagline_en = s.tagline
            else:
                s.tagline_en = "Explore Kalimantan & Borneo with a licensed local guide"
            changed = True
        if not s.hero_title_en and "Jelajahi Indonesia" in (s.hero_title or ""):
            s.hero_title_en = "Explore Borneo with a local guide who truly knows the rainforest"
            changed = True
        if not s.hero_subtitle_en and "Trip private" in (s.hero_subtitle or ""):
            s.hero_subtitle_en = "Private & open trips across Kalimantan with clear itineraries, transparent pricing, and direct WhatsApp support."
            changed = True
        if not s.terms_conditions_en and "DP 50%" in (s.terms_conditions or ""):
            s.terms_conditions_en = (
                "50% deposit is required to lock your travel dates.\n"
                "Final balance is due at least 3 days before departure.\n"
                "Prices may adjust during peak holidays and national festive seasons.\n"
                "Itineraries may be adapted for weather or river conditions to ensure safety."
            )
            changed = True
        if changed:
            s.save()


def backward(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("tours", "0002_faq_answer_en_faq_question_en_and_more"),
    ]

    operations = [
        migrations.RunPython(forward, backward),
    ]
