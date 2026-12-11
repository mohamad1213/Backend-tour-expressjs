"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateBody = validateBody;
function validateBody(schema) {
    return (req, res, next) => {
        const parsed = schema.safeParse(req.body ?? {});
        if (!parsed.success) {
            const fields = {};
            for (const issue of parsed.error.issues) {
                const key = issue.path[0] ? String(issue.path[0]) : 'detail';
                if (!fields[key])
                    fields[key] = issue.message;
            }
            res.status(400).json(fields);
            return;
        }
        req.body = parsed.data;
        next();
    };
}
