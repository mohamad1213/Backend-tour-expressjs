import type { NextFunction, Request, Response } from 'express'
import type { ZodSchema } from 'zod'

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req.body ?? {})
    if (!parsed.success) {
      const fields: Record<string, string> = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] ? String(issue.path[0]) : 'detail'
        if (!fields[key]) fields[key] = issue.message
      }
      res.status(400).json(fields)
      return
    }
    req.body = parsed.data
    next()
  }
}
