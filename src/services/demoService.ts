import { DemoModel } from "../models/demoModel.js";
import { DemoVersionModel } from "../models/demoVersionModel.js";
import { CommentModel } from "../models/commentModel.js";
import { unlink } from "node:fs/promises";
import { relativeAudioPath } from "../utils/audioPaths.js";

export class DemoService {
    //gets all demos in the database
    async getAllDemos() {
        return await DemoModel.find();
    }

    //gets a specific demo by its ID
    async getDemoById(id: string) {
        return await DemoModel.findById(id);
    }

    //creates a demo for the supplied user and band
    async createDemo(title: string, description: string, userId: string, bandId: string, tempo?: number, key?: string) {
        const demo = new DemoModel({
            title,
            description,
            userId,
            bandId
        });

        if (tempo !== undefined) {
            demo.tempo = tempo;
        }

        if (key !== undefined && key.trim() !== "") {
            demo.key = key.trim();
        }

        return await demo.save();
    }

    //deletes a specific demo by its ID, along with all of its versions and comments
    async deleteDemo(id: string) {
        const demo = await DemoModel.findById(id);

        if (!demo) {
            return false;
        }

        const versions = await DemoVersionModel.find({demoId: id});
        const versionIds = versions.map(version => version._id);

        await CommentModel.deleteMany({versionId: {$in: versionIds}});
        await DemoVersionModel.deleteMany({demoId: id});
        await DemoModel.deleteOne({_id: id});

        for (const version of versions) {
            const audioPath = relativeAudioPath(version.audioPath);
            if (!audioPath?.startsWith("uploads/")) continue;
            try {
                await unlink(audioPath);
            } catch (error) {
                const fileError = error as NodeJS.ErrnoException;

                if (fileError.code !== "ENOENT") {
                    console.error("Audio cleanup failed:", fileError.code);
                }
            }
        }

        return true;
    }

    // removes audio file when error occurs during a method
    async removeUpload(audioPath?: string) {
        if (!audioPath) return;

        try {
            await unlink(audioPath);
        } catch (error) {
            console.error("Could not remove uploaded audio");
        }
    }

    
}
