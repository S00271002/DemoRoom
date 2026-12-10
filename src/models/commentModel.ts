import { Schema, model, type Types } from "mongoose";
import { z } from "zod";

export const createCommentSchema = z.object({
    body: z.object({
        text: z.string().trim().min(1).max(5000)
    })
});

const commentSchema = new Schema<IComment>({
    versionId: {
        type: Schema.Types.ObjectId,
        ref: "DemoVersion",
        required: true
    },
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    text: {
        type: String,
        required: true,
        trim: true
    }

}, { timestamps: true });

export interface IComment {
    versionId: Types.ObjectId;
    userId: Types.ObjectId;
    text: string;
}

export const CommentModel = model<IComment>("Comment", commentSchema);
