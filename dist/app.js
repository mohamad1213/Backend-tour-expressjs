"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
require("dotenv/config");
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const env_1 = require("./config/env");
const error_middleware_1 = require("./middlewares/error.middleware");
const routes_1 = __importDefault(require("./routes"));
exports.app = (0, express_1.default)();
exports.app.use((0, helmet_1.default)({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
exports.app.use((0, cors_1.default)({
    origin: env_1.env.corsOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
}));
exports.app.use(express_1.default.json({ limit: '2mb' }));
exports.app.use(express_1.default.urlencoded({ extended: true }));
// Layani file upload media (WebP)
exports.app.use('/media', express_1.default.static(env_1.env.mediaRoot, {
    maxAge: '30d',
}));
exports.app.get('/health', (_req, res) => {
    res.json({ ok: true });
});
exports.app.use('/api', routes_1.default);
exports.app.use(error_middleware_1.notFoundHandler);
exports.app.use(error_middleware_1.errorHandler);
if (require.main === module) {
    exports.app.listen(env_1.env.port, () => {
        console.log(`Express TS backend running at http://127.0.0.1:${env_1.env.port}`);
    });
}
