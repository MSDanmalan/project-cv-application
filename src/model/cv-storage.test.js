import { describe, expect, it, vi } from "vitest";
import {
    createCertificationEntry,
    createEducationEntry,
    createEmptyCvDocument,
    createLanguageEntry,
    createProjectEntry,
    createSkillEntry,
    createWorkExperienceEntry,
} from "./cv";
import { CV_STORAGE_KEY, loadCvDocument, saveCvDocument, validateCvDocument } from "./cv-storage";

const repeatableSectionFactories = [
    ["education", createEducationEntry],
    ["workExperience", createWorkExperienceEntry],
    ["skills", createSkillEntry],
    ["projects", createProjectEntry],
    ["certifications", createCertificationEntry],
    ["languages", createLanguageEntry],
];

function createMemoryStorage(initialValue = null) {
    let value = initialValue;
    return {
        getItem: vi.fn(() => value),
        setItem: vi.fn((_key, nextValue) => { value = nextValue; }),
        readValue: () => value,
    };
}

describe("CV document storage", () => {
    it("creates a fresh document when no saved data exists", () => {
        const storage = createMemoryStorage();
        const result = loadCvDocument(storage);

        expect(result.status).toBe("Not saved");
        expect(result.document.education).toEqual([]);
        expect(storage.getItem).toHaveBeenCalledWith(CV_STORAGE_KEY);
        expect(storage.setItem).not.toHaveBeenCalled();
    });

    it("restores valid documents without changing entry IDs or content", () => {
        const document = createEmptyCvDocument();
        const education = { ...createEducationEntry(), institution: "City University" };
        const project = { ...createProjectEntry(), name: "Portfolio", technologies: ["React"] };
        document.education.push(education);
        document.projects.push(project);
        const result = loadCvDocument(createMemoryStorage(JSON.stringify(document)));

        expect(result.status).toBe("Saved");
        expect(result.document).toEqual(document);
        expect(result.document.education[0].id).toBe(education.id);
        expect(result.document.projects[0]).toEqual(project);
    });

    it("does not save invalid document structures", () => {
        const document = { ...createEmptyCvDocument(), education: "not an array" };
        const storage = createMemoryStorage();

        expect(validateCvDocument(document)).toMatchObject({ valid: false, reason: "invalid-document" });
        expect(saveCvDocument(document, storage)).toEqual({ saved: false });
        expect(storage.setItem).not.toHaveBeenCalled();
    });

    it("recovers from malformed JSON and invalid document structures", () => {
        expect(loadCvDocument(createMemoryStorage("{" )).status).toBe("Saved CV could not be read");
        expect(loadCvDocument(createMemoryStorage(JSON.stringify({ schemaVersion: 1 }))).status).toBe("Saved CV is invalid");
        expect(loadCvDocument(createMemoryStorage("{" )).document.education).toEqual([]);
    });

    it("rejects unsupported schema versions", () => {
        const document = { ...createEmptyCvDocument(), schemaVersion: 2 };
        const result = loadCvDocument(createMemoryStorage(JSON.stringify(document)));

        expect(result.status).toBe("Saved CV version is not supported");
        expect(result.document.schemaVersion).toBe(1);
    });

    it("rejects entries with invalid IDs or field types", () => {
        const document = createEmptyCvDocument();
        document.education.push({ ...createEducationEntry(), id: "" });

        expect(validateCvDocument(document)).toMatchObject({ valid: false, reason: "invalid-document" });
    });

    it.each(repeatableSectionFactories)("rejects duplicate IDs in %s during validation, loading, and saving", (section, createEntry) => {
        const document = createEmptyCvDocument();
        const firstEntry = createEntry();
        const duplicateEntry = { ...createEntry(), id: firstEntry.id };
        document[section] = [firstEntry, duplicateEntry];
        const serialized = JSON.stringify(document);
        const storage = createMemoryStorage();

        expect(validateCvDocument(document)).toMatchObject({ valid: false, reason: "invalid-document" });
        expect(loadCvDocument(createMemoryStorage(serialized)).status).toBe("Saved CV is invalid");
        expect(saveCvDocument(document, storage)).toEqual({ saved: false });
        expect(storage.setItem).not.toHaveBeenCalled();
    });

    it("accepts identical IDs in different repeatable sections", () => {
        const document = createEmptyCvDocument();
        const education = createEducationEntry();
        const skill = { ...createSkillEntry(), id: education.id };
        document.education.push(education);
        document.skills.push(skill);
        const storage = createMemoryStorage();

        expect(validateCvDocument(document)).toMatchObject({ valid: true });
        expect(saveCvDocument(document, storage)).toEqual({ saved: true });
        expect(loadCvDocument(storage).document).toEqual(document);
    });

    it("handles storage read and write failures", () => {
        const unavailableStorage = {
            getItem: () => { throw new Error("read blocked"); },
            setItem: () => { throw new Error("write blocked"); },
        };

        expect(loadCvDocument(unavailableStorage).status).toBe("Storage unavailable");
        expect(saveCvDocument(createEmptyCvDocument(), unavailableStorage)).toEqual({ saved: false });
    });

    it("saves a valid document under the namespaced key", () => {
        const storage = createMemoryStorage();
        const document = createEmptyCvDocument();

        expect(saveCvDocument(document, storage)).toEqual({ saved: true });
        expect(storage.setItem).toHaveBeenCalledWith(CV_STORAGE_KEY, JSON.stringify(document));
        expect(JSON.parse(storage.readValue())).toEqual(document);
    });

    it("loads and saves documents with unique valid IDs in every section", () => {
        const document = createEmptyCvDocument();
        repeatableSectionFactories.forEach(([section, createEntry]) => {
            document[section].push(createEntry());
        });
        const storage = createMemoryStorage();

        expect(validateCvDocument(document)).toMatchObject({ valid: true });
        expect(saveCvDocument(document, storage)).toEqual({ saved: true });
        expect(loadCvDocument(storage)).toMatchObject({ status: "Saved", document });
    });
});
