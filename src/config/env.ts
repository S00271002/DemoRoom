import "dotenv/config";
import { z } from "zod";

//creates schema for env vars 
const envSchema = z.object({
    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
    JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d*[smhd]$/).default("15m")
});

//validates them
const result = envSchema.safeParse(process.env);

if (!result.success) {
    throw new Error(z.prettifyError(result.error));
}

export const env = {
    jwtSecret: result.data.JWT_SECRET,
    jwtExpiresIn: result.data.JWT_EXPIRES_IN
};