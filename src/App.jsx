import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import PersonalInfo from "./components/info";
import Education from "./components/education";
import Experience from "./components/experience";
import ProfessionalSummary from "./components/summary";
import Skills from "./components/skills";
import Projects from "./components/projects";
import Certifications from "./components/certifications";
import Languages from "./components/languages";
import { loadCvDocument, saveCvDocument } from "./model/cv-storage";
import { downloadCvBackup } from "./model/cv-export";
import { readCvBackupFile } from "./model/cv-import";
import './App.css';
import Menu from "./menu";

const cvDocumentPropType = PropTypes.shape({
    personalInfo: PropTypes.shape({
        fullName: PropTypes.string.isRequired,
        email: PropTypes.string.isRequired,
        phone: PropTypes.string.isRequired,
        address: PropTypes.string.isRequired,
        website: PropTypes.string.isRequired,
        linkedInUrl: PropTypes.string.isRequired,
        githubUrl: PropTypes.string.isRequired,
    }).isRequired,
    professionalSummary: PropTypes.string.isRequired,
    education: PropTypes.arrayOf(PropTypes.object).isRequired,
    workExperience: PropTypes.arrayOf(PropTypes.object).isRequired,
    skills: PropTypes.arrayOf(PropTypes.object).isRequired,
    projects: PropTypes.arrayOf(PropTypes.object).isRequired,
    certifications: PropTypes.arrayOf(PropTypes.object).isRequired,
    languages: PropTypes.arrayOf(PropTypes.object).isRequired,
});

function NavBar({
    toggleMenu,
    showMenu,
    menuButtonRef,
    importInputRef,
    onExportJson,
    onImportJson,
    onImportFile,
    statusMessage,
    statusIsError,
}) {
    const handleExportPdf = () => window.print();

    return (
        <nav className="navBar" aria-label="Main navigation">
            <div className="exportActions">
                <button type="button" className="exportButton" onClick={handleExportPdf}>
                    Export PDF
                </button>
                <button type="button" className="exportButton" onClick={onExportJson}>
                    Export JSON
                </button>
                <button type="button" className="exportButton" onClick={onImportJson}>
                    Import JSON
                </button>
            </div>
            <input
                ref={importInputRef}
                id="cv-json-import"
                type="file"
                accept=".json,application/json"
                aria-label="Choose CV backup JSON file"
                hidden
                onChange={onImportFile}
            />
            <button
                ref={menuButtonRef}
                type="button"
                onClick={toggleMenu}
                className="menuButton"
                aria-label={showMenu ? "Close CV editor" : "Open CV editor"}
                aria-expanded={showMenu}
                aria-controls={showMenu ? "editor-menu" : undefined}
            >
                <svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z" /></svg>
            </button>
            <span className="navTitle">CV BUILDER</span>
            <span className="saveStatus" role="status" aria-live={statusIsError ? "assertive" : "polite"}>
                {statusMessage}
            </span>
        </nav>
    );
}
NavBar.propTypes = {
    toggleMenu: PropTypes.func.isRequired,
    showMenu: PropTypes.bool.isRequired,
    menuButtonRef: PropTypes.object.isRequired,
    importInputRef: PropTypes.object.isRequired,
    onExportJson: PropTypes.func.isRequired,
    onImportJson: PropTypes.func.isRequired,
    onImportFile: PropTypes.func.isRequired,
    statusMessage: PropTypes.string.isRequired,
    statusIsError: PropTypes.bool.isRequired,
};

function Header({ personalInfo }) {
    if (!Object.values(personalInfo).some(Boolean)) return null;

    return (
        <header>
            <div className="cvHeaderContent">
                <PersonalInfo personalInfo={personalInfo} />
            </div>
        </header>
    );
}
Header.propTypes = {
    personalInfo: PropTypes.object.isRequired,
};

function Main({ document }) {
    return (
        <main>
            <ProfessionalSummary summary={document.professionalSummary} />
            <Education entries={document.education} />
            <Experience entries={document.workExperience} />
            <Skills entries={document.skills} />
            <Projects entries={document.projects} />
            <Certifications entries={document.certifications} />
            <Languages entries={document.languages} />
        </main>
    );
}
Main.propTypes = { document: cvDocumentPropType.isRequired };

export default function App() {
    const [showMenu, setShowMenu] = useState(false);
    const menuButtonRef = useRef(null);
    const importInputRef = useRef(null);
    const wasMenuOpen = useRef(false);
    const [initialDocument] = useState(() => loadCvDocument());
    const [cvDocument, setCvDocument] = useState(initialDocument.document);
    const [statusMessage, setStatusMessage] = useState(initialDocument.status);
    const [statusIsError, setStatusIsError] = useState(false);
    const hasUnsavedChanges = useRef(false);

    const updateDocument = (update) => {
        const updatedAt = new Date().toISOString();
        hasUnsavedChanges.current = true;
        setCvDocument((previous) => ({
            ...update(previous),
            updatedAt,
        }));
    };

    useEffect(() => {
        if (!hasUnsavedChanges.current) return;

        hasUnsavedChanges.current = false;
        setStatusMessage("Saving…");
        const saveResult = saveCvDocument(cvDocument);
        setStatusMessage(saveResult.saved ? "Saved" : "Save failed");
        setStatusIsError(!saveResult.saved);
    }, [cvDocument]);

    const handleExportJson = () => {
        const result = downloadCvBackup(cvDocument);
        setStatusMessage(result.success ? "JSON backup download started" : "JSON export failed");
        setStatusIsError(!result.success);
    };

    const handleImportJson = () => importInputRef.current?.click();

    const handleImportFile = async (event) => {
        const input = event.currentTarget;
        const file = input.files?.[0];
        input.value = "";
        if (!file) return;

        setStatusMessage("Reading CV backup…");
        setStatusIsError(false);
        const result = await readCvBackupFile(file);
        if (!result.success) {
            setStatusMessage(result.error);
            setStatusIsError(true);
            return;
        }

        let confirmed;
        try {
            confirmed = window.confirm(
                "Importing this JSON backup will replace the currently open CV. Continue?"
            );
        } catch {
            setStatusMessage("Import confirmation is unavailable. The current CV was not changed.");
            setStatusIsError(true);
            return;
        }

        if (!confirmed) {
            setStatusMessage("Import cancelled. The current CV was not changed.");
            setStatusIsError(false);
            return;
        }

        hasUnsavedChanges.current = true;
        setCvDocument(result.document);
        setStatusMessage("Importing CV backup…");
        setStatusIsError(false);
    };

    const updatePersonalInfo = (field, value) => {
        updateDocument((previous) => ({
            ...previous,
            personalInfo: { ...previous.personalInfo, [field]: value },
        }));
    };

    const updateProfessionalSummary = (value) => {
        updateDocument((previous) => ({ ...previous, professionalSummary: value }));
    };

    const addEntry = (section, createEntry) => {
        const entry = createEntry();
        updateDocument((previous) => ({
            ...previous,
            [section]: [...previous[section], entry],
        }));
    };

    const updateEntry = (section, entryId, field, value) => {
        updateDocument((previous) => ({
            ...previous,
            [section]: previous[section].map((entry) => (
                entry.id === entryId ? { ...entry, [field]: value } : entry
            )),
        }));
    };

    const removeEntry = (section, entryId) => {
        updateDocument((previous) => ({
            ...previous,
            [section]: previous[section].filter((entry) => entry.id !== entryId),
        }));
    };

    const toggleMenu = () => setShowMenu((isOpen) => !isOpen);
    const closeMenu = () => setShowMenu(false);

    useEffect(() => {
        if (!showMenu) {
            if (wasMenuOpen.current) menuButtonRef.current?.focus();
            wasMenuOpen.current = false;
            return undefined;
        }

        wasMenuOpen.current = true;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (event) => {
            if (event.key === "Escape") setShowMenu(false);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [showMenu]);

    return (
        <>
            <NavBar
                toggleMenu={toggleMenu}
                showMenu={showMenu}
                menuButtonRef={menuButtonRef}
                importInputRef={importInputRef}
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                onImportFile={handleImportFile}
                statusMessage={statusMessage}
                statusIsError={statusIsError}
            />
            {showMenu && (
                <Menu
                    cvDocument={cvDocument}
                    onUpdatePersonalInfo={updatePersonalInfo}
                    onUpdateSummary={updateProfessionalSummary}
                    onAddEntry={addEntry}
                    onUpdateEntry={updateEntry}
                    onRemoveEntry={removeEntry}
                    onClose={closeMenu}
                />
            )}
            <Header personalInfo={cvDocument.personalInfo} />
            <Main document={cvDocument} />
        </>
    );
}
