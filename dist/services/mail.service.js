"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendInquiryEmail = sendInquiryEmail;
const nodemailer_1 = __importDefault(require("nodemailer"));
const env_1 = require("../config/env");
async function sendInquiryEmail(subject, text, fallbackRecipient) {
    const recipients = env_1.env.inquiryNotifyEmails.length
        ? env_1.env.inquiryNotifyEmails
        : fallbackRecipient
            ? [fallbackRecipient]
            : [];
    if (!recipients.length || !env_1.env.smtpHost)
        return;
    const transporter = nodemailer_1.default.createTransport({
        host: env_1.env.smtpHost,
        port: env_1.env.smtpPort,
        secure: env_1.env.smtpPort === 465,
        auth: env_1.env.smtpUser ? { user: env_1.env.smtpUser, pass: env_1.env.smtpPass } : undefined,
    });
    await transporter.sendMail({
        from: env_1.env.smtpUser || 'website@localhost',
        to: recipients.join(', '),
        subject,
        text,
    });
}
