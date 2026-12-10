import { createBandSchema } from "../models/bandModel.js";
import { Router } from "express";
import { BandController } from "../controllers/band.js";
import {validate} from '../middleware/validate.middleware.js';

const router = Router({ mergeParams: true });
const bandController = new BandController();

// base route is "/api/bands"


router.get("/", bandController.getBands);

router.get("/:id", validate(createBandSchema), bandController.getBandById);

router.post("/", validate(createBandSchema), bandController.createBand);

export default router;



//creates a new band for the current user 
router.post("/", async (req, res) => {
    
});

//gets all bands for the current user 
router.get("/", async (req, res) => {
    

    const bands = await getBandsByUserId(userId);
    res.json(bands);
});

export default router;
