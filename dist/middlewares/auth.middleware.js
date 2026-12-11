"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireStaff = requireStaff;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const prisma_1 = require("../config/prisma");
async function requireStaff(req, res, next) {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
        res.status(401).json({ detail: 'Token autentikasi diperlukan.' });
        return;
    }
    const token = header.slice(7).trim();
    if (!token) {
        res.status(401).json({ detail: 'Token autentikasi kosong.' });
        return;
    }
    try {
        const payload = jsonwebtoken_1.default.verify(token, env_1.env.jwtSecret);
        const userId = Number(payload.sub);
        if (!userId) {
            res.status(401).json({ detail: 'Token tidak valid.' });
            return;
        }
        const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user || !user.isActive || !user.isStaff) {
            res.status(403).json({ detail: 'Akun admin tidak aktif atau tidak memiliki akses.' });
            return;
        }
        req.authUser = {
            id: user.id,
            username: user.username,
            isStaff: user.isStaff,
            isSuperuser: user.isSuperuser,
        };
        next();
    }
    catch {
        res.status(401).json({ detail: 'Sesi login tidak valid atau kedaluwarsa.' });
    }
}
