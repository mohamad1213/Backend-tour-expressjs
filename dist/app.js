
import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { notFoundHandler, errorHandler } from './middlewares/error.middleware';
import routes from './routes';

export const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin: env.corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// Layani file upload media
app.use(
  '/media',
  express.static(env.mediaRoot, {
    maxAge: '30d',
  })
);

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api', routes);
app.use(notFoundHandler);
app.use(errorHandler);

// Jalankan server langsung saat entry file dieksekusi
const PORT = process.env.PORT || env.port || 3000;

app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`Express backend running on port ${PORT}`);
});
