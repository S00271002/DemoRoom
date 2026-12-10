import type { HydratedDocument } from "mongoose";
import { BandModel, type IBand } from "../models/bandModel.js";
import { NotFoundError } from "../utils/apperrors.js";


export class BandService {

    async getBands() {
        return await BandModel.find();
    }

    //creates a new band with the given name and owner ID
    async createBand(bandData: IBand): Promise<HydratedDocument<IBand>> {
        const band = new BandModel(bandData);
        return await band.save();
        
    }

    //gets a specific band by its ID
    async getBandById(id: string): Promise<HydratedDocument<IBand>> {
        const band = await this.findBandById(id);
        if (!band) {
            throw new NotFoundError("Band not found");
        }
        return band;
    }

    async findBandById(id: string) {
        return await BandModel.findById(id);
    }

    //gets all bands that a specific user is a member of
    async getBandsByUserId(userId: string) {
        return await BandModel.find({
            memberIds: userId
        });
    }
}

