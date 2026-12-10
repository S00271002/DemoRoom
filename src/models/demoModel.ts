import { Schema, model, type Types } from "mongoose";
import { z } from "zod";
import { objectIdSchema } from "../validation/demoSchemas.js";

export const demoParamsSchema = z.object({
    params: z.object({ id: objectIdSchema })
});

export const demoDetailsSchema = z.object({
    body: z.object({
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().min(1).max(5000),
        bandId: objectIdSchema,
        tempo: z.number().min(1).max(400).optional(),
        key: z.string().trim().max(30).optional()
    })
});

export const updateDemoSchema = z.object({
    body: demoDetailsSchema.shape.body.omit({ bandId: true })
});

export const demoPatchSchema = z.object({
    body: updateDemoSchema.shape.body
        .partial()
        .refine((value) => Object.keys(value).length > 0, "At least one field is required")
});

const demoSchema = new Schema<IDemo>({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true,
        trim: true
    },
    bandId: {
        type: Schema.Types.ObjectId,
        ref: "Band",
        required: true
    },
    tempo: {
        type: Number,
        min: 1
    },
    key: {
        type: String,
        trim: true
    },
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    currentVersionId: {
        type: Schema.Types.ObjectId,
        ref: "DemoVersion",
        default: null
    }
}, { timestamps: true });

export interface IDemo {
    title: string;
    description: string;
    bandId: Types.ObjectId;
    tempo?: number | null;
    key?: string | null;
    userId: Types.ObjectId;
    currentVersionId: Types.ObjectId | null;
}

export const DemoModel = model<IDemo>("Demo", demoSchema);
