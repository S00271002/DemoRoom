import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { objectIdSchema } from "../validation/demoSchemas.js";

export interface TokenPayload {
    sub: string;
    email: string;
}

export class AuthService {
    createToken(payload: TokenPayload): string {
        return jwt.sign(payload, env.jwtSecret, {
            algorithm: "HS256",
            expiresIn: env.jwtExpiresIn as NonNullable<jwt.SignOptions["expiresIn"]>
        });
    }

    verifyToken(token: string): TokenPayload {
        const payload = jwt.verify(token, env.jwtSecret, {
            algorithms: ["HS256"]
        });

        if (
            typeof payload === "string" ||
            typeof payload.sub !== "string" ||
            typeof payload.email !== "string" ||
            typeof payload.exp !== "number" ||
            !objectIdSchema.safeParse(payload.sub).success
        ) {
            throw new Error("Invalid token payload");
        }

        return { sub: payload.sub, email: payload.email };
    }
}
