from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

admin.site.site_header = "Gimmy Tour - Panel Admin"
admin.site.site_title = "Gimmy Tour Admin"
admin.site.index_title = "Kelola konten website"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("tours.urls")),
]

# Saat DEBUG, Django melayani file upload. Di produksi /media/ dilayani Nginx.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
