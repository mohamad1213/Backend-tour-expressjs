import rateLimit from 'express-rate-limit'

export const inquiryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { detail: 'Terlalu banyak permintaan. Coba lagi nanti.' },
})

export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { detail: 'Terlalu banyak pesan. Tunggu sebentar.' },
})
