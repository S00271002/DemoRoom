import path from "node:path";

// These two older uploads are identical to the bundled Ratchet Crew recording.
const bundledUploads = new Map([
    ["4bb38d80-2612-4b6b-9a78-c245a424c42a.mp3", "ratchet-crew.mp3"],
    ["61671066-51db-41c8-b2fb-77e7662843de.mp3", "ratchet-crew.mp3"]
]);

// Store portable paths and recognise old absolute upload paths from either OS.
export function relativeAudioPath(value: string): string | undefined {
    const stored = value.replaceAll("\\", "/");
    const relative = path.isAbsolute(stored) || path.win32.isAbsolute(stored)
        ? stored.split("/").slice(-2).join("/")
        : stored;

    // Only allow a single MP3 filename directly inside one of the audio folders.
    const match = /^(uploads|recordings)\/([a-zA-Z0-9_-]+\.mp3)$/i.exec(relative);
    if (!match) return undefined;

    const bundled = match[1] === "uploads" && bundledUploads.get(match[2]!);
    return bundled ? `recordings/${bundled}` : relative;
}
