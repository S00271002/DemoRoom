import type { Request, Response } from "express";
import { CommentService } from "../services/commentService.js";
import {DemoVersionService} from "../services/demoVersionService.js";

const commentService = new CommentService();
const demoVersionService = new DemoVersionService();

export class CommentController { 
    
    getCommentsByVersionId = async (req: Request<{ id: string; versionId: string }>, res: Response): Promise<void> => {
        const { id, versionId } = req.params;
        const version = await demoVersionService.getVersionById(id, Number(versionId));

        if (!version) {
            res.status(404).json({ message: "Version not found" });
            return;
        }

        const comments = await commentService.getCommentsByVersionId(
            version._id.toString()
        );
        res.status(200).json(comments);
    };

    createComment = async (req: Request<{ id: string; versionId: string }>, res: Response): Promise<void> => {
        const { id, versionId } = req.params;
        const version = await demoVersionService.getVersionById(id, Number(versionId));

         if (!version) {
            res.status(404).json({
                message: "Version not found"
            });
            return;
        }

        const { text: commentText } = req.body;
        const userId = req.user!.sub;

        const comment = await commentService.createComment(version._id.toString(), userId, commentText); //creates the comment
        res.status(201).json(comment);
    }
}