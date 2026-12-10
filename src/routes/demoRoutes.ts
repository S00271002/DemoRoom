import { Router } from "express";
import { createDemo, deleteDemo, getAllDemos, getDemoById } from "../services/demoService.js";
import { createDemoVersion } from "../services/demoVersionService.js";
import { getBandById } from "../services/bandService.js";
import { audioUpload } from "../middleware/audioUpload.js";
import { validate } from "../middleware/validate.middleware.js";
import { demoParamsSchema, updateDemoSchema, demoPatchSchema } from "../models/demoModel.js";
import { removeUpload } from "../services/demoService.js";
import type { RequestHandler } from "express";
import {DemoController} from "../controllers/demo.ts";

const demoController = new DemoController();
const router = Router({ mergeParams: true });

// base route is "/api/demos"

router.get("/", async (req, res) => {
    const demos = await getAllDemos();
    res.json(demos);
});

const requireDemoCreator: RequestHandler<{ id: string }> = async (req, res, next) => { //requires you to be the creator of the demo to make changes 
    const userId = req.session?.userId;

    if (!userId) {
        res.status(401).json({ message: "You are not logged in" });
        return;
    }

    const demo = await getDemoById(req.params.id);

    if (!demo) {
        res.status(404).json({ message: "Demo not found" });
        return;
    }

    if (demo.userId.toString() !== userId) {
        res.status(403).json({ message: "Only the demo creator can edit or delete it" });
        return;
    }

    next();
};

//creates a new demo with an initial version
router.post("/", audioUpload.single("audio"), async (req, res) => {
    
    }
});

//gets a specific demo by its ID
router.get<{id: string}>("/:id", validate(demoParamsSchema, "Invalid demo ID"), async (req, res) => {
    const demo = await getDemoById(req.params.id);
    if (!demo) {
        return res.status(404).json({message: "Demo not found"});
    }
    res.json(demo);
});



//updates all of a specific demo's details by its ID
router.put<{id: string}>("/:id", validate(demoParamsSchema, "Invalid demo ID"), requireDemoCreator, async (req, res) => {
    //ensures the demo details are valid according to the schema, but doesnt check the bandId since it shouldn't be changed
    const result = updateDemoSchema.shape.body.safeParse(req.body);
    if (!result.success) {
        return res.status(400).json({message: "Invalid demo details", errors: result.error.issues});
    }

    const demo = await getDemoById(req.params.id);
    if (!demo) {
        return res.status(404).json({message: "Demo not found"});
    }

    demo.title = result.data.title;
    demo.description = result.data.description;
    demo.set("tempo", result.data.tempo);
    demo.set("key", result.data.key);
    await demo.save();
    res.json(demo);
});

//updates a specific demo's details by its ID, but only the fields that are provided in the request body
router.patch<{id: string}>("/:id", validate(demoParamsSchema, "Invalid demo ID"), requireDemoCreator, async (req, res) => {
    const result = demoPatchSchema.shape.body.safeParse(req.body);
    if (!result.success) {
        return res.status(400).json({message: "Invalid demo changes", errors: result.error.issues});
    }

    const demo = await getDemoById(req.params.id);
    if (!demo) {
        return res.status(404).json({message: "Demo not found"});
    }

    demo.set(result.data);
    await demo.save();
    res.json(demo);
});

//deletes a specific demo by its ID
router.delete<{id: string}>("/:id", validate(demoParamsSchema, "Invalid demo ID"), requireDemoCreator, async (req, res) => {
    const deleted = await deleteDemo(req.params.id);
    if (!deleted) {
        return res.status(404).json({message: "Demo not found"});
    }
    res.status(204).send();
});

export default router;
