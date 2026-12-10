import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import PersonalInfo from "./components/info";
import Education from "./components/education";
import Experience from "./components/experience";
import './App.css';
import Menu from "./menu";

function NavBar({ toggleMenu, showMenu, menuButtonRef }) {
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
        </nav>
    )
}
NavBar.propTypes = {
    toggleMenu: PropTypes.func.isRequired,
    showMenu: PropTypes.bool.isRequired,
    menuButtonRef: PropTypes.object.isRequired,
};

function Header({ formData }) {
    return (
        <header>
            <div className="cvHeaderContent">
                <PersonalInfo
                    CVName={formData.name || 'Ibrahim Khalil'}
                    email={formData.email || 'ibrahimKhalil@gmail.com'}
                    tel={formData.tel || '+234 902 374 7483'}
                    address={formData.address || 'Kano, Nigeria'}
                />
            </div>
        </header>
    )
}
Header.propTypes = {
    formData: PropTypes.shape({
        name: PropTypes.string,
        email: PropTypes.string,
        tel: PropTypes.string,
        address: PropTypes.string,
    }).isRequired,
};

function Main({ formData }) {
    return (
        <main>
            <Education
                schoolName={formData.schoolName}
                titleOfStudy={formData.titleOfStudy}
                dateOfStudy={formData.dateOfStudy}
            />
            <Experience
                companyName={formData.companyName}
                positionTitle={formData.positionTitle}
                workDuration={formData.workDuration}
                jobResponsibilities={formData.jobResponsibilities}
            />
        </main>
    )
}
Main.propTypes = {
    formData: PropTypes.shape({
        schoolName: PropTypes.string,
        titleOfStudy: PropTypes.string,
        dateOfStudy: PropTypes.string,
        companyName: PropTypes.string,
        positionTitle: PropTypes.string,
        workDuration: PropTypes.string,
        jobResponsibilities: PropTypes.string,
    }).isRequired,
};

export default function App() {
    const [showMenu, setShowMenu] = useState(false);
    const menuButtonRef = useRef(null);
    const wasMenuOpen = useRef(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        tel: '',
        address: '',
        schoolName: '',
        titleOfStudy: '',
        dateOfStudy: '',
        companyName: '',
        positionTitle: '',
        workDuration: '',
        jobResponsibilities: ''
    });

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
            <NavBar toggleMenu={toggleMenu} showMenu={showMenu} menuButtonRef={menuButtonRef} />
            {showMenu && <Menu formData={formData} setFormData={setFormData} onClose={closeMenu} />}
            <Header formData={formData} />
            <Main formData={formData} />
        </>
    );
}
