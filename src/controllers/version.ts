import type { Request, Response, RequestHandler } from "express";
import { DemoService } from "../services/demoService.js";
import { DemoVersionService } from "../services/demoVersionService.js";
import { NotFoundError } from "../utils/apperrors.js";
import { BandService } from "../services/bandService.js";
import { versionSchema } from "../models/demoVersionModel.js";
import { unlink } from "fs/promises";
import { relativeAudioPath } from "../utils/audioPaths.js";


const bandService = new BandService();

const demoService = new DemoService();
const demoVersionService = new DemoVersionService();

export class VersionController {

    getAllVersions = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const demo = await demoService.getDemoById(req.params.id);
        
        if (!demo) {
            throw new NotFoundError("Demo not found");
        }
    
        const versions = await demoVersionService.getVersionsByDemoId(demo._id.toString());
        res.json(versions);

    }

    createVersion = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const result = versionSchema.shape.body.safeParse(req.body);

        if (!result.success || !req.file) {
            if (req.file) {
                await unlink(req.file.path);
            }

            res.status(400).json({
                message: "Recording and change note are required",
                errors: result.success ? [] : result.error.issues
            });
            return;
        }

        const version = await demoVersionService.createDemoVersion(
            req.params.id,
            req.file.path,
            result.data.changeNote
        );

        res.status(201).json(version);
    };

    getVersionById = async (req: Request<{ id: string, versionId: string }>, res: Response): Promise<void> => {
        const demoId = req.params.id;
        const versionId = Number(req.params.versionId);
        const demo = await demoService.getDemoById(demoId);

        if (!demo) {
            res.status(404).json({
                message: "Demo not found"
            });
            return;
        }

        const version = await demoVersionService.getVersionById(demoId, versionId);

        if (!version) {
            res.status(404).json({
                message: "Version not found"
            });
            return;
        }

        res.json(version);
    };

    requireBandMember: RequestHandler<{ id: string }> = async (req, res, next) => {
        const userId = req.user!.sub;
        const demo = await demoService.getDemoById(req.params.id);

        if (!demo) {
            throw new NotFoundError("Demo not found");
        }

        const band = await bandService.findBandById(demo.bandId.toString());

        if (!band?.memberIds.some(memberId => memberId.toString() === userId)) {
            res.status(403).json({ message: "You must be a member of this band" });
            return;
        }

        next();
    };

    getVersionAudio = async (req: Request<{ id: string, versionId: string }>, res: Response): Promise<void> => {
        const demoId = req.params.id;
        const versionId = Number(req.params.versionId);
        const version = await demoVersionService.getVersionById(demoId, versionId);

        if (!version) {
            res.status(404).json({
                message: "Version not found"
            });
            return;
        }

        const audioPath = relativeAudioPath(version.audioPath);
        if (!audioPath) throw new NotFoundError("Audio file not found");
        res.sendFile(audioPath, { root: process.cwd() });
    };


}
