import { BandService }from '../services/bandService.js';
import type { Request, Response } from "express";
import { Types } from "mongoose";

const bandService = new BandService();

export class BandController {

    //gets all bands for current user
    getBands = async(req: Request, res: Response): Promise<void> =>{
        
        const userId = req.session.userId;

        if (!userId) {
            res.status(401).json({ message: "You are not logged in" });
            return;
        }
        const bands = await bandService.getBandsByUserId(userId);
        res.status(200).json(bands);
    };

    getBandById = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const userId = req.session.userId;

        if (!userId) {
            res.status(401).json({ message: "You are not logged in" });
            return;
        }

        const band = await bandService.getBandById(req.params.id);

        const isMember = band.memberIds.some(
            (memberId) => memberId.toString() === userId
        );

        if (!isMember) {
            res.status(403).json({ message: "You must be a member of this band" });
            return;
        }

        res.status(200).json(band);
    };

    createBand = async (req: Request, res: Response): Promise<void> => {
        const userId = req.session.userId;

        if (!userId) {
            res.status(401).json({ message: "You are not logged in" });
            return;
        }

        const { name } = req.body;
        const ownerId = new Types.ObjectId(userId);

        const band = await bandService.createBand({
            name,
            ownerId,
            memberIds: [ownerId]
        });

        res.status(201).json(band);
    };
}
