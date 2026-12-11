import type { Request, RequestHandler, Response } from "express";
import { demoDetailsSchema } from "../models/demoModel.js";
import { BandService } from "../services/bandService.js";
import { DemoService } from "../services/demoService.js";
import { DemoVersionService } from "../services/demoVersionService.js";
import { NotFoundError } from "../utils/apperrors.js";

const bandService = new BandService();
const demoService = new DemoService();
const demoVersionService = new DemoVersionService();

export class DemoController {
    getAllDemos = async (_req: Request, res: Response): Promise<void> => {
        const demos = await demoService.getAllDemos();
        res.json(demos);
    };

    createDemo = async (req: Request, res: Response): Promise<void> => {
        const body = req.body ?? {};
        const result = demoDetailsSchema.shape.body.safeParse({
            ...body,
            tempo: body.tempo ? Number(body.tempo) : undefined
        });

        const file = req.file;

        if (!result.success || !file) {
            await demoService.removeUpload(file?.path);
            res.status(400).json({
                message: "Demo details and an MP3 recording are required",
                errors: result.success ? [] : result.error.issues
            });
            return;
        }

        const { title, description, bandId, tempo, key } = result.data;
        const userId = req.user!.sub;
        let createdDemoId: string | undefined;

        try {
            const band = await bandService.findBandById(bandId);

            if (!band) {
                await demoService.removeUpload(file.path);
                res.status(404).json({ message: "Band not found" });
                return;
            }

            if (!band.memberIds.some(memberId => memberId.toString() === userId)) {
                await demoService.removeUpload(file.path);
                res.status(403).json({ message: "You must be a member of this band" });
                return;
            }

            const demo = await demoService.createDemo(
                title,
                description,
                userId,
                bandId,
                tempo,
                key
            );

            createdDemoId = demo._id.toString();

            const firstVersion = await demoVersionService.createDemoVersion(
                createdDemoId,
                file.path,
                "Initial version"
            );
            const updatedDemo = await demoService.getDemoById(createdDemoId);

            res.status(201).json({ demo: updatedDemo, firstVersion });
        } catch (error) {
            if (createdDemoId) {
                try {
                    await demoService.deleteDemo(createdDemoId);
                } catch {
                    console.error("Could not clean up incomplete demo");
                }
            }

            await demoService.removeUpload(file.path);
            throw error;
        }
    };

    getDemoById = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const demo = await demoService.getDemoById(req.params.id);

        if (!demo) {
            throw new NotFoundError("Demo not found");
        }

        res.json(demo);
    };

    updateDemo = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        //ensures the demo details are valid according to the schema, but doesnt check the bandId since it shouldn't be changed
        const demo = await demoService.getDemoById(req.params.id);

        if (!demo) {
            throw new NotFoundError("Demo not found");
        }
        
        const { title, description, tempo, key } = req.body;

        demo.title = title;
        demo.description = description;
        demo.set("tempo", tempo);
        demo.set("key", key);
        await demo.save();
        res.json(demo);
    }

    patchDemo = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const demo = await demoService.getDemoById(req.params.id);

        if (!demo) {
            throw new NotFoundError("Demo not found");
        }

        demo.set(req.body);
        await demo.save();
        res.json(demo);
    };

    deleteDemo = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const deleted = await demoService.deleteDemo(req.params.id);
        if (!deleted) {
            throw new NotFoundError("Demo not deleted");
        }
        res.status(204).send();
    };

    requireDemoCreator: RequestHandler<{ id: string }> = async (req, res, next) => { //requires you to be the creator of the demo to make changes 
        const userId = req.user!.sub;
    
        const demo = await demoService.getDemoById(req.params.id);
    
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

}
