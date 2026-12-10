from django.core.management.base import BaseCommand

from tours.models import (
    FAQ, BlogPost, GalleryCategory, GalleryPhoto, Guide, ItineraryDay,
    SiteSetting, Testimonial, TourPackage,
)
from tours.translator import populate_missing_translations


class Command(BaseCommand):
    help = "Terjemahkan otomatis seluruh field *_en yang masih kosong."

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true", help="Timpa terjemahan EN yang sudah ada.")

    def handle(self, *args, **options):
        force = options["force"]
        total = 0
        models_list = [
            SiteSetting,
            Guide,
            TourPackage,
            ItineraryDay,
            GalleryCategory,
            GalleryPhoto,
            Testimonial,
            FAQ,
            BlogPost,
        ]
        for model in models_list:
            for obj in model.objects.all():
                changed = populate_missing_translations(obj, force=force, commit=True)
                if changed:
                    total += len(changed)
        self.stdout.write(self.style.SUCCESS(f"Selesai menerjemahkan {total} field."))
