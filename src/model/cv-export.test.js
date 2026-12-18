import { describe, expect, it, vi } from "vitest";
import { createEmptyCvDocument, createEducationEntry } from "./cv";
import { downloadCvBackup, getCvBackupFilename } from "./cv-export";

function readBlob(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blob);
    });
}

describe("CV JSON backup export", () => {
    it("creates a date-stamped filename using the local date", () => {
        const date = new Date(2025, 0, 9);

        expect(getCvBackupFilename(date)).toBe("cv-backup-2025-01-09.json");
    });

    it("downloads the complete document as indented JSON and cleans up browser resources", async () => {
        const cvDocument = createEmptyCvDocument();
        const education = { ...createEducationEntry(), institution: "North Star University" };
        cvDocument.personalInfo.fullName = "Ada Lovelace";
        cvDocument.education.push(education);

        const anchor = {
            click: vi.fn(),
            remove: vi.fn(),
            style: {},
        };
        const documentApi = {
            createElement: vi.fn(() => anchor),
            body: { appendChild: vi.fn() },
        };
        let downloadedBlob;
        const urlApi = {
            createObjectURL: vi.fn((blob) => {
                downloadedBlob = blob;
                return "blob:cv-backup";
            }),
            revokeObjectURL: vi.fn(),
        };
        const date = new Date(2025, 0, 9);

        const result = downloadCvBackup(cvDocument, { documentApi, urlApi, date });

        expect(result).toEqual({ success: true, filename: "cv-backup-2025-01-09.json" });
        expect(documentApi.body.appendChild).toHaveBeenCalledWith(anchor);
        expect(anchor.download).toBe("cv-backup-2025-01-09.json");
        expect(anchor.href).toBe("blob:cv-backup");
        expect(anchor.click).toHaveBeenCalledOnce();
        expect(anchor.remove).toHaveBeenCalledOnce();
        expect(urlApi.revokeObjectURL).toHaveBeenCalledWith("blob:cv-backup");
        expect(downloadedBlob.type).toBe("application/json");
        const exportedJson = await readBlob(downloadedBlob);
        expect(exportedJson).toBe(JSON.stringify(cvDocument, null, 2));
        expect(JSON.parse(exportedJson)).toEqual(cvDocument);
        expect(cvDocument.education[0].id).toBe(education.id);
    });

    it("returns a failure result when the browser cannot create a download URL", () => {
        const documentApi = {
            createElement: vi.fn(),
            body: { appendChild: vi.fn() },
        };
        const urlApi = { createObjectURL: vi.fn(() => { throw new Error("download unavailable"); }) };

        const result = downloadCvBackup(createEmptyCvDocument(), { documentApi, urlApi });

        expect(result).toEqual({ success: false });
        expect(documentApi.createElement).not.toHaveBeenCalled();
    });
});
