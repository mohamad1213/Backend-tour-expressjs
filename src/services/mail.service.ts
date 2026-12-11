import nodemailer from 'nodemailer'
import { env } from '../config/env'

export async function sendInquiryEmail(subject: string, text: string, fallbackRecipient?: string) {
  const recipients = env.inquiryNotifyEmails.length
    ? env.inquiryNotifyEmails
    : fallbackRecipient
      ? [fallbackRecipient]
      : []

  if (!recipients.length || !env.smtpHost) return

  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: env.smtpUser ? { user: env.smtpUser, pass: env.smtpPass } : undefined,
  })

  await transporter.sendMail({
    from: env.smtpUser || 'website@localhost',
    to: recipients.join(', '),
    subject,
    text,
  })
}
