import { StrictMode } from "react";
import { readFileSync } from "node:fs";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import {
    createCertificationEntry,
    createEducationEntry,
    createEmptyCvDocument,
    createLanguageEntry,
    createProjectEntry,
    createSkillEntry,
    createWorkExperienceEntry,
} from "./model/cv";
import { CV_STORAGE_KEY } from "./model/cv-storage";
import { getCvBackupFilename } from "./model/cv-export";

const appStyles = readFileSync("src/App.css", "utf8");

function renderApp() {
    return render(
        <StrictMode>
            <App />
        </StrictMode>
    );
}

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.style.overflow = "";
    window.localStorage.clear();
});

function readBlob(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(blob);
    });
}

function createPopulatedDocument() {
    const cvDocument = createEmptyCvDocument();
    cvDocument.personalInfo = {
        fullName: "Ada Lovelace",
        email: "ada@example.com",
        phone: "+1 555 0100",
        address: "London",
        website: "https://ada.example",
        linkedInUrl: "https://linkedin.example/ada",
        githubUrl: "https://github.example/ada",
    };
    cvDocument.professionalSummary = "Engineer and mathematician.";
    cvDocument.education.push({ ...createEducationEntry(), institution: "North Star University" });
    cvDocument.workExperience.push({ ...createWorkExperienceEntry(), company: "Analytical Engines" });
    cvDocument.skills.push({ ...createSkillEntry(), name: "Programming" });
    cvDocument.projects.push({ ...createProjectEntry(), name: "Difference Engine", technologies: ["React", "Vite"] });
    cvDocument.certifications.push({ ...createCertificationEntry(), name: "Systems Design" });
    cvDocument.languages.push({ ...createLanguageEntry(), name: "English" });
    return cvDocument;
}

function createImportFile(contents, filename = "cv-backup.json") {
    return new File([contents], filename, { type: "application/json" });
}

function openEditor() {
    expect(screen.getByRole("region", { name: "Edit your CV" })).toBeInTheDocument();
}

async function openFileActions(user) {
    await user.click(screen.getByRole("button", { name: "CV file actions" }));
}

async function openSection(user, title) {
    const trigger = screen.getByRole("button", { name: title });
    await user.click(trigger);
    return trigger;
}

function getEntryGroup(title, index = 1) {
    return screen.getByRole("group", { name: `${title} entry ${index}` });
}

describe("CV editor integration", () => {
    it("restores a saved document and preserves its entry IDs on subsequent edits", async () => {
        const user = userEvent.setup();
        const savedDocument = createEmptyCvDocument();
        const education = { ...createEducationEntry(), institution: "Restored University" };
        savedDocument.education.push(education);
        window.localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(savedDocument));
        const setItemSpy = vi.spyOn(Storage.prototype, "setItem");

        renderApp();

        expect(screen.getByText("Restored University")).toBeInTheDocument();
        expect(screen.getByRole("status")).toHaveTextContent("Saved");
        expect(setItemSpy).not.toHaveBeenCalled();
        await openEditor(user);
        await openSection(user, "Education");
        const entry = getEntryGroup("Education");
        expect(within(entry).getByLabelText("Institution")).toHaveValue("Restored University");
        await user.type(within(entry).getByLabelText("Institution"), " Updated");

        expect(setItemSpy).toHaveBeenCalled();
        expect(JSON.parse(window.localStorage.getItem(CV_STORAGE_KEY)).education[0].id).toBe(education.id);
    });

    it("saves document edits automatically and reports a successful save", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Personal Info");
        await user.type(screen.getByLabelText("Name"), "Ada Lovelace");

        expect(screen.getByRole("heading", { name: "Ada Lovelace" })).toBeInTheDocument();
        expect(JSON.parse(window.localStorage.getItem(CV_STORAGE_KEY)).personalInfo.fullName).toBe("Ada Lovelace");
        expect(screen.getByRole("status")).toHaveTextContent("Saved");
    });

    it("remains usable and reports a failure when localStorage cannot save", async () => {
        const user = userEvent.setup();
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new Error("storage is unavailable");
        });
        renderApp();

        await openEditor(user);
        await openSection(user, "Personal Info");
        await user.type(screen.getByLabelText("Name"), "Grace Hopper");

        expect(screen.getByRole("heading", { name: "Grace Hopper" })).toBeInTheDocument();
        expect(screen.getByRole("status")).toHaveTextContent("Save failed");
    });

    it("calls the browser print dialog when Export PDF is clicked", async () => {
        const user = userEvent.setup();
        const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
        renderApp();

        await openFileActions(user);
        await user.click(screen.getByRole("button", { name: "Export PDF" }));

        expect(printSpy).toHaveBeenCalledOnce();
        expect(screen.getByRole("button", { name: "CV file actions" })).toHaveFocus();
    });

    it("keeps the CV preview in print when the mobile editor view is selected", async () => {
        const mediaQuery = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
        vi.stubGlobal("matchMedia", vi.fn(() => mediaQuery));
        const user = userEvent.setup();
        const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
        renderApp();
        expect(document.getElementById("preview-pane")).toHaveAttribute("hidden");

        await openFileActions(user);
        await user.click(screen.getByRole("button", { name: "Export PDF" }));

        expect(printSpy).toHaveBeenCalledOnce();
        const printStyles = appStyles.slice(appStyles.indexOf("@media print"));
        expect(printStyles).toMatch(/\.previewPane\[hidden\]\s*\{\s*display:\s*block\s*!important;\s*\}/);
        expect(printStyles).toMatch(/\.editorPane\s*\{\s*display:\s*none\s*!important;\s*\}/);
    });

    it("exports the current complete CV document as a dated JSON download", async () => {
        const user = userEvent.setup();
        const savedDocument = createPopulatedDocument();
        window.localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(savedDocument));
        const date = new Date();
        const createObjectURL = vi.fn(() => "blob:cv-backup");
        const revokeObjectURL = vi.fn();
        vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
        let downloadedAnchor;
        vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function mockDownload() {
            downloadedAnchor = this;
        });

        renderApp();
        await openEditor(user);
        await openSection(user, "Personal Info");
        await user.clear(screen.getByLabelText("Name"));
        await user.type(screen.getByLabelText("Name"), "Grace Hopper");
        const expectedDocument = JSON.parse(window.localStorage.getItem(CV_STORAGE_KEY));

        await openFileActions(user);
        await user.click(screen.getByRole("button", { name: "Export JSON" }));

        expect(downloadedAnchor).toHaveAttribute("download", getCvBackupFilename(date));
        expect(downloadedAnchor).toHaveAttribute("href", "blob:cv-backup");
        expect(createObjectURL).toHaveBeenCalledOnce();
        expect(revokeObjectURL).toHaveBeenCalledWith("blob:cv-backup");
        const exportedJson = await readBlob(createObjectURL.mock.calls[0][0]);
        expect(exportedJson).toBe(JSON.stringify(expectedDocument, null, 2));
        expect(JSON.parse(exportedJson)).toEqual(expectedDocument);
        expect(JSON.parse(exportedJson).personalInfo.fullName).toBe("Grace Hopper");
        expect(JSON.parse(exportedJson).education[0].id).toBe(savedDocument.education[0].id);
        expect(JSON.parse(exportedJson)).not.toHaveProperty("showMenu");
        expect(screen.getByRole("status")).toHaveTextContent("JSON backup download started");
    });

    it("reports a JSON download failure without disrupting the editor", async () => {
        const user = userEvent.setup();
        vi.stubGlobal("URL", {
            createObjectURL: () => { throw new Error("download unavailable"); },
            revokeObjectURL: vi.fn(),
        });
        renderApp();

        await openFileActions(user);
        await user.click(screen.getByRole("button", { name: "Export JSON" }));

        expect(screen.getByRole("region", { name: "Edit your CV" })).toBeInTheDocument();
        expect(screen.getByRole("status")).toHaveTextContent("JSON export failed");
    });

    it("imports and persists every field, section, ID, and metadata value from a valid backup", async () => {
        const user = userEvent.setup();
        const currentDocument = createPopulatedDocument();
        const importedDocument = createPopulatedDocument();
        importedDocument.title = "Imported CV";
        importedDocument.personalInfo.fullName = "Imported Ada";
        importedDocument.skills[0].name = "Astrodynamics";
        window.localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(currentDocument));
        const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);

        renderApp();
        const input = screen.getByLabelText("Choose CV backup JSON file");
        const pickerSpy = vi.spyOn(input, "click").mockImplementation(() => {});
        expect(input).toHaveAttribute("accept", ".json,application/json");
        await openFileActions(user);
        await user.click(screen.getByRole("button", { name: "Import JSON" }));
        expect(pickerSpy).toHaveBeenCalledOnce();
        await user.upload(input, createImportFile(JSON.stringify(importedDocument)));

        await waitFor(() => {
            expect(window.localStorage.getItem(CV_STORAGE_KEY)).toBe(JSON.stringify(importedDocument));
        });

        expect(confirmSpy).toHaveBeenCalledWith(
            "Importing this JSON backup will replace the currently open CV. Continue?"
        );
        expect(input).toHaveValue("");
        expect(screen.getByRole("heading", { name: "Imported Ada" })).toBeInTheDocument();
        expect(screen.getByRole("table", { name: "Professional Summary" })).toHaveTextContent(importedDocument.professionalSummary);
        expect(screen.getByRole("table", { name: "Education" })).toHaveTextContent(importedDocument.education[0].institution);
        expect(screen.getByRole("table", { name: "Experience" })).toHaveTextContent(importedDocument.workExperience[0].company);
        expect(screen.getByRole("table", { name: "Skills" })).toHaveTextContent("Astrodynamics");
        expect(screen.getByRole("table", { name: "Projects" })).toHaveTextContent(importedDocument.projects[0].name);
        expect(screen.getByRole("table", { name: "Certifications" })).toHaveTextContent(importedDocument.certifications[0].name);
        expect(screen.getByRole("table", { name: "Languages" })).toHaveTextContent(importedDocument.languages[0].name);
        const persistedDocument = JSON.parse(window.localStorage.getItem(CV_STORAGE_KEY));
        expect(persistedDocument).toEqual(importedDocument);
        expect(persistedDocument.id).toBe(importedDocument.id);
        expect(persistedDocument.education[0].id).toBe(importedDocument.education[0].id);
        expect(persistedDocument.createdAt).toBe(importedDocument.createdAt);
        expect(persistedDocument.updatedAt).toBe(importedDocument.updatedAt);
        expect(screen.getByRole("status")).toHaveTextContent("Saved");
    });

    it("leaves the current document and storage unchanged when confirmation is cancelled and allows reselecting the same file", async () => {
        const user = userEvent.setup();
        const currentDocument = createPopulatedDocument();
        const importedDocument = createPopulatedDocument();
        importedDocument.personalInfo.fullName = "Not Imported";
        const savedJson = JSON.stringify(currentDocument);
        window.localStorage.setItem(CV_STORAGE_KEY, savedJson);
        const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
        const file = createImportFile(JSON.stringify(importedDocument));

        renderApp();
        const input = screen.getByLabelText("Choose CV backup JSON file");
        await user.upload(input, file);
        await waitFor(() => expect(confirmSpy).toHaveBeenCalledTimes(1));
        expect(await screen.findByText("Import cancelled. The current CV was not changed.")).toBeInTheDocument();
        expect(input).toHaveValue("");

        await user.upload(input, file);
        await waitFor(() => expect(confirmSpy).toHaveBeenCalledTimes(2));

        expect(window.localStorage.getItem(CV_STORAGE_KEY)).toBe(savedJson);
        expect(screen.getByRole("heading", { name: currentDocument.personalInfo.fullName })).toBeInTheDocument();
        expect(screen.queryByRole("heading", { name: "Not Imported" })).not.toBeInTheDocument();
        expect(input).toHaveValue("");
    });

    it.each([
        ["malformed JSON", () => "{", "The selected file does not contain valid JSON."],
        ["invalid document structure", () => JSON.stringify({ schemaVersion: 1 }), "The selected file is not a valid CV backup."],
        ["unsupported schema version", () => JSON.stringify({ ...createEmptyCvDocument(), schemaVersion: 2 }), "This CV backup uses an unsupported schema version."],
    ])("rejects %s without changing the current CV or localStorage", async (_case, createContents, errorMessage) => {
        const user = userEvent.setup();
        const currentDocument = createPopulatedDocument();
        const savedJson = JSON.stringify(currentDocument);
        window.localStorage.setItem(CV_STORAGE_KEY, savedJson);
        const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);

        renderApp();
        await user.upload(
            screen.getByLabelText("Choose CV backup JSON file"),
            createImportFile(createContents())
        );

        expect(await screen.findByText(errorMessage)).toBeInTheDocument();
        expect(confirmSpy).not.toHaveBeenCalled();
        expect(window.localStorage.getItem(CV_STORAGE_KEY)).toBe(savedJson);
        expect(screen.getByRole("heading", { name: currentDocument.personalInfo.fullName })).toBeInTheDocument();
    });

    it("reports file-reading errors without replacing or saving the current CV", async () => {
        const user = userEvent.setup();
        const currentDocument = createPopulatedDocument();
        const savedJson = JSON.stringify(currentDocument);
        window.localStorage.setItem(CV_STORAGE_KEY, savedJson);
        vi.spyOn(FileReader.prototype, "readAsText").mockImplementation(() => {
            throw new Error("read failed");
        });

        renderApp();
        await user.upload(
            screen.getByLabelText("Choose CV backup JSON file"),
            createImportFile(JSON.stringify(createPopulatedDocument()))
        );

        expect(await screen.findByText("Could not read the selected file. Please try again.")).toBeInTheDocument();
        expect(window.localStorage.getItem(CV_STORAGE_KEY)).toBe(savedJson);
        expect(screen.getByRole("heading", { name: currentDocument.personalInfo.fullName })).toBeInTheDocument();
    });

    it("updates personal information and contact links in the preview", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Personal Info");
        await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
        await user.type(screen.getByLabelText("Email"), "ada@example.com");
        await user.type(screen.getByLabelText("Phone"), "+1 555 0100");
        await user.type(screen.getByLabelText("Address"), "London");
        await user.type(screen.getByLabelText("Website"), "https://ada.example");

        expect(screen.getByRole("heading", { name: "Ada Lovelace" })).toBeInTheDocument();
        expect(screen.getByText("ada@example.com")).toBeInTheDocument();
        expect(screen.getByText("+1 555 0100")).toBeInTheDocument();
        expect(screen.getByText("London")).toBeInTheDocument();
        expect(screen.getByText("Website: https://ada.example")).toBeInTheDocument();
    });

    it("does not show sample personal information for a blank document", () => {
        renderApp();

        expect(screen.queryByRole("banner")).not.toBeInTheDocument();
        expect(screen.queryByText("Ibrahim Khalil")).not.toBeInTheDocument();
        expect(screen.queryByText("ibrahimKhalil@gmail.com")).not.toBeInTheDocument();
        expect(screen.queryByText("+234 902 374 7483")).not.toBeInTheDocument();
        expect(screen.queryByText("Kano, Nigeria")).not.toBeInTheDocument();
    });

    it("shows only populated personal information fields", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Personal Info");
        await user.type(screen.getByLabelText("Email"), "ada@example.com");
        await user.type(screen.getByLabelText("Website"), "https://ada.example");

        const header = screen.getByRole("banner");
        expect(header).toHaveTextContent("ada@example.com");
        expect(header).toHaveTextContent("Website: https://ada.example");
        expect(header.querySelector("h1")).not.toBeInTheDocument();
        expect(header.querySelector(".tel")).not.toBeInTheDocument();
        expect(header.querySelector(".address")).not.toBeInTheDocument();
        expect(header).not.toHaveTextContent("Ibrahim Khalil");
        expect(header).not.toHaveTextContent("ibrahimKhalil@gmail.com");
    });

    it("updates the professional summary preview immediately", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Professional Summary");
        await user.type(screen.getByLabelText("Summary"), "Product-minded engineer with accessible design experience.");

        const summaryTable = screen.getByRole("table", { name: "Professional Summary" });
        expect(summaryTable).toHaveTextContent("Product-minded engineer with accessible design experience.");
    });

    it("adds, edits, previews, and removes multiple education entries", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Education");
        await user.click(screen.getByRole("button", { name: "Add education entry" }));

        const firstEntry = getEntryGroup("Education", 1);
        await user.type(within(firstEntry).getByLabelText("Institution"), "Northwestern University");
        await user.type(within(firstEntry).getByLabelText("Degree"), "Bachelor of Arts");
        fireEvent.change(within(firstEntry).getByLabelText("Start date"), { target: { value: "2020-09-01" } });
        fireEvent.change(within(firstEntry).getByLabelText("End date"), { target: { value: "2024-06-15" } });

        await user.click(screen.getByRole("button", { name: "Add education entry" }));
        const secondEntry = getEntryGroup("Education", 2);
        await user.type(within(secondEntry).getByLabelText("Institution"), "City College");
        await user.type(within(secondEntry).getByLabelText("Field of study"), "Computer Science");

        const educationTable = screen.getByRole("table", { name: "Education" });
        expect(within(educationTable).getByText("Northwestern University")).toBeInTheDocument();
        expect(within(educationTable).getByText("Bachelor of Arts")).toBeInTheDocument();
        expect(within(educationTable).getByText("2020-09-01 – 2024-06-15")).toBeInTheDocument();
        expect(within(educationTable).getByText("City College")).toBeInTheDocument();
        expect(within(educationTable).getByText("Computer Science")).toBeInTheDocument();

        await user.click(within(firstEntry).getByRole("button", { name: "Remove education entry 1" }));

        expect(within(educationTable).queryByText("Northwestern University")).not.toBeInTheDocument();
        expect(within(educationTable).getByText("City College")).toBeInTheDocument();
    });

    it("adds, edits, previews, and removes multiple work-experience entries", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Work Experience");
        await user.click(screen.getByRole("button", { name: "Add work experience entry" }));

        const firstEntry = getEntryGroup("Work Experience", 1);
        await user.type(within(firstEntry).getByLabelText("Company"), "Example Labs");
        await user.type(within(firstEntry).getByLabelText("Job title"), "Frontend Engineer");
        fireEvent.change(within(firstEntry).getByLabelText("Start date"), { target: { value: "2022-01-01" } });
        await user.click(within(firstEntry).getByLabelText("Current role"));
        await user.type(within(firstEntry).getByLabelText("Responsibilities"), "Built accessible interfaces\nMentored teammates");

        await user.click(screen.getByRole("button", { name: "Add work experience entry" }));
        const secondEntry = getEntryGroup("Work Experience", 2);
        await user.type(within(secondEntry).getByLabelText("Company"), "North Star Inc.");
        await user.type(within(secondEntry).getByLabelText("Job title"), "Staff Engineer");
        fireEvent.change(within(secondEntry).getByLabelText("End date"), { target: { value: "2025-03-01" } });

        const workTable = screen.getByRole("table", { name: "Experience" });
        expect(within(workTable).getByText("Frontend Engineer, Example Labs")).toBeInTheDocument();
        expect(within(workTable).getByText("2022-01-01 – Present")).toBeInTheDocument();
        expect(within(workTable).getByText(/Built accessible interfaces/)).toHaveTextContent(/Built accessible interfaces\s+Mentored teammates/);
        expect(within(workTable).getByText("Staff Engineer, North Star Inc.")).toBeInTheDocument();
        expect(within(workTable).getByText("2025-03-01")).toBeInTheDocument();

        await user.click(within(firstEntry).getByRole("button", { name: "Remove work experience entry 1" }));

        expect(within(workTable).queryByText("Example Labs")).not.toBeInTheDocument();
        expect(within(workTable).getByText("Staff Engineer, North Star Inc.")).toBeInTheDocument();
    });

    it("adds, edits, previews, and removes skills", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Skills");
        await user.click(screen.getByRole("button", { name: "Add skill" }));
        const skill = getEntryGroup("Skills", 1);
        await user.type(within(skill).getByLabelText("Skill"), "JavaScript");
        await user.type(within(skill).getByLabelText("Category"), "Programming");
        await user.click(screen.getByRole("button", { name: "Add skill" }));
        const secondSkill = getEntryGroup("Skills", 2);
        await user.type(within(secondSkill).getByLabelText("Skill"), "Accessibility");

        const skillsTable = screen.getByRole("table", { name: "Skills" });
        expect(within(skillsTable).getByText("JavaScript")).toBeInTheDocument();
        expect(within(skillsTable).getByText("Programming")).toBeInTheDocument();
        expect(within(skillsTable).getByText("Accessibility")).toBeInTheDocument();

        await user.click(within(skill).getByRole("button", { name: "Remove skill 1" }));
        expect(within(skillsTable).queryByText("JavaScript")).not.toBeInTheDocument();
        expect(within(skillsTable).getByText("Accessibility")).toBeInTheDocument();
    });

    it("adds, edits, previews, and removes projects with technologies and dates", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Projects");
        await user.click(screen.getByRole("button", { name: "Add project" }));
        const project = getEntryGroup("Projects", 1);
        await user.type(within(project).getByLabelText("Project name"), "CV Builder");
        await user.type(within(project).getByLabelText("Role"), "Developer");
        await user.type(within(project).getByLabelText("Description"), "Built a responsive CV editor");
        await user.type(within(project).getByLabelText("Technologies (comma-separated)"), "React, Vite");
        fireEvent.change(within(project).getByLabelText("Start date"), { target: { value: "2025-01-01" } });

        const projectsTable = screen.getByRole("table", { name: "Projects" });
        expect(within(projectsTable).getByText("CV Builder · Developer")).toBeInTheDocument();
        expect(within(projectsTable).getByText("Built a responsive CV editor")).toBeInTheDocument();
        expect(within(projectsTable).getByText("React, Vite")).toBeInTheDocument();
        expect(within(projectsTable).getByText("2025-01-01")).toBeInTheDocument();

        await user.click(within(project).getByRole("button", { name: "Remove project 1" }));
        expect(within(projectsTable).getByText("No projects added yet.")).toBeInTheDocument();
    });

    it("adds, edits, previews, and removes certifications", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Certifications");
        await user.click(screen.getByRole("button", { name: "Add certification" }));
        const certification = getEntryGroup("Certifications", 1);
        await user.type(within(certification).getByLabelText("Certification name"), "Cloud Practitioner");
        await user.type(within(certification).getByLabelText("Issuing organization"), "Example Cloud");
        fireEvent.change(within(certification).getByLabelText("Issue date"), { target: { value: "2024-05-01" } });
        await user.type(within(certification).getByLabelText("Credential ID"), "ABC-123");

        const certificationsTable = screen.getByRole("table", { name: "Certifications" });
        expect(within(certificationsTable).getByText("Cloud Practitioner")).toBeInTheDocument();
        expect(within(certificationsTable).getByText("Example Cloud")).toBeInTheDocument();
        expect(within(certificationsTable).getByText("2024-05-01")).toBeInTheDocument();
        expect(within(certificationsTable).getByText("Credential ID: ABC-123")).toBeInTheDocument();

        await user.click(within(certification).getByRole("button", { name: "Remove certification 1" }));
        expect(within(certificationsTable).getByText("No certifications added yet.")).toBeInTheDocument();
    });

    it("adds, edits, previews, and removes languages", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Languages");
        await user.click(screen.getByRole("button", { name: "Add language" }));
        const language = getEntryGroup("Languages", 1);
        await user.type(within(language).getByLabelText("Language"), "Spanish");
        await user.type(within(language).getByLabelText("Proficiency"), "Conversational");

        const languagesTable = screen.getByRole("table", { name: "Languages" });
        expect(within(languagesTable).getByText("Spanish · Conversational")).toBeInTheDocument();

        await user.click(within(language).getByRole("button", { name: "Remove language 1" }));
        expect(within(languagesTable).getByText("No languages added yet.")).toBeInTheDocument();
    });

    it("preserves data across independent section updates", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Education");
        await user.click(screen.getByRole("button", { name: "Add education entry" }));
        await user.type(within(getEntryGroup("Education")).getByLabelText("Institution"), "State University");
        await user.click(screen.getByRole("button", { name: "Done" }));

        await openSection(user, "Work Experience");
        await user.click(screen.getByRole("button", { name: "Add work experience entry" }));
        await user.type(within(getEntryGroup("Work Experience")).getByLabelText("Company"), "North Star Inc.");
        await user.click(screen.getByRole("button", { name: "Done" }));

        await openSection(user, "Personal Info");
        await user.type(screen.getByLabelText("Name"), "Grace Hopper");

        expect(screen.getByRole("heading", { name: "Grace Hopper" })).toBeInTheDocument();
        expect(screen.getByRole("table", { name: "Education" })).toHaveTextContent("State University");
        expect(screen.getByRole("table", { name: "Experience" })).toHaveTextContent("North Star Inc.");
    });

    it("keeps a newly added blank entry editable without showing it in the preview", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Education");
        await user.click(screen.getByRole("button", { name: "Add education entry" }));

        expect(getEntryGroup("Education")).toBeInTheDocument();
        expect(screen.getByRole("table", { name: "Education" })).toHaveTextContent("No education details added yet.");
    });

    it("shows empty states for every section and renders partial entries without empty date headers", async () => {
        const user = userEvent.setup();
        renderApp();

        expect(screen.getByRole("table", { name: "Professional Summary" })).toHaveTextContent("No professional summary added yet.");
        expect(screen.getByRole("table", { name: "Education" })).toHaveTextContent("No education details added yet.");
        expect(screen.getByRole("table", { name: "Experience" })).toHaveTextContent("No experience details added yet.");
        expect(screen.getByRole("table", { name: "Skills" })).toHaveTextContent("No skills added yet.");
        expect(screen.getByRole("table", { name: "Projects" })).toHaveTextContent("No projects added yet.");
        expect(screen.getByRole("table", { name: "Certifications" })).toHaveTextContent("No certifications added yet.");
        expect(screen.getByRole("table", { name: "Languages" })).toHaveTextContent("No languages added yet.");

        await openEditor(user);
        await openSection(user, "Education");
        await user.click(screen.getByRole("button", { name: "Add education entry" }));
        const education = getEntryGroup("Education");
        await user.type(within(education).getByLabelText("Field of study"), "Computer Science");

        await openSection(user, "Work Experience");
        await user.click(screen.getByRole("button", { name: "Add work experience entry" }));
        const experience = getEntryGroup("Work Experience");
        await user.type(within(experience).getByLabelText("Responsibilities"), "Supported the engineering team");

        const educationTable = screen.getByRole("table", { name: "Education" });
        const experienceTable = screen.getByRole("table", { name: "Experience" });
        expect(within(educationTable).getByText("Computer Science")).toBeInTheDocument();
        expect(within(educationTable).queryByRole("rowheader")).not.toBeInTheDocument();
        expect(within(experienceTable).getByText("Supported the engineering team")).toBeInTheDocument();
        expect(within(experienceTable).queryByRole("rowheader")).not.toBeInTheDocument();
        expect(within(educationTable).queryByText("No education details added yet.")).not.toBeInTheDocument();
        expect(within(experienceTable).queryByText("No experience details added yet.")).not.toBeInTheDocument();
    });

    it("keeps empty-state messages on screen but hides their rows in print", async () => {
        const user = userEvent.setup();
        renderApp();

        const educationTable = screen.getByRole("table", { name: "Education" });
        const emptyMessage = within(educationTable).getByText("No education details added yet.");
        expect(emptyMessage).toBeVisible();
        expect(emptyMessage.closest("tr")).toHaveClass("emptyStateRow");

        const printStyles = appStyles.slice(appStyles.indexOf("@media print"));
        expect(printStyles).toMatch(/\.emptyStateRow\s*\{\s*display:\s*none\s*!important;\s*\}/);

        await openEditor(user);
        await openSection(user, "Education");
        await user.click(screen.getByRole("button", { name: "Add education entry" }));
        await user.type(within(getEntryGroup("Education")).getByLabelText("Institution"), "Partial University");

        const partialEntry = within(educationTable).getByText("Partial University");
        expect(partialEntry).toBeInTheDocument();
        expect(partialEntry.closest("tr")).not.toHaveClass("emptyStateRow");
        expect(within(educationTable).queryByText("No education details added yet.")).not.toBeInTheDocument();
    });

    it("Done collapses the active section without losing values", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        const educationTrigger = await openSection(user, "Education");
        await user.click(screen.getByRole("button", { name: "Add education entry" }));
        await user.type(within(getEntryGroup("Education")).getByLabelText("Institution"), "City College");
        await user.click(screen.getByRole("button", { name: "Done" }));

        expect(educationTrigger).toHaveAttribute("aria-expanded", "false");
        expect(screen.getByRole("region", { name: "Edit your CV" })).toBeInTheDocument();
        expect(screen.getByRole("table", { name: "Education" })).toHaveTextContent("City College");

        await user.click(educationTrigger);
        expect(within(getEntryGroup("Education")).getByLabelText("Institution")).toHaveValue("City College");
    });

    it("mobile view buttons switch panes and preserve editor and accordion state", async () => {
        const mediaQuery = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
        vi.stubGlobal("matchMedia", vi.fn(() => mediaQuery));
        const user = userEvent.setup();
        renderApp();

        expect(screen.getByRole("region", { name: "Edit your CV" })).toBeInTheDocument();
        expect(screen.queryByRole("region", { name: "CV preview" })).not.toBeInTheDocument();
        const educationTrigger = await openSection(user, "Education");
        await user.click(screen.getByRole("button", { name: "Add education entry" }));
        await user.type(within(getEntryGroup("Education")).getByLabelText("Institution"), "North College");

        const previewTab = screen.getByRole("button", { name: "Preview" });
        previewTab.focus();
        await user.keyboard("{Enter}");
        expect(previewTab).toHaveAttribute("aria-pressed", "true");
        expect(screen.queryByRole("region", { name: "Edit your CV" })).not.toBeInTheDocument();
        expect(screen.getByRole("region", { name: "CV preview" })).toHaveTextContent("North College");

        const editTab = screen.getByRole("button", { name: "Edit CV" });
        editTab.focus();
        await user.keyboard(" ");
        expect(educationTrigger).toHaveAttribute("aria-expanded", "true");
        expect(within(getEntryGroup("Education")).getByLabelText("Institution")).toHaveValue("North College");
        expect(document.body).not.toHaveStyle({ overflow: "hidden" });
    });

    it("opens the file actions dropdown by keyboard and exposes its actions", async () => {
        const user = userEvent.setup();
        renderApp();
        const fileActions = screen.getByRole("button", { name: "CV file actions" });
        fileActions.focus();

        await user.keyboard("{Enter}");

        expect(screen.getByRole("button", { name: "Export PDF" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Export JSON" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Import JSON" })).toBeInTheDocument();
    });

    it("supports keyboard focus and activation for accordion sections", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        const personalInfoTrigger = screen.getByRole("button", { name: "Personal Info" });
        personalInfoTrigger.focus();
        expect(personalInfoTrigger).toHaveFocus();

        await user.tab();
        expect(screen.getByRole("button", { name: "Professional Summary" })).toHaveFocus();
        await user.tab();
        const educationTrigger = screen.getByRole("button", { name: "Education" });
        expect(educationTrigger).toHaveFocus();

        await user.keyboard("{Enter}");
        expect(educationTrigger).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByRole("button", { name: "Add education entry" })).toBeInTheDocument();
        expect(educationTrigger).toHaveFocus();
        expect(screen.getByRole("region", { name: "Edit your CV" })).toBeInTheDocument();
        expect(document.body).not.toHaveStyle({ overflow: "hidden" });

        await user.keyboard("{Enter}");
        expect(educationTrigger).toHaveAttribute("aria-expanded", "false");
        expect(screen.queryByRole("button", { name: "Add education entry" })).not.toBeInTheDocument();
        expect(educationTrigger).toHaveFocus();
        expect(document.body).not.toHaveStyle({ overflow: "hidden" });
    });
});
