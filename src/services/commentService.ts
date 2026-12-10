import { CommentModel } from "../models/commentModel.js";

export class CommentService {
    //gets all comments for a specific version of a demo
    async getCommentsByVersionId(versionId: string) {
        return await CommentModel.find({ versionId });
    }

    //gets a specific comment by its ID
    async getCommentById(commentId: string) {
        return await CommentModel.findById(commentId);
    }

    //creates a new comment for a specific version of a demo
    async createComment(
        versionId: string,
        userId: string,
        text: string
    ) {
        return await CommentModel.create({
            versionId,
            userId,
            text: text.trim()
        });
    }
}
