import { Schema, model, type Types } from "mongoose";
import { z } from "zod";

export const versionParamsSchema = z.object({
    params: z.object({
        versionId: z.string().refine((value) => {
            const versionNumber = Number(value);
            return Number.isSafeInteger(versionNumber) && versionNumber >= 1;
        }, "Version number must be a positive integer")
    })
});

export const versionSchema = z.object({
    body: z.object({
        changeNote: z.string().trim().min(1).max(2000)
    })
});

const demoVersionSchema = new Schema<IDemoVersion>({
    demoId: {
        type: Schema.Types.ObjectId,
        ref: "Demo",
        required: true
    },
    versionNumber: {
        type: Number,
        required: true,
        min: 1
    },
    audioPath: {
        type: String,
        required: true,
        trim: true
    },
    changeNote: {
        type: String,
        required: true,
        trim: true
    }

}, { timestamps: true });

export interface IDemoVersion {
    demoId: Types.ObjectId;
    versionNumber: number;
    audioPath: string;
    changeNote: string;
}

export const DemoVersionModel = model<IDemoVersion>("DemoVersion", demoVersionSchema);
