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
const pub = __importStar(require("../controllers/public.controller"));
const rateLimit_middleware_1 = require("../middlewares/rateLimit.middleware");
const validate_middleware_1 = require("../middlewares/validate.middleware");
const schemas_1 = require("../services/schemas");
const asyncWrap = (fn) => (req, res, next) => {
    fn(req, res, next).catch(next);
};
const router = (0, express_1.Router)();
router.get('/site', asyncWrap(pub.getSite));
router.get('/home', asyncWrap(pub.getHome));
router.get('/packages', asyncWrap(pub.listPackages));
router.get('/packages/:slug', asyncWrap(pub.getPackageBySlug));
router.get('/guides', asyncWrap(pub.listGuides));
router.get('/gallery', asyncWrap(pub.listGallery));
router.get('/testimonials', asyncWrap(pub.listTestimonials));
router.get('/faqs', asyncWrap(pub.listFaqs));
router.get('/posts', asyncWrap(pub.listPosts));
router.get('/posts/:slug', asyncWrap(pub.getPostBySlug));
router.post('/inquiries', rateLimit_middleware_1.inquiryLimiter, (0, validate_middleware_1.validateBody)(schemas_1.inquirySchema), asyncWrap(pub.createInquiry));
router.post('/chat', rateLimit_middleware_1.chatLimiter, (0, validate_middleware_1.validateBody)(schemas_1.chatSchema), asyncWrap(pub.chat));
exports.default = router;
