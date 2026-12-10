import { Schema, model } from "mongoose";
import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

export const registrationSchema = z.object({
    body: z.object({
        username: z.string().trim().min(1).max(100),
        email: emailSchema,
        password: z.string().min(15).max(256)
    })
});

export const loginSchema = z.object({
    body: z.object({
        email: emailSchema,
        password: z.string().min(1).max(256)
    })
});

const userSchema = new Schema<IUser>({
    username: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        unique: true
    },
    passwordHash: {
        type: String,
        required: true,
        select: false
    }
}, { timestamps: true });

export interface IUser {
    username: string;
    email: string;
    passwordHash: string;
}

export const UserModel = model<IUser>("User", userSchema);
