"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.saveWebpImage = saveWebpImage;
exports.toMediaUrl = toMediaUrl;
const promises_1 = __importDefault(require("node:fs/promises"));
const node_path_1 = __importDefault(require("node:path"));
const sharp_1 = __importDefault(require("sharp"));
const env_1 = require("../config/env");
async function saveWebpImage(file, folder) {
    const dir = node_path_1.default.join(env_1.env.mediaRoot, folder);
    await promises_1.default.mkdir(dir, { recursive: true });
    const parsed = node_path_1.default.parse(file.originalname || 'image');
    const safeBase = parsed.name.replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 60) || 'img';
    const filename = `${safeBase}_${Date.now()}.webp`;
    const outPath = node_path_1.default.join(dir, filename);
    await (0, sharp_1.default)(file.buffer)
        .rotate()
        .resize(1920, 1920, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 80 })
        .toFile(outPath);
    return `${folder}/${filename}`;
}
function toMediaUrl(relPath) {
    if (!relPath)
        return '';
    if (/^https?:\/\//i.test(relPath) || relPath.startsWith('/media/'))
        return relPath;
    return `/media/${relPath.replace(/^\/+/, '')}`;
}
