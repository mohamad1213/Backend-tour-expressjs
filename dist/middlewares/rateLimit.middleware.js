"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.chatLimiter = exports.inquiryLimiter = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
exports.inquiryLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { detail: 'Terlalu banyak permintaan. Coba lagi nanti.' },
});
exports.chatLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { detail: 'Terlalu banyak pesan. Tunggu sebentar.' },
});
