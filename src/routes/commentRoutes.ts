import { authenticateJWT } from "../middleware/auth.middleware.js";
import { Router } from "express";
import { versionParamsSchema } from "../models/demoVersionModel.js";
import { validate } from "../middleware/validate.middleware.js";
import { demoParamsSchema } from "../models/demoModel.js";
import { CommentController } from "../controllers/comment.js";
import { createCommentSchema } from "../models/commentModel.js";

const commentController = new CommentController();

const router = Router({ mergeParams: true });


// base route is  "/api/demos/:id/versions/:versionId/comments"

router.post("/", authenticateJWT, validate(demoParamsSchema), validate(versionParamsSchema), validate(createCommentSchema, "Invalid Comment"), commentController.createComment); //creates a new comment for a specific version of a demo

router.get("/", validate(demoParamsSchema), validate(versionParamsSchema), commentController.getCommentsByVersionId); //gets all comments for a specific version of a demo

export default router;
