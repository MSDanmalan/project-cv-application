export function getCvBackupFilename(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `cv-backup-${year}-${month}-${day}.json`;
}

export function downloadCvBackup(cvDocument, options = {}) {
    let anchor;
    let objectUrl;

    try {
        const documentApi = options.documentApi ?? globalThis.document;
        const urlApi = options.urlApi ?? globalThis.URL;
        const BlobConstructor = options.BlobConstructor ?? globalThis.Blob;
        const filename = getCvBackupFilename(options.date ?? new Date());
        const json = JSON.stringify(cvDocument, null, 2);
        const blob = new BlobConstructor([json], { type: "application/json" });

        objectUrl = urlApi.createObjectURL(blob);
        anchor = documentApi.createElement("a");
        anchor.href = objectUrl;
        anchor.download = filename;
        anchor.style.display = "none";
        documentApi.body.appendChild(anchor);
        anchor.click();

        return { success: true, filename };
    } catch {
        return { success: false };
    } finally {
        try {
            anchor?.remove();
        } catch {
            // Removing the temporary link must not interrupt the application.
        }
        if (objectUrl) {
            try {
                (options.urlApi ?? globalThis.URL).revokeObjectURL(objectUrl);
            } catch {
                // Cleanup failures must not interrupt the application or the download.
            }
        }
    }
}
