import { useRef, useState } from "react";
import PropTypes from "prop-types";
import {
    createCertificationEntry,
    createEducationEntry,
    createLanguageEntry,
    createProjectEntry,
    createSkillEntry,
    createWorkExperienceEntry,
} from "./model/cv";

const personalInfoPropType = PropTypes.shape({
    fullName: PropTypes.string.isRequired,
    email: PropTypes.string.isRequired,
    phone: PropTypes.string.isRequired,
    address: PropTypes.string.isRequired,
    website: PropTypes.string.isRequired,
    linkedInUrl: PropTypes.string.isRequired,
    githubUrl: PropTypes.string.isRequired,
});

const entryPropType = PropTypes.shape({ id: PropTypes.string.isRequired });

const cvDocumentPropType = PropTypes.shape({
    personalInfo: personalInfoPropType.isRequired,
    professionalSummary: PropTypes.string.isRequired,
    education: PropTypes.arrayOf(entryPropType).isRequired,
    workExperience: PropTypes.arrayOf(entryPropType).isRequired,
    skills: PropTypes.arrayOf(entryPropType).isRequired,
    projects: PropTypes.arrayOf(entryPropType).isRequired,
    certifications: PropTypes.arrayOf(entryPropType).isRequired,
    languages: PropTypes.arrayOf(entryPropType).isRequired,
});

function Panel({ id, title, children, expanded, onToggle, autoFocus }) {
    const contentId = `${id}-content`;

    return (
        <section className="editorSection">
            <h2 className="editorSectionHeading">
                <button
                    type="button"
                    className="menuItem"
                    aria-expanded={expanded}
                    aria-controls={contentId}
                    onClick={onToggle}
                    autoFocus={autoFocus}
                >
                    <span>{title}</span>
                    <svg className="dropdownIcon" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                        <path d="M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z" />
                    </svg>
                </button>
            </h2>
            {expanded && <div id={contentId}>{children}</div>}
        </section>
    );
}
Panel.propTypes = {
    id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    children: PropTypes.node,
    expanded: PropTypes.bool.isRequired,
    onToggle: PropTypes.func.isRequired,
    autoFocus: PropTypes.bool,
};

function FormField({ id, label, value, onChange, type = "text", autoComplete }) {
    return (
        <>
            <label htmlFor={id}>{label}</label>
            <input
                id={id}
                name={id}
                type={type}
                autoComplete={autoComplete}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
        </>
    );
}
FormField.propTypes = {
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    type: PropTypes.string,
    autoComplete: PropTypes.string,
};

function TextAreaField({ id, label, value, onChange }) {
    return (
        <>
            <label htmlFor={id}>{label}</label>
            <textarea
                id={id}
                name={id}
                rows={4}
                value={value}
                onChange={(event) => onChange(event.target.value)}
            />
        </>
    );
}
TextAreaField.propTypes = {
    id: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    value: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
};

function DoneButton() {
    return <button type="submit" className="submitFormButton">Done</button>;
}

function PersonalInfoForm({ personalInfo, onUpdate, onDone }) {
    const handleSubmit = (event) => {
        event.preventDefault();
        onDone();
    };

    return (
        <form onSubmit={handleSubmit} className="dropdownForm">
            <fieldset className="dropdownFields">
                <legend>Personal information</legend>
                <FormField id="personal-fullName" label="Name" autoComplete="name" value={personalInfo.fullName} onChange={(value) => onUpdate("fullName", value)} />
                <FormField id="personal-email" label="Email" type="email" autoComplete="email" value={personalInfo.email} onChange={(value) => onUpdate("email", value)} />
                <FormField id="personal-phone" label="Phone" type="tel" autoComplete="tel" value={personalInfo.phone} onChange={(value) => onUpdate("phone", value)} />
                <FormField id="personal-address" label="Address" autoComplete="street-address" value={personalInfo.address} onChange={(value) => onUpdate("address", value)} />
                <FormField id="personal-website" label="Website" type="url" value={personalInfo.website} onChange={(value) => onUpdate("website", value)} />
                <FormField id="personal-linkedin" label="LinkedIn URL" type="url" value={personalInfo.linkedInUrl} onChange={(value) => onUpdate("linkedInUrl", value)} />
                <FormField id="personal-github" label="GitHub URL" type="url" value={personalInfo.githubUrl} onChange={(value) => onUpdate("githubUrl", value)} />
            </fieldset>
            <DoneButton />
        </form>
    );
}
PersonalInfoForm.propTypes = {
    personalInfo: personalInfoPropType.isRequired,
    onUpdate: PropTypes.func.isRequired,
    onDone: PropTypes.func.isRequired,
};

function SummaryForm({ summary, onUpdate, onDone }) {
    const handleSubmit = (event) => {
        event.preventDefault();
        onDone();
    };

    return (
        <form onSubmit={handleSubmit} className="dropdownForm">
            <fieldset className="dropdownFields">
                <legend>Professional summary</legend>
                <TextAreaField id="professional-summary" label="Summary" value={summary} onChange={onUpdate} />
            </fieldset>
            <DoneButton />
        </form>
    );
}
SummaryForm.propTypes = {
    summary: PropTypes.string.isRequired,
    onUpdate: PropTypes.func.isRequired,
    onDone: PropTypes.func.isRequired,
};

function EntryCollectionForm({
    title,
    singular,
    section,
    entries,
    createEntry,
    onAddEntry,
    onUpdateEntry,
    onRemoveEntry,
    renderFields,
    onDone,
}) {
    const handleSubmit = (event) => {
        event.preventDefault();
        onDone();
    };

    return (
        <form onSubmit={handleSubmit} className="dropdownForm">
            <fieldset className="dropdownFields">
                <legend>{title}</legend>
                {entries.length === 0 && (
                    <p className="emptyEditorMessage">No {title.toLowerCase()} added yet.</p>
                )}
                {entries.map((entry, index) => (
                    <fieldset className="entryFields" key={entry.id}>
                        <legend>{title} entry {index + 1}</legend>
                        {renderFields(entry, (field, value) => onUpdateEntry(section, entry.id, field, value))}
                        <button
                            type="button"
                            className="removeEntryButton"
                            aria-label={`Remove ${singular} ${index + 1}`}
                            onClick={() => onRemoveEntry(section, entry.id)}
                        >
                            Remove
                        </button>
                    </fieldset>
                ))}
                <button
                    type="button"
                    className="addEntryButton"
                    onClick={() => onAddEntry(section, createEntry)}
                >
                    Add {singular}
                </button>
            </fieldset>
            <DoneButton />
        </form>
    );
}
EntryCollectionForm.propTypes = {
    title: PropTypes.string.isRequired,
    singular: PropTypes.string.isRequired,
    section: PropTypes.string.isRequired,
    entries: PropTypes.arrayOf(entryPropType).isRequired,
    createEntry: PropTypes.func.isRequired,
    onAddEntry: PropTypes.func.isRequired,
    onUpdateEntry: PropTypes.func.isRequired,
    onRemoveEntry: PropTypes.func.isRequired,
    renderFields: PropTypes.func.isRequired,
    onDone: PropTypes.func.isRequired,
};

function makeEntryFieldId(entry, field) {
    return `${entry.id}-${field}`;
}

function EducationFields({ entry, update }) {
    return (
        <>
            <FormField id={makeEntryFieldId(entry, "institution")} label="Institution" value={entry.institution} onChange={(value) => update("institution", value)} />
            <FormField id={makeEntryFieldId(entry, "degree")} label="Degree" value={entry.degree} onChange={(value) => update("degree", value)} />
            <FormField id={makeEntryFieldId(entry, "fieldOfStudy")} label="Field of study" value={entry.fieldOfStudy} onChange={(value) => update("fieldOfStudy", value)} />
            <FormField id={makeEntryFieldId(entry, "location")} label="Location" value={entry.location} onChange={(value) => update("location", value)} />
            <FormField id={makeEntryFieldId(entry, "startDate")} label="Start date" type="date" value={entry.startDate} onChange={(value) => update("startDate", value)} />
            <FormField id={makeEntryFieldId(entry, "endDate")} label="End date" type="date" value={entry.endDate} onChange={(value) => update("endDate", value)} />
            <label className="checkboxLabel" htmlFor={makeEntryFieldId(entry, "isCurrent")}>
                <input id={makeEntryFieldId(entry, "isCurrent")} type="checkbox" checked={entry.isCurrent} onChange={(event) => update("isCurrent", event.target.checked)} />
                Currently studying here
            </label>
        </>
    );
}
EducationFields.propTypes = { entry: PropTypes.object.isRequired, update: PropTypes.func.isRequired };

function WorkExperienceFields({ entry, update }) {
    return (
        <>
            <FormField id={makeEntryFieldId(entry, "company")} label="Company" autoComplete="organization" value={entry.company} onChange={(value) => update("company", value)} />
            <FormField id={makeEntryFieldId(entry, "jobTitle")} label="Job title" value={entry.jobTitle} onChange={(value) => update("jobTitle", value)} />
            <FormField id={makeEntryFieldId(entry, "location")} label="Location" value={entry.location} onChange={(value) => update("location", value)} />
            <FormField id={makeEntryFieldId(entry, "employmentType")} label="Employment type" value={entry.employmentType} onChange={(value) => update("employmentType", value)} />
            <FormField id={makeEntryFieldId(entry, "startDate")} label="Start date" type="date" value={entry.startDate} onChange={(value) => update("startDate", value)} />
            <FormField id={makeEntryFieldId(entry, "endDate")} label="End date" type="date" value={entry.endDate} onChange={(value) => update("endDate", value)} />
            <label className="checkboxLabel" htmlFor={makeEntryFieldId(entry, "isCurrent")}>
                <input id={makeEntryFieldId(entry, "isCurrent")} type="checkbox" checked={entry.isCurrent} onChange={(event) => update("isCurrent", event.target.checked)} />
                Current role
            </label>
            <TextAreaField id={makeEntryFieldId(entry, "responsibilities")} label="Responsibilities" value={entry.responsibilities} onChange={(value) => update("responsibilities", value)} />
        </>
    );
}
WorkExperienceFields.propTypes = { entry: PropTypes.object.isRequired, update: PropTypes.func.isRequired };

function SkillFields({ entry, update }) {
    return (
        <>
            <FormField id={makeEntryFieldId(entry, "name")} label="Skill" value={entry.name} onChange={(value) => update("name", value)} />
            <FormField id={makeEntryFieldId(entry, "category")} label="Category" value={entry.category} onChange={(value) => update("category", value)} />
            <FormField id={makeEntryFieldId(entry, "level")} label="Level" value={entry.level} onChange={(value) => update("level", value)} />
        </>
    );
}
SkillFields.propTypes = { entry: PropTypes.object.isRequired, update: PropTypes.func.isRequired };

function ProjectFields({ entry, update }) {
    const technologiesValue = entry.technologies.join(", ");
    const updateTechnologies = (value) => {
        const technologies = value.split(",").map((technology) => technology.trim());
        update("technologies", value.trimEnd().endsWith(",")
            ? [...technologies.filter(Boolean), ""]
            : technologies.filter(Boolean));
    };

    return (
        <>
            <FormField id={makeEntryFieldId(entry, "name")} label="Project name" value={entry.name} onChange={(value) => update("name", value)} />
            <FormField id={makeEntryFieldId(entry, "role")} label="Role" value={entry.role} onChange={(value) => update("role", value)} />
            <TextAreaField id={makeEntryFieldId(entry, "description")} label="Description" value={entry.description} onChange={(value) => update("description", value)} />
            <FormField id={makeEntryFieldId(entry, "url")} label="Project URL" type="url" value={entry.url} onChange={(value) => update("url", value)} />
            <FormField
                id={makeEntryFieldId(entry, "technologies")}
                label="Technologies (comma-separated)"
                value={technologiesValue}
                onChange={updateTechnologies}
            />
            <FormField id={makeEntryFieldId(entry, "startDate")} label="Start date" type="date" value={entry.startDate} onChange={(value) => update("startDate", value)} />
            <FormField id={makeEntryFieldId(entry, "endDate")} label="End date" type="date" value={entry.endDate} onChange={(value) => update("endDate", value)} />
        </>
    );
}
ProjectFields.propTypes = { entry: PropTypes.object.isRequired, update: PropTypes.func.isRequired };

function CertificationFields({ entry, update }) {
    return (
        <>
            <FormField id={makeEntryFieldId(entry, "name")} label="Certification name" value={entry.name} onChange={(value) => update("name", value)} />
            <FormField id={makeEntryFieldId(entry, "issuer")} label="Issuing organization" value={entry.issuer} onChange={(value) => update("issuer", value)} />
            <FormField id={makeEntryFieldId(entry, "issueDate")} label="Issue date" type="date" value={entry.issueDate} onChange={(value) => update("issueDate", value)} />
            <FormField id={makeEntryFieldId(entry, "expiryDate")} label="Expiry date" type="date" value={entry.expiryDate} onChange={(value) => update("expiryDate", value)} />
            <FormField id={makeEntryFieldId(entry, "credentialId")} label="Credential ID" value={entry.credentialId} onChange={(value) => update("credentialId", value)} />
            <FormField id={makeEntryFieldId(entry, "credentialUrl")} label="Credential URL" type="url" value={entry.credentialUrl} onChange={(value) => update("credentialUrl", value)} />
        </>
    );
}
CertificationFields.propTypes = { entry: PropTypes.object.isRequired, update: PropTypes.func.isRequired };

function LanguageFields({ entry, update }) {
    return (
        <>
            <FormField id={makeEntryFieldId(entry, "name")} label="Language" value={entry.name} onChange={(value) => update("name", value)} />
            <FormField id={makeEntryFieldId(entry, "proficiency")} label="Proficiency" value={entry.proficiency} onChange={(value) => update("proficiency", value)} />
        </>
    );
}
LanguageFields.propTypes = { entry: PropTypes.object.isRequired, update: PropTypes.func.isRequired };

export default function Menu({
    cvDocument,
    onUpdatePersonalInfo,
    onUpdateSummary,
    onAddEntry,
    onUpdateEntry,
    onRemoveEntry,
    onClose,
}) {
    const [activeDropdown, setActiveDropdown] = useState(null);
    const drawerRef = useRef(null);
    const closeSection = () => setActiveDropdown(null);

    const handleKeyDown = (event) => {
        if (event.key !== "Tab" || !drawerRef.current) return;

        const focusable = drawerRef.current.querySelectorAll(
            'button:not(:disabled), input:not(:disabled), textarea:not(:disabled)'
        );
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && globalThis.document.activeElement === first) {
            event.preventDefault();
            last?.focus();
        } else if (!event.shiftKey && globalThis.document.activeElement === last) {
            event.preventDefault();
            first?.focus();
        }
    };

    const renderCollection = (section, title, singular, createEntry, renderFields) => (
        <EntryCollectionForm
            title={title}
            singular={singular}
            section={section}
            entries={cvDocument[section]}
            createEntry={createEntry}
            onAddEntry={onAddEntry}
            onUpdateEntry={onUpdateEntry}
            onRemoveEntry={onRemoveEntry}
            renderFields={renderFields}
            onDone={closeSection}
        />
    );

    return (
        <div className="menuContainer">
            <button type="button" className="overlay" aria-label="Dismiss editor backdrop" onClick={onClose} />
            <aside
                ref={drawerRef}
                id="editor-menu"
                className="menu"
                role="dialog"
                aria-modal="true"
                aria-labelledby="editor-title"
                onKeyDown={handleKeyDown}
            >
                <h1 id="editor-title" className="visuallyHidden">CV editor</h1>
                <Panel
                    id="personal-info"
                    title="Personal Info"
                    expanded={activeDropdown === "personal-info"}
                    onToggle={() => setActiveDropdown(activeDropdown === "personal-info" ? null : "personal-info")}
                    autoFocus
                >
                    <PersonalInfoForm personalInfo={cvDocument.personalInfo} onUpdate={onUpdatePersonalInfo} onDone={closeSection} />
                </Panel>
                <Panel
                    id="professional-summary"
                    title="Professional Summary"
                    expanded={activeDropdown === "professional-summary"}
                    onToggle={() => setActiveDropdown(activeDropdown === "professional-summary" ? null : "professional-summary")}
                >
                    <SummaryForm summary={cvDocument.professionalSummary} onUpdate={onUpdateSummary} onDone={closeSection} />
                </Panel>
                <Panel
                    id="education"
                    title="Education"
                    expanded={activeDropdown === "education"}
                    onToggle={() => setActiveDropdown(activeDropdown === "education" ? null : "education")}
                >
                    {renderCollection("education", "Education", "education entry", createEducationEntry, (entry, update) => <EducationFields entry={entry} update={update} />)}
                </Panel>
                <Panel
                    id="work-experience"
                    title="Work Experience"
                    expanded={activeDropdown === "work-experience"}
                    onToggle={() => setActiveDropdown(activeDropdown === "work-experience" ? null : "work-experience")}
                >
                    {renderCollection("workExperience", "Work Experience", "work experience entry", createWorkExperienceEntry, (entry, update) => <WorkExperienceFields entry={entry} update={update} />)}
                </Panel>
                <Panel
                    id="skills"
                    title="Skills"
                    expanded={activeDropdown === "skills"}
                    onToggle={() => setActiveDropdown(activeDropdown === "skills" ? null : "skills")}
                >
                    {renderCollection("skills", "Skills", "skill", createSkillEntry, (entry, update) => <SkillFields entry={entry} update={update} />)}
                </Panel>
                <Panel
                    id="projects"
                    title="Projects"
                    expanded={activeDropdown === "projects"}
                    onToggle={() => setActiveDropdown(activeDropdown === "projects" ? null : "projects")}
                >
                    {renderCollection("projects", "Projects", "project", createProjectEntry, (entry, update) => <ProjectFields entry={entry} update={update} />)}
                </Panel>
                <Panel
                    id="certifications"
                    title="Certifications"
                    expanded={activeDropdown === "certifications"}
                    onToggle={() => setActiveDropdown(activeDropdown === "certifications" ? null : "certifications")}
                >
                    {renderCollection("certifications", "Certifications", "certification", createCertificationEntry, (entry, update) => <CertificationFields entry={entry} update={update} />)}
                </Panel>
                <Panel
                    id="languages"
                    title="Languages"
                    expanded={activeDropdown === "languages"}
                    onToggle={() => setActiveDropdown(activeDropdown === "languages" ? null : "languages")}
                >
                    {renderCollection("languages", "Languages", "language", createLanguageEntry, (entry, update) => <LanguageFields entry={entry} update={update} />)}
                </Panel>
            </aside>
        </div>
    );
}
Menu.propTypes = {
    cvDocument: cvDocumentPropType.isRequired,
    onUpdatePersonalInfo: PropTypes.func.isRequired,
    onUpdateSummary: PropTypes.func.isRequired,
    onAddEntry: PropTypes.func.isRequired,
    onUpdateEntry: PropTypes.func.isRequired,
    onRemoveEntry: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
};
