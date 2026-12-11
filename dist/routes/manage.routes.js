"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const upload_1 = require("../config/upload");
const mgmt = __importStar(require("../controllers/manage.controller"));
const auth_middleware_1 = require("../middlewares/auth.middleware");
const validate_middleware_1 = require("../middlewares/validate.middleware");
const schemas_1 = require("../services/schemas");
const asyncWrap = (fn) => (req, res, next) => {
    fn(req, res, next).catch(next);
};
const router = (0, express_1.Router)();
router.post('/login', (0, validate_middleware_1.validateBody)(schemas_1.loginSchema), asyncWrap(mgmt.login));
router.use(auth_middleware_1.requireStaff);
router.get('/overview', asyncWrap(mgmt.overview));
router.post('/translate', (0, validate_middleware_1.validateBody)(schemas_1.translateSchema), asyncWrap(mgmt.translateBatch));
router.get('/site', asyncWrap(mgmt.getSiteManage));
router.patch('/site', upload_1.upload.fields([
    { name: 'hero_image', maxCount: 1 },
    { name: 'og_image', maxCount: 1 },
]), (0, validate_middleware_1.validateBody)(schemas_1.siteSettingSchema), asyncWrap(mgmt.updateSiteManage));
router.put('/site', upload_1.upload.fields([
    { name: 'hero_image', maxCount: 1 },
    { name: 'og_image', maxCount: 1 },
]), (0, validate_middleware_1.validateBody)(schemas_1.siteSettingSchema), asyncWrap(mgmt.updateSiteManage));
router.get('/packages', asyncWrap(mgmt.listPackagesManage));
router.post('/packages', upload_1.upload.single('cover_image'), (0, validate_middleware_1.validateBody)(schemas_1.packageSchema), asyncWrap(mgmt.createPackageManage));
router.patch('/packages/:id', upload_1.upload.single('cover_image'), (0, validate_middleware_1.validateBody)(schemas_1.packageSchema), asyncWrap(mgmt.updatePackageManage));
router.delete('/packages/:id', asyncWrap(mgmt.deletePackageManage));
router.get('/guides', asyncWrap(mgmt.listGuidesManage));
router.post('/guides', upload_1.upload.single('photo'), (0, validate_middleware_1.validateBody)(schemas_1.guideSchema), asyncWrap(mgmt.createGuideManage));
router.patch('/guides/:id', upload_1.upload.single('photo'), (0, validate_middleware_1.validateBody)(schemas_1.guideSchema), asyncWrap(mgmt.updateGuideManage));
router.delete('/guides/:id', asyncWrap(mgmt.deleteGuideManage));
router.get('/gallery-categories', asyncWrap(mgmt.listGalleryCategoriesManage));
router.post('/gallery-categories', (0, validate_middleware_1.validateBody)(schemas_1.galleryCategorySchema), asyncWrap(mgmt.createGalleryCategoryManage));
router.delete('/gallery-categories/:id', asyncWrap(mgmt.deleteGalleryCategoryManage));
router.get('/gallery-photos', asyncWrap(mgmt.listGalleryPhotosManage));
router.post('/gallery-photos', upload_1.upload.single('image'), (0, validate_middleware_1.validateBody)(schemas_1.galleryPhotoSchema), asyncWrap(mgmt.createGalleryPhotoManage));
router.delete('/gallery-photos/:id', asyncWrap(mgmt.deleteGalleryPhotoManage));
router.get('/testimonials', asyncWrap(mgmt.listTestimonialsManage));
router.post('/testimonials', (0, validate_middleware_1.validateBody)(schemas_1.testimonialSchema), asyncWrap(mgmt.createTestimonialManage));
router.patch('/testimonials/:id', (0, validate_middleware_1.validateBody)(schemas_1.testimonialSchema), asyncWrap(mgmt.updateTestimonialManage));
router.delete('/testimonials/:id', asyncWrap(mgmt.deleteTestimonialManage));
router.get('/faqs', asyncWrap(mgmt.listFaqsManage));
router.post('/faqs', (0, validate_middleware_1.validateBody)(schemas_1.faqSchema), asyncWrap(mgmt.createFaqManage));
router.patch('/faqs/:id', (0, validate_middleware_1.validateBody)(schemas_1.faqSchema), asyncWrap(mgmt.updateFaqManage));
router.delete('/faqs/:id', asyncWrap(mgmt.deleteFaqManage));
router.get('/posts', asyncWrap(mgmt.listPostsManage));
router.post('/posts', upload_1.upload.single('cover_image'), (0, validate_middleware_1.validateBody)(schemas_1.blogPostSchema), asyncWrap(mgmt.createPostManage));
router.patch('/posts/:id', upload_1.upload.single('cover_image'), (0, validate_middleware_1.validateBody)(schemas_1.blogPostSchema), asyncWrap(mgmt.updatePostManage));
router.delete('/posts/:id', asyncWrap(mgmt.deletePostManage));
router.get('/inquiries', asyncWrap(mgmt.listInquiriesManage));
router.patch('/inquiries/:id', (0, validate_middleware_1.validateBody)(schemas_1.inquiryUpdateSchema), asyncWrap(mgmt.updateInquiryManage));
router.delete('/inquiries/:id', asyncWrap(mgmt.deleteInquiryManage));
exports.default = router;
