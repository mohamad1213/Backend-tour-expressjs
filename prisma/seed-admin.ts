import 'dotenv/config'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const newUser = (process.env.NEW_USER || '').trim()
  const newPass = process.env.NEW_PASS || ''
  if (!newUser || newPass.length < 8) {
    throw new Error('Isi NEW_USER dan NEW_PASS (minimal 8 karakter).')
  }
  const oldUser = (process.env.OLD_USER || '').trim()
  const target = oldUser
    ? await prisma.user.findUnique({ where: { username: oldUser } })
    : await prisma.user.findFirst({ where: { isStaff: true }, orderBy: { id: 'asc' } })

  const hash = await bcrypt.hash(newPass, 10)
  if (target) {
    await prisma.user.update({
      where: { id: target.id },
      data: { username: newUser, password: hash, isStaff: true, isActive: true },
    })
    console.log(`Admin diperbarui: ${target.username} -> ${newUser}`)
  } else {
    await prisma.user.create({
      data: { username: newUser, password: hash, isStaff: true, isSuperuser: true, isActive: true },
    })
    console.log(`Admin baru dibuat: ${newUser}`)
  }
}

main().catch((e) => { console.error(e.message || e); process.exit(1) }).finally(() => prisma.$disconnect())