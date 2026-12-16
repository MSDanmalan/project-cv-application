const createId = () => crypto.randomUUID();

export function createEmptyCvDocument() {
    const now = new Date().toISOString();

    return {
        schemaVersion: 1,
        id: createId(),
        title: "Untitled CV",
        createdAt: now,
        updatedAt: now,
        personalInfo: {
            fullName: "",
            email: "",
            phone: "",
            address: "",
            website: "",
            linkedInUrl: "",
            githubUrl: "",
        },
        professionalSummary: "",
        education: [],
        workExperience: [],
        skills: [],
        projects: [],
        certifications: [],
        languages: [],
    };
}

export function createEducationEntry() {
    return {
        id: createId(),
        institution: "",
        degree: "",
        fieldOfStudy: "",
        location: "",
        startDate: "",
        endDate: "",
        isCurrent: false,
    };
}

export function createWorkExperienceEntry() {
    return {
        id: createId(),
        company: "",
        jobTitle: "",
        location: "",
        employmentType: "",
        startDate: "",
        endDate: "",
        isCurrent: false,
        responsibilities: "",
    };
}

export function createSkillEntry() {
    return {
        id: createId(),
        name: "",
        category: "",
        level: "",
    };
}

export function createProjectEntry() {
    return {
        id: createId(),
        name: "",
        role: "",
        description: "",
        url: "",
        technologies: [],
        startDate: "",
        endDate: "",
    };
}

export function createCertificationEntry() {
    return {
        id: createId(),
        name: "",
        issuer: "",
        issueDate: "",
        expiryDate: "",
        credentialId: "",
        credentialUrl: "",
    };
}

export function createLanguageEntry() {
    return {
        id: createId(),
        name: "",
        proficiency: "",
    };
}
