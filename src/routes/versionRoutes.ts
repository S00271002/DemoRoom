import { authenticateJWT } from "../middleware/auth.middleware.js";
import { versionParamsSchema } from "../models/demoVersionModel.js";
import { Router } from "express";
import { validate } from "../middleware/validate.middleware.js";
import { demoParamsSchema } from "../models/demoModel.js";
import { VersionController } from "../controllers/version.js";
import { audioUpload } from "../middleware/audioUpload.js";

const versionController = new VersionController();

const router = Router({ mergeParams: true });

// base route is "/api/versions"

router.get<{ id: string }>("/", validate(demoParamsSchema, "Invalid demo ID"), versionController.getAllVersions);

router.post<{ id: string }>("/", authenticateJWT, validate(demoParamsSchema, "Invalid demo ID"), versionController.requireBandMember, audioUpload.single("audio"), versionController.createVersion);

router.get<{ id: string, versionId: string }>("/:versionId", validate(demoParamsSchema, "Invalid demo ID"), validate(versionParamsSchema, "Version number must be a positive integer"), versionController.getVersionById);

//gets the audio file for a specific version of a demo
router.get<{ id: string, versionId: string }>("/:versionId/audio", validate(demoParamsSchema, "Invalid demo ID"), validate(versionParamsSchema, "Version number must be a positive integer"), versionController.getVersionAudio);

export default router;
