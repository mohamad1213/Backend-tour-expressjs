import type { NextFunction, Request, Response } from 'express'

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ detail: 'Endpoint tidak ditemukan.' })
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  console.error(err)
  const message = err instanceof Error ? err.message : 'Terjadi kesalahan pada server.'
  res.status(500).json({ detail: message })
}
