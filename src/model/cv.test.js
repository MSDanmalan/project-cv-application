import { describe, expect, it } from "vitest";
import {
    createCertificationEntry,
    createEducationEntry,
    createEmptyCvDocument,
    createLanguageEntry,
    createProjectEntry,
    createSkillEntry,
    createWorkExperienceEntry,
} from "./cv";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

describe("CV model factories", () => {
    it("creates an empty CV document with metadata and independent empty sections", () => {
        const document = createEmptyCvDocument();

        expect(document).toMatchObject({
            schemaVersion: 1,
            title: "Untitled CV",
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
        });
        expect(document.id).toMatch(uuidPattern);
        expect(new Date(document.createdAt).toISOString()).toBe(document.createdAt);
        expect(document.updatedAt).toBe(document.createdAt);
    });

    it.each([
        ["education", createEducationEntry, {
            institution: "",
            degree: "",
            fieldOfStudy: "",
            location: "",
            startDate: "",
            endDate: "",
            isCurrent: false,
        }],
        ["work experience", createWorkExperienceEntry, {
            company: "",
            jobTitle: "",
            location: "",
            employmentType: "",
            startDate: "",
            endDate: "",
            isCurrent: false,
            responsibilities: "",
        }],
        ["skill", createSkillEntry, {
            name: "",
            category: "",
            level: "",
        }],
        ["project", createProjectEntry, {
            name: "",
            role: "",
            description: "",
            url: "",
            technologies: [],
            startDate: "",
            endDate: "",
        }],
        ["certification", createCertificationEntry, {
            name: "",
            issuer: "",
            issueDate: "",
            expiryDate: "",
            credentialId: "",
            credentialUrl: "",
        }],
        ["language", createLanguageEntry, {
            name: "",
            proficiency: "",
        }],
    ])("creates a blank %s entry", (_name, factory, defaults) => {
        const entry = factory();

        expect(entry).toMatchObject(defaults);
        expect(entry.id).toMatch(uuidPattern);
    });

    it("assigns a distinct UUID to every new document and entry", () => {
        const ids = [
            createEmptyCvDocument().id,
            createEducationEntry().id,
            createWorkExperienceEntry().id,
            createSkillEntry().id,
            createProjectEntry().id,
            createCertificationEntry().id,
            createLanguageEntry().id,
        ];

        expect(new Set(ids).size).toBe(ids.length);
    });

    it("returns fresh objects and nested arrays without changing prior values", () => {
        const firstDocument = createEmptyCvDocument();
        const secondDocument = createEmptyCvDocument();
        const firstProject = createProjectEntry();
        const secondProject = createProjectEntry();
        const existingEntry = createEducationEntry();
        const existingEntrySnapshot = structuredClone(existingEntry);

        firstDocument.personalInfo.fullName = "Ada Lovelace";
        firstDocument.education.push(existingEntry);
        firstProject.technologies.push("React");
        createEmptyCvDocument();
        createEducationEntry();

        expect(secondDocument.personalInfo.fullName).toBe("");
        expect(secondDocument.education).toEqual([]);
        expect(firstDocument.personalInfo).not.toBe(secondDocument.personalInfo);
        expect(firstProject.technologies).not.toBe(secondProject.technologies);
        expect(secondProject.technologies).toEqual([]);
        expect(existingEntry).toEqual(existingEntrySnapshot);
    });
});
