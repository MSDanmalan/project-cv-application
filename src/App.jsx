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

function NavBar({ toggleMenu, showMenu, menuButtonRef, saveStatus }) {
    const handleExportPdf = () => window.print();

    return (
        <nav className="navBar" aria-label="Main navigation">
            <button type="button" className="exportButton" onClick={handleExportPdf}>
                Export PDF
            </button>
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
            <span className="saveStatus" role="status">{saveStatus}</span>
        </nav>
    );
}
NavBar.propTypes = {
    toggleMenu: PropTypes.func.isRequired,
    showMenu: PropTypes.bool.isRequired,
    menuButtonRef: PropTypes.object.isRequired,
    saveStatus: PropTypes.string.isRequired,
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
    const wasMenuOpen = useRef(false);
    const [initialDocument] = useState(() => loadCvDocument());
    const [cvDocument, setCvDocument] = useState(initialDocument.document);
    const [saveStatus, setSaveStatus] = useState(initialDocument.status);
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
        setSaveStatus("Saving…");
        setSaveStatus(saveCvDocument(cvDocument).saved ? "Saved" : "Save failed");
    }, [cvDocument]);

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
            <NavBar toggleMenu={toggleMenu} showMenu={showMenu} menuButtonRef={menuButtonRef} saveStatus={saveStatus} />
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
