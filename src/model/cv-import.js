import { validateCvDocument } from "./cv-storage";

function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        try {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.onabort = () => reject(new Error("File reading was cancelled."));
            reader.readAsText(file);
        } catch (error) {
            reject(error);
        }
    });
}

export async function readCvBackupFile(file) {
    let contents;
    try {
        contents = await readFileAsText(file);
    } catch {
        return { success: false, error: "Could not read the selected file. Please try again." };
    }

    let parsedDocument;
    try {
        parsedDocument = JSON.parse(contents);
    } catch {
        return { success: false, error: "The selected file does not contain valid JSON." };
    }

    const validation = validateCvDocument(parsedDocument);
    if (!validation.valid) {
        const error = validation.reason === "unsupported-version"
            ? "This CV backup uses an unsupported schema version."
            : "The selected file is not a valid CV backup.";
        return { success: false, error };
    }

    return { success: true, document: validation.document };
}
