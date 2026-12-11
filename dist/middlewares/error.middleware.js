"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notFoundHandler = notFoundHandler;
exports.errorHandler = errorHandler;
function notFoundHandler(_req, res) {
    res.status(404).json({ detail: 'Endpoint tidak ditemukan.' });
}
function errorHandler(err, _req, res, _next) {
    console.error(err);
    const message = err instanceof Error ? err.message : 'Terjadi kesalahan pada server.';
    res.status(500).json({ detail: message });
}
