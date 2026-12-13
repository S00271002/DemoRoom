import { DemoVersionModel } from "../models/demoVersionModel.js";
import { DemoService } from "./demoService.js";
import { relativeAudioPath } from "../utils/audioPaths.js";

const demoService = new DemoService();

export class DemoVersionService {
    //gets all versions for a specific demo
    async getVersionsByDemoId(demoId: string) {
        return await DemoVersionModel.find({ demoId }).sort({versionNumber:1})
    }

    //gets a specific version of a demo by its demo ID and version number
    async getVersionById(
        demoId: string,
        versionNumber: number
    ) {
        return await DemoVersionModel.findOne({
            demoId,
            versionNumber
        });
    }

    //creates a new version of a specific demo with the given audio file path and change note
    async createDemoVersion(
        demoId: string,
        audioPath: string,
        changeNote: string
    ) {
        const demo = await demoService.getDemoById(demoId);

        if (!demo) {
            throw new Error("Demo not found");
        }

        const latestVersion = await DemoVersionModel
            .findOne({ demoId })
            .sort({ versionNumber: -1 });

        const storedPath = relativeAudioPath(audioPath);
        if (!storedPath) throw new Error("Invalid recording path");

        const demoVersion = new DemoVersionModel({
            demoId,
            versionNumber: (latestVersion?.versionNumber ?? 0) + 1,
            audioPath: storedPath,
            changeNote
        });

        await demoVersion.save();

        demo.currentVersionId = demoVersion._id;
        await demo.save();

        return demoVersion;
    }
}
