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
        const result = demoDetailsSchema.shape.body.safeParse({ //ensures the demo details are valid according to the schema
            ...body,
            tempo: body.tempo ? Number(body.tempo) : undefined
        });

        if (!result.success || !req.file) {
            await demoService.removeUpload(req.file?.path); //removes the uploaded file if validation fails
            res.status(400).json({
                message: "Demo details and an MP3 recording are required",
                errors: result.success ? [] : result.error.issues
            });
            return;
        }

        const userId = req.user!.sub;

        const { title, description, bandId, tempo, key } = result.data;
        let createdDemoId: string | undefined; // keeps track of the created demo ID so it can be cleaned up if something goes wrong

        try { //tries to create the demo and its initial version, and cleans up if something goes wrong
            const band = await bandService.findBandById(bandId);
            if (!band) { //checks the band exists
                await demoService.removeUpload(req.file.path);
                res.status(404).json({message: "Band not found"});
                return;
            }

            if (!band.memberIds.some(memberId => memberId.toString() === userId)) { //checks the user is a member of the band
                await demoService.removeUpload(req.file.path);
                res.status(403).json({message: "You must be a member of this band"});
                return;
            }

            const demo = await demoService.createDemo(title, description, userId, bandId, tempo, key);

            createdDemoId = demo._id.toString();

            //creates the first version of the demo with the uploaded audio file
            const firstVersion = await demoVersionService.createDemoVersion(createdDemoId, req.file.path, "Initial version");
            const updatedDemo = await demoService.getDemoById(createdDemoId);

            res.status(201).json({demo: updatedDemo, firstVersion});

        } catch (error) {
            if (createdDemoId) { //if demo was created but an error occurred later, it cleans up the created demo
                try {
                    await demoService.deleteDemo(createdDemoId);
                } catch (cleanupError) {
                    console.error("Could not clean up incomplete demo");
                }
            }
            await demoService.removeUpload(req.file.path);
            throw error;
        }
    };

    getDemoById = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const demo = await demoService.getDemoById(req.params.id);
        res.json(demo);
    };

    updateDemo = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        //ensures the demo details are valid according to the schema, but doesnt check the bandId since it shouldn't be changed
        const result = req.body;
        const demo = await demoService.getDemoById(req.params.id);

        if (!demo) {
            throw new NotFoundError("Demo not found");
        }
        
        demo.title = result.data.title;
        demo.description = result.data.description;
        demo.set("tempo", result.data.tempo);
        demo.set("key", result.data.key);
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
