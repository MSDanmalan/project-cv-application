import { createEmptyCvDocument } from "./cv";

export const CV_STORAGE_KEY = "cv-builder:document";
const SUPPORTED_SCHEMA_VERSION = 1;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const stringFields = (value, fields) => fields.every((field) => typeof value[field] === "string");
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const hasId = (entry) => isRecord(entry) && typeof entry.id === "string" && UUID_PATTERN.test(entry.id);
const entriesMatch = (entries, textFields, booleanFields = [], arrayFields = []) => {
    if (!Array.isArray(entries)) return false;

    const seenIds = new Set();
    return entries.every((entry) => {
        if (!hasId(entry) || seenIds.has(entry.id.toLowerCase())) return false;
        seenIds.add(entry.id.toLowerCase());

        return stringFields(entry, textFields)
            && booleanFields.every((field) => typeof entry[field] === "boolean")
            && arrayFields.every((field) => Array.isArray(entry[field]) && entry[field].every((item) => typeof item === "string"));
    });
};

export function validateCvDocument(value) {
    if (!isRecord(value)) return { valid: false, reason: "invalid-document" };
    if (value.schemaVersion !== SUPPORTED_SCHEMA_VERSION) return { valid: false, reason: "unsupported-version" };
    if (
        typeof value.id !== "string" || !UUID_PATTERN.test(value.id)
        || typeof value.title !== "string"
        || typeof value.createdAt !== "string"
        || typeof value.updatedAt !== "string"
        || !isRecord(value.personalInfo)
        || !stringFields(value.personalInfo, ["fullName", "email", "phone", "address", "website", "linkedInUrl", "githubUrl"])
        || typeof value.professionalSummary !== "string"
        || !entriesMatch(value.education, ["institution", "degree", "fieldOfStudy", "location", "startDate", "endDate"], ["isCurrent"])
        || !entriesMatch(value.workExperience, ["company", "jobTitle", "location", "employmentType", "startDate", "endDate", "responsibilities"], ["isCurrent"])
        || !entriesMatch(value.skills, ["name", "category", "level"])
        || !entriesMatch(value.projects, ["name", "role", "description", "url", "startDate", "endDate"], [], ["technologies"])
        || !entriesMatch(value.certifications, ["name", "issuer", "issueDate", "expiryDate", "credentialId", "credentialUrl"])
        || !entriesMatch(value.languages, ["name", "proficiency"])
    ) {
        return { valid: false, reason: "invalid-document" };
    }

    return { valid: true, document: value };
}

function getStorage(storage) {
    return storage ?? globalThis.localStorage;
}

export function loadCvDocument(storage) {
    try {
        const serialized = getStorage(storage).getItem(CV_STORAGE_KEY);
        if (serialized === null) {
            return { document: createEmptyCvDocument(), status: "Not saved" };
        }

        let storedDocument;
        try {
            storedDocument = JSON.parse(serialized);
        } catch {
            return { document: createEmptyCvDocument(), status: "Saved CV could not be read" };
        }

        const validation = validateCvDocument(storedDocument);
        if (!validation.valid) {
            const status = validation.reason === "unsupported-version"
                ? "Saved CV version is not supported"
                : "Saved CV is invalid";
            return { document: createEmptyCvDocument(), status };
        }

        return { document: validation.document, status: "Saved" };
    } catch {
        return { document: createEmptyCvDocument(), status: "Storage unavailable" };
    }
}

export function saveCvDocument(document, storage) {
    try {
        const validation = validateCvDocument(document);
        if (!validation.valid) return { saved: false };
        getStorage(storage).setItem(CV_STORAGE_KEY, JSON.stringify(document));
        return { saved: true };
    } catch {
        return { saved: false };
    }
}
