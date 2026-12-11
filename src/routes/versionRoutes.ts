import { authenticateJWT } from "../middleware/auth.middleware.js";
import { versionParamsSchema, versionSchema } from "../models/demoVersionModel.js";
import { Router } from "express";
import { DemoService } from "../services/demoService.js";
import { DemoVersionService } from "../services/demoVersionService.js";
import { audioUpload } from "../middleware/audioUpload.js";
import { unlink } from "node:fs/promises";
import { validate } from "../middleware/validate.middleware.js";
import { demoParamsSchema } from "../models/demoModel.js";
import { BandService } from "../services/bandService.js";
import { VersionController } from "../controllers/version.js";

const demoService = new DemoService();
const demoVersionService = new DemoVersionService();
const bandService = new BandService();
const versionController = new VersionController();

const router = Router({ mergeParams: true });

// base route is "/api/versions"

router.get<{ id: string }>("/", validate(demoParamsSchema, "Invalid demo ID"), versionController.getAllVersions);

router.post<{ id: string }>("/", authenticateJWT, validate(demoParamsSchema, "Invalid demo ID"), versionController.createVersion);

router.get<{ id: string, versionId: string }>("/:versionId", validate(demoParamsSchema, "Invalid demo ID"), validate(versionParamsSchema, "Version number must be a positive integer"), versionController.getVersionById);

//gets the audio file for a specific version of a demo
router.get<{ id: string, versionId: string }>("/:versionId/audio", validate(demoParamsSchema, "Invalid demo ID"), validate(versionParamsSchema, "Version number must be a positive integer"), versionController.getVersionAudio);

export default router;
