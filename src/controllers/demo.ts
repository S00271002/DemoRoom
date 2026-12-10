import { Request, Response } from "express";
import {createDemo, deleteDemo, demoService, getDemoById, removeUpload} from "../services/demoService.ts";
import { demoDetailsSchema } from "../models/demoModel.js";
import { getBandById } from "../services/bandService.js";
import { createDemoVersion } from "../services/demoVersionService.js";

const demoService = new demoService();


export class DemoController {
    //gets all demos in the database
    async getAllDemos(req: Request, res: Response) {
        try {
            const demos = await demoService.getAllDemos();
            res.json(demos);
        } catch (error) {
            console.error("Error fetching demos:", error);
            res.status(500).json({ message: "Internal server error" });
        }
    }

    async createDemo(req: Request, res: Response) {

        try{

            const body = req.body ?? {};
            const result = demoDetailsSchema.shape.body.safeParse({ //ensures the demo details are valid according to the schema
                ...body,
                tempo: body.tempo ? Number(body.tempo) : undefined
            });

            if (!result.success || !req.file) {
                await removeUpload(req.file?.path); //removes the uploaded file if validation fails
                return res.status(400).json({
                    message: "Demo details and an MP3 recording are required",
                    errors: result.success ? [] : result.error.issues
                });
            }

            const userId = req.session?.userId;

            if (!userId) {
                await removeUpload(req.file.path);
                return res.status(401).json({ message: "You are not logged in" });
            }

            const { title, description, bandId, tempo, key } = result.data; 
            let createdDemoId: string | undefined; // keeps track of the created demo ID so it can be cleaned up if something goes wrong

            try { //tries to create the demo and its initial version, and cleans up if something goes wrong
                const band = await getBandById(bandId);
                if (!band) { //checks the band exists
                    await removeUpload(req.file.path);
                    return res.status(404).json({message: "Band not found"});
                }

                if (!band.memberIds.some(memberId => memberId.toString() === userId)) { //checks the user is a member of the band
                    await removeUpload(req.file.path);
                    return res.status(403).json({message: "You must be a member of this band"});
                }

                const demo = await createDemo(title, description, userId, bandId, tempo, key);

                createdDemoId = demo._id.toString();

                //creates the first version of the demo with the uploaded audio file
                const firstVersion = await createDemoVersion(createdDemoId, req.file.path, "Initial version");
                const updatedDemo = await getDemoById(createdDemoId);

            }

         

            res.status(201).json({demo: updatedDemo, firstVersion});

        } catch (error) {
            if (createdDemoId) { //if demo was created but an error occurred later, it cleans up the created demo
                try {
                    await deleteDemo(createdDemoId);
                } catch (cleanupError) {
                    console.error("Could not clean up incomplete demo");
                }
            }
            await removeUpload(req.file.path);
            throw error;
