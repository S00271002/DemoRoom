import type { RequestHandler } from "express";
import type { ZodObject } from "zod";
import { ValidationError } from "../utils/apperrors.js";

export const validate = (
    schema: ZodObject,
    message = "Validation failed"
): RequestHandler => (req, _res, next) => {
    const validation = schema.safeParse({
        body: req.body,
        params: req.params,
        query: req.query
    });

    if (!validation.success) {
        next(new ValidationError(message, validation.error.issues));
        return;
    }

    if ("body" in validation.data) {
        req.body = validation.data.body;
    }

    next();
};
