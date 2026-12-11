import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { env } from '../config/env'
import { prisma } from '../config/prisma'

export interface AuthUser {
  id: number
  username: string
  isStaff: boolean
  isSuperuser: boolean
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser
    }
  }
}

export async function requireStaff(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || ''
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ detail: 'Token autentikasi diperlukan.' })
    return
  }

  const token = header.slice(7).trim()
  if (!token) {
    res.status(401).json({ detail: 'Token autentikasi kosong.' })
    return
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret) as { sub?: number | string }
    const userId = Number(payload.sub)
    if (!userId) {
      res.status(401).json({ detail: 'Token tidak valid.' })
      return
    }

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user || !user.isActive || !user.isStaff) {
      res.status(403).json({ detail: 'Akun admin tidak aktif atau tidak memiliki akses.' })
      return
    }

    req.authUser = {
      id: user.id,
      username: user.username,
      isStaff: user.isStaff,
      isSuperuser: user.isSuperuser,
    }
    next()
  } catch {
    res.status(401).json({ detail: 'Sesi login tidak valid atau kedaluwarsa.' })
  }
}
