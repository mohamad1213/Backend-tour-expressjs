import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { env } from '../config/env'

export async function saveWebpImage(file: Express.Multer.File, folder: string): Promise<string> {
  const dir = path.join(env.mediaRoot, folder)
  await fs.mkdir(dir, { recursive: true })

  const parsed = path.parse(file.originalname || 'image')
  const safeBase = parsed.name.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 60) || 'img'
  const filename = `${safeBase}_${Date.now()}.webp`
  const outPath = path.join(dir, filename)

  await sharp(file.buffer)
    .rotate()
    .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(outPath)

  return `${folder}/${filename}`
}

export function toMediaUrl(relPath: string | null | undefined): string {
  if (!relPath) return ''
  if (/^https?:\/\//i.test(relPath) || relPath.startsWith('/media/')) return relPath
  return `/media/${relPath.replace(/^\/+/, '')}`
}
