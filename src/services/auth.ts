import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { objectIdSchema } from "../validation/demoSchemas.js";
import { ConflictError, UnauthorizedError } from "../utils/apperrors.js";
import { PasswordService } from "./passwordService.js";
import { UserService } from "./userService.js";

const userService = new UserService();
const passwordService = new PasswordService();

export interface TokenPayload {
    sub: string;
    email: string;
}

export class AuthService {
    async register(username: string, email: string, password: string) {
        if (await userService.getUserByEmail(email)) {
            throw new ConflictError("Email is already registered");
        }

        return await userService.createUser(username, email, password);
    }

    async login(email: string, password: string) {
        const user = await userService.getUserForLogin(email);

        if (!user || !(await passwordService.verifyPassword(user.passwordHash, password))) {
            throw new UnauthorizedError("Invalid email or password");
        }

        const id = user._id.toString();
        return {
            token: this.createToken({ sub: id, email: user.email }),
            user: { id, username: user.username, email: user.email }
        };
    }

    async getCurrentUser(id: string) {
        const user = await userService.getUserById(id);

        if (!user) {
            throw new UnauthorizedError("You are not logged in");
        }

        return { id: user._id.toString(), username: user.username, email: user.email };
    }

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
