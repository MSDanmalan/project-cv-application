import { describe, expect, it } from "vitest";
import { createEmptyCvDocument, createEducationEntry } from "./cv";
import { readCvBackupFile } from "./cv-import";

function createJsonFile(contents) {
    return new File([contents], "cv-backup.json", { type: "application/json" });
}

describe("CV JSON backup import parsing", () => {
    it("accepts a valid document and preserves its metadata, fields, and entry IDs", async () => {
        const document = createEmptyCvDocument();
        const education = { ...createEducationEntry(), institution: "North Star University" };
        document.title = "Ada's CV";
        document.personalInfo.fullName = "Ada Lovelace";
        document.professionalSummary = "Engineer and mathematician.";
        document.education.push(education);

        const result = await readCvBackupFile(createJsonFile(JSON.stringify(document)));

        expect(result).toEqual({ success: true, document });
        expect(result.document.education[0].id).toBe(education.id);
        expect(result.document.createdAt).toBe(document.createdAt);
        expect(result.document.updatedAt).toBe(document.updatedAt);
    });

    it("rejects invalid JSON", async () => {
        const result = await readCvBackupFile(createJsonFile("{"));

        expect(result).toEqual({ success: false, error: "The selected file does not contain valid JSON." });
    });

    it("rejects invalid document structures", async () => {
        const result = await readCvBackupFile(createJsonFile(JSON.stringify({ schemaVersion: 1 })));

        expect(result).toEqual({ success: false, error: "The selected file is not a valid CV backup." });
    });

    it("rejects unsupported schema versions", async () => {
        const document = { ...createEmptyCvDocument(), schemaVersion: 2 };
        const result = await readCvBackupFile(createJsonFile(JSON.stringify(document)));

        expect(result).toEqual({
            success: false,
            error: "This CV backup uses an unsupported schema version.",
        });
    });

    it("handles file-reading errors", async () => {
        const result = await readCvBackupFile({});

        expect(result).toEqual({
            success: false,
            error: "Could not read the selected file. Please try again.",
        });
    });
});
