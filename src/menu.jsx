import { useRef, useState } from "react";
import PropTypes from "prop-types";

const formDataPropType = PropTypes.shape({
    name: PropTypes.string,
    email: PropTypes.string,
    tel: PropTypes.string,
    address: PropTypes.string,
    schoolName: PropTypes.string,
    titleOfStudy: PropTypes.string,
    dateOfStudy: PropTypes.string,
    companyName: PropTypes.string,
    positionTitle: PropTypes.string,
    workDuration: PropTypes.string,
    jobResponsibilities: PropTypes.string,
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

function PersonalInfoForm({ formData, setFormData, onDone }) {
    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((previous) => ({ ...previous, [name]: value }));
    };

    return (
        <form onSubmit={(event) => { event.preventDefault(); onDone(); }} className="dropdownForm">
            <fieldset className="dropdownFields">
                <legend>Personal information</legend>
                <label htmlFor="name">Name</label>
                <input type="text" id="name" name="name" autoComplete="name" value={formData.name} onChange={handleChange} />

                <label htmlFor="email">Email</label>
                <input type="email" id="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} />

                <label htmlFor="tel">Phone</label>
                <input type="tel" id="tel" name="tel" autoComplete="tel" value={formData.tel} onChange={handleChange} />

                <label htmlFor="address">Address</label>
                <input type="text" id="address" name="address" autoComplete="street-address" value={formData.address} onChange={handleChange} />
            </fieldset>
            <button type="submit" className="submitFormButton">Done</button>
        </form>
    );
}
PersonalInfoForm.propTypes = {
    formData: formDataPropType.isRequired,
    setFormData: PropTypes.func.isRequired,
    onDone: PropTypes.func.isRequired,
};

function EducationForm({ formData, setFormData, onDone }) {
    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((previous) => ({ ...previous, [name]: value }));
    };

    return (
        <form onSubmit={(event) => { event.preventDefault(); onDone(); }} className="dropdownForm">
            <fieldset className="dropdownFields">
                <legend>Education details</legend>
                <label htmlFor="schoolName">School name</label>
                <input type="text" id="schoolName" name="schoolName" autoComplete="organization" value={formData.schoolName} onChange={handleChange} />

                <label htmlFor="titleOfStudy">Title of study</label>
                <input type="text" id="titleOfStudy" name="titleOfStudy" value={formData.titleOfStudy} onChange={handleChange} />

                <label htmlFor="dateOfStudy">Study date</label>
                <input type="date" id="dateOfStudy" name="dateOfStudy" value={formData.dateOfStudy} onChange={handleChange} />
            </fieldset>
            <button type="submit" className="submitFormButton">Done</button>
        </form>
    );
}
EducationForm.propTypes = {
    formData: formDataPropType.isRequired,
    setFormData: PropTypes.func.isRequired,
    onDone: PropTypes.func.isRequired,
};

function ExperienceForm({ formData, setFormData, onDone }) {
    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((previous) => ({ ...previous, [name]: value }));
    };

    return (
        <form onSubmit={(event) => { event.preventDefault(); onDone(); }} className="dropdownForm">
            <fieldset className="dropdownFields">
                <legend>Experience details</legend>
                <label htmlFor="companyName">Company name</label>
                <input type="text" id="companyName" name="companyName" autoComplete="organization" value={formData.companyName} onChange={handleChange} />

                <label htmlFor="positionTitle">Position title</label>
                <input type="text" id="positionTitle" name="positionTitle" value={formData.positionTitle} onChange={handleChange} />

                <label htmlFor="workDuration">Work date</label>
                <input type="date" id="workDuration" name="workDuration" value={formData.workDuration} onChange={handleChange} />

                <label htmlFor="jobResponsibilities">Responsibilities</label>
                <textarea id="jobResponsibilities" name="jobResponsibilities" rows={4} value={formData.jobResponsibilities} onChange={handleChange} />
            </fieldset>
            <button type="submit" className="submitFormButton">Done</button>
        </form>
    );
}
ExperienceForm.propTypes = {
    formData: formDataPropType.isRequired,
    setFormData: PropTypes.func.isRequired,
    onDone: PropTypes.func.isRequired,
};

export default function Menu({ formData, setFormData, onClose }) {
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

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
        }
    };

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
                    <PersonalInfoForm formData={formData} setFormData={setFormData} onDone={closeSection} />
                </Panel>
                <Panel
                    id="education"
                    title="Education"
                    expanded={activeDropdown === "education"}
                    onToggle={() => setActiveDropdown(activeDropdown === "education" ? null : "education")}
                >
                    <EducationForm formData={formData} setFormData={setFormData} onDone={closeSection} />
                </Panel>
                <Panel
                    id="experience"
                    title="Experience"
                    expanded={activeDropdown === "experience"}
                    onToggle={() => setActiveDropdown(activeDropdown === "experience" ? null : "experience")}
                >
                    <ExperienceForm formData={formData} setFormData={setFormData} onDone={closeSection} />
                </Panel>
            </aside>
        </div>
    );
}
Menu.propTypes = {
    formData: formDataPropType.isRequired,
    setFormData: PropTypes.func.isRequired,
    onClose: PropTypes.func.isRequired,
};
