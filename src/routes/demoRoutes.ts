import { authenticateJWT } from "../middleware/auth.middleware.js";
import { Router } from "express";
import { DemoService } from "../services/demoService.js";
import { audioUpload } from "../middleware/audioUpload.js";
import { validate } from "../middleware/validate.middleware.js";
import { demoParamsSchema, updateDemoSchema, demoPatchSchema } from "../models/demoModel.js";
import type { RequestHandler } from "express";
import { DemoController } from "../controllers/demo.js";

const demoService = new DemoService();

const demoController = new DemoController();
const router = Router({ mergeParams: true });

// base route is "/api/demos"

router.get("/", demoController.getAllDemos);

//creates a new demo with an initial version
router.post("/", authenticateJWT, audioUpload.single("audio"), demoController.createDemo);

//gets a specific demo by its ID
router.get<{id: string}>("/:id", validate(demoParamsSchema, "Invalid demo ID"), demoController.getDemoById);

//updates a specific demo's details by its ID
router.put<{id: string}>("/:id", authenticateJWT, validate(demoParamsSchema, "Invalid demo ID"), demoController.requireDemoCreator, demoController.updateDemo);

//updates a specific demo's details by its ID, but only the fields that are provided in the request body
router.patch<{id: string}>("/:id", authenticateJWT, validate(demoParamsSchema, "Invalid demo ID"), validate(demoPatchSchema, "Invalid demo changes") , demoController.requireDemoCreator, demoController.patchDemo);

router.delete<{id: string}>("/:id", authenticateJWT, validate(demoParamsSchema, "Invalid demo ID"), demoController.requireDemoCreator, demoController.deleteDemo);

export default router;
