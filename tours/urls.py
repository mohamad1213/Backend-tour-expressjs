from django.urls import include, path
from rest_framework.routers import SimpleRouter

from . import manage_views, views

router = SimpleRouter()
router.register("packages", views.PackageViewSet, basename="package")
router.register("posts", views.BlogPostViewSet, basename="post")

manage_router = SimpleRouter()
manage_router.register("packages", manage_views.ManagePackageViewSet, basename="manage-package")
manage_router.register("guides", manage_views.ManageGuideViewSet, basename="manage-guide")
manage_router.register("gallery-categories", manage_views.ManageGalleryCategoryViewSet, basename="manage-gallery-category")
manage_router.register("gallery-photos", manage_views.ManageGalleryPhotoViewSet, basename="manage-gallery-photo")
manage_router.register("testimonials", manage_views.ManageTestimonialViewSet, basename="manage-testimonial")
manage_router.register("faqs", manage_views.ManageFAQViewSet, basename="manage-faq")
manage_router.register("posts", manage_views.ManageBlogPostViewSet, basename="manage-post")
manage_router.register("inquiries", manage_views.ManageInquiryViewSet, basename="manage-inquiry")

urlpatterns = [
    path("site/", views.SiteSettingView.as_view()),
    path("home/", views.HomeView.as_view()),
    path("guides/", views.GuideListView.as_view()),
    path("gallery/", views.GalleryView.as_view()),
    path("testimonials/", views.TestimonialListView.as_view()),
    path("faqs/", views.FAQListView.as_view()),
    path("inquiries/", views.InquiryCreateView.as_view()),
    path("chat/", views.ChatbotView.as_view()),
    path("manage/login/", manage_views.ManageLoginView.as_view()),
    path("manage/overview/", manage_views.ManageOverviewView.as_view()),
    path("manage/site/", manage_views.ManageSiteSettingView.as_view()),
    path("manage/translate/", manage_views.ManageTranslateView.as_view()),
    path("manage/", include(manage_router.urls)),
    path("", include(router.urls)),
]
