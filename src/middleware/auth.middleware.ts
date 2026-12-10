import type { RequestHandler } from "express";
import { AuthService, type TokenPayload } from "../services/auth.js";
import { UnauthorizedError } from "../utils/apperrors.js";

const authService = new AuthService();

declare global {
    namespace Express {
        interface Request {
            user?: TokenPayload;
        }
    }
}

export const authenticateJWT: RequestHandler = (req, _res, next) => {
    const token = req.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];

    if (!token) {
        next(new UnauthorizedError("A Bearer token is required"));
        return;
    }

    try {
        req.user = authService.verifyToken(token);
    } catch {
        next(new UnauthorizedError("Invalid or expired token"));
        return;
    }

    next();
};
