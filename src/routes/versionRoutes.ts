import { versionParamsSchema, versionSchema } from "../models/demoVersionModel.js";
import { Router } from "express";
import { DemoService } from "../services/demoService.js";
import { DemoVersionService } from "../services/demoVersionService.js";
import { audioUpload } from "../middleware/audioUpload.js";
import { unlink } from "node:fs/promises";
import { validate } from "../middleware/validate.middleware.js";
import { demoParamsSchema } from "../models/demoModel.js";
import { BandService } from "../services/bandService.js";

const demoService = new DemoService();
const demoVersionService = new DemoVersionService();
const bandService = new BandService();

const router = Router({ mergeParams: true });

// base route is "/api/versions"

//gets all versions for a specific demo
router.get<{ id: string }>("/", validate(demoParamsSchema, "Invalid demo ID"), async (req, res) => {
    const demo = await demoService.getDemoById(req.params.id);

    if (!demo) {
        return res.status(404).json({
            message: "Demo not found"
        });
    }

    const versions = await demoVersionService.getVersionsByDemoId(demo._id.toString());
    res.json(versions);
});

//creates a new version for a specific demo
router.post<{ id: string }>(
    "/",
    validate(demoParamsSchema, "Invalid demo ID"),
    async (req, res, next) => {
        const userId = req.session?.userId;

        if (!userId) {
            return res.status(401).json({ message: "You are not logged in" });
        }

        const demo = await demoService.getDemoById(req.params.id);

        if (!demo) {
            return res.status(404).json({ message: "Demo not found" });
        }

        const band = await bandService.findBandById(demo.bandId.toString());

        if (!band?.memberIds.some(memberId => memberId.toString() === userId)) {
            return res.status(403).json({ message: "You must be a member of this band" });
        }

        next();
    },
    audioUpload.single("audio"),
    async (req, res) => {
        const result = versionSchema.shape.body.safeParse(req.body);

        if (!result.success || !req.file) {
            if (req.file) {
                await unlink(req.file.path);
            }

            return res.status(400).json({
                message: "Recording and change note are required",
                errors: result.success ? [] : result.error.issues
            });
        }

        const demoVersion = await demoVersionService.createDemoVersion(
            req.params.id,
            req.file.path,
            result.data.changeNote
        );

        res.status(201).json(demoVersion);
    }
);

//gets a specific version of a demo by its version number
router.get<{ id: string, versionId: string }>("/:versionId", validate(demoParamsSchema, "Invalid demo ID"), validate(versionParamsSchema, "Version number must be a positive integer"), async (req, res) => {
    const demoId = req.params.id;
    const versionId = Number(req.params.versionId);
    const demo = await demoService.getDemoById(demoId);

    if (!demo) {
        return res.status(404).json({
            message: "Demo not found"
        });
    }

    const version = await demoVersionService.getVersionById(demoId, versionId);

    if (!version) {
        return res.status(404).json({
            message: "Version not found"
        });
    }

    res.json(version);
});

//gets the audio file for a specific version of a demo
router.get<{ id: string, versionId: string }>("/:versionId/audio", validate(demoParamsSchema, "Invalid demo ID"), validate(versionParamsSchema, "Version number must be a positive integer"), async (req, res) => {
    const demoId = req.params.id;
    const versionId = Number(req.params.versionId);
    const version = await demoVersionService.getVersionById(demoId, versionId);

    if (!version) {
        return res.status(404).json({
            message: "Version not found"
        });
    }

    res.sendFile(version.audioPath);
});

export default router;
