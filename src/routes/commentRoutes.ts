import { createCommentSchema } from "../models/commentModel.js";
import { Router } from "express";
import { DemoVersionService } from "../services/demoVersionService.js";
import { CommentService } from "../services/commentService.js";
import { versionParamsSchema } from "../models/demoVersionModel.js";
import { validate } from "../middleware/validate.middleware.js";
import { demoParamsSchema } from "../models/demoModel.js";

const demoVersionService = new DemoVersionService();
const commentService = new CommentService();

const router = Router({ mergeParams: true });


// base route is "/api/comments/:id/:versionId"

//creates a new comment for a specific version of a demo
router.post<{ id: string, versionId: string }>
    ("/", validate(demoParamsSchema, "Invalid demo ID"), validate(versionParamsSchema, "Version number must be a positive integer"), async (req, res) => {

    const versionId = Number(req.params.versionId); //version id is passed in the url - have to convert to a number for validation
    const demoId = req.params.id;
    const version = await demoVersionService.getVersionById(demoId, versionId);

    if (!version) {
        return res.status(404).json({
            message: "Version not found"
        });
    }

    const result = createCommentSchema.shape.body.safeParse(req.body); //ensures the comment is valid according to the schema
    
    if (!result.success) {
        return res.status(400).json({
            message: "Invalid comment",
            errors: result.error.issues
        });
    }

    const { text: commentText } = result.data;
    const userId = req.session?.userId;

    if (!userId) {
        return res.status(401).json({ message: "You are not logged in" });
    }

    const comment = await commentService.createComment(version._id.toString(), userId, commentText); //creates the comment
    res.status(201).json(comment); //sends the created comment back to the client
});

//gets all comments for a specific version of a demo
router.get<{ id: string, versionId: string }>("/", validate(demoParamsSchema, "Invalid demo ID"), validate(versionParamsSchema, "Version number must be a positive integer"), async (req, res) => {
    const versionId = Number(req.params.versionId);
    const demoId = req.params.id;
    const version = await demoVersionService.getVersionById(demoId, versionId);

    if (!version) {
        return res.status(404).json({
            message: "Version not found"
        });
    }

    const comments = await commentService.getCommentsByVersionId(version._id.toString());
    res.json(comments);
});

export default router;
