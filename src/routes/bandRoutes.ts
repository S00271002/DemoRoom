import { authenticateJWT } from "../middleware/auth.middleware.js";
import { bandParamsSchema, createBandSchema } from "../models/bandModel.js";
import { Router } from "express";
import { BandController } from "../controllers/band.js";
import {validate} from '../middleware/validate.middleware.js';

const router = Router({ mergeParams: true });
const bandController = new BandController();

// base route is "/api/bands"


router.get("/", authenticateJWT, bandController.getBands);

router.get("/:id", authenticateJWT, validate(bandParamsSchema), bandController.getBandById);

router.post("/", authenticateJWT, validate(createBandSchema), bandController.createBand);

export default router;
