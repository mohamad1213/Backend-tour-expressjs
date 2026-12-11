import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env'
import { errorHandler, notFoundHandler } from './middlewares/error.middleware'
import apiRoutes from './routes'

export const app = express()

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
)

app.use(
  cors({
    origin: env.corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
)

app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true }))

// Layani file upload media (WebP)
app.use(
  '/media',
  express.static(env.mediaRoot, {
    maxAge: '30d',
  })
)

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

app.use('/api', apiRoutes)

app.use(notFoundHandler)
app.use(errorHandler)

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(`Express TS backend running at http://127.0.0.1:${env.port}`)
  })
}
