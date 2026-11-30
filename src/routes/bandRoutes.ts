import { bandSchema } from "../validation/demoSchemas.js";
import { Router } from "express";
import { createBand, getBandsByUserId } from "../services/bandService.js";

const router = Router({ mergeParams: true });

// base route is "/api/bands"

//creates a new band for the current user 
router.post("/", async (req, res) => {
    const result = bandSchema.safeParse(req.body);

    if (!result.success) {
        return res.status(400).json({
            message: "Invalid band",
            errors: result.error.issues
        });
    }

    const { name } = result.data;
    const userId = req.session.userId;

    if (!userId) {
        return res.status(401).json({ message: "You are not logged in" });
    }

    const band = await createBand(name, userId);
    res.status(201).json(band);
});

//gets all bands for the current user 
router.get("/", async (req, res) => {
    const userId = req.session.userId;

    if (!userId) {
        return res.status(401).json({ message: "You are not logged in" });
    }

    const bands = await getBandsByUserId(userId);
    res.json(bands);
});

export default router;
