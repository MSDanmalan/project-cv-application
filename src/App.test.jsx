import { StrictMode } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

function renderApp() {
    return render(
        <StrictMode>
            <App />
        </StrictMode>
    );
}

afterEach(() => {
    vi.restoreAllMocks();
    document.body.style.overflow = "";
});

async function openEditor(user) {
    await user.click(screen.getByRole("button", { name: "Open CV editor" }));
    expect(screen.getByRole("dialog", { name: "CV editor" })).toBeInTheDocument();
}

async function openSection(user, title) {
    const trigger = screen.getByRole("button", { name: title });
    await user.click(trigger);
    return trigger;
}

describe("CV editor integration", () => {
    it("calls the browser print dialog when Export PDF is clicked", async () => {
        const user = userEvent.setup();
        const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});
        renderApp();

        await user.click(screen.getByRole("button", { name: "Export PDF" }));

        expect(printSpy).toHaveBeenCalledOnce();
    });

    it("updates the personal information preview as fields change", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Personal Info");
        await user.type(screen.getByLabelText("Name"), "Ada Lovelace");
        await user.type(screen.getByLabelText("Email"), "ada@example.com");
        await user.type(screen.getByLabelText("Phone"), "+1 555 0100");
        await user.type(screen.getByLabelText("Address"), "London");

        expect(screen.getByRole("heading", { name: "Ada Lovelace" })).toBeInTheDocument();
        expect(screen.getByText("ada@example.com")).toBeInTheDocument();
        expect(screen.getByText("+1 555 0100")).toBeInTheDocument();
        expect(screen.getByText("London")).toBeInTheDocument();
    });

    it("updates the education preview immediately", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Education");
        await user.type(screen.getByLabelText("School name"), "Northwestern University");
        await user.type(screen.getByLabelText("Title of study"), "Economics");
        fireEvent.change(screen.getByLabelText("Study date"), { target: { value: "2020-05-15" } });

        const educationTable = screen.getByRole("table", { name: "Education" });
        expect(educationTable).toHaveTextContent("Northwestern University");
        expect(educationTable).toHaveTextContent("Economics");
        expect(within(educationTable).getByText("2020-05-15")).toBeInTheDocument();
    });

    it("updates the experience preview immediately", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Experience");
        await user.type(screen.getByLabelText("Company name"), "Example Labs");
        await user.type(screen.getByLabelText("Position title"), "Frontend Engineer");
        fireEvent.change(screen.getByLabelText("Work date"), { target: { value: "2024-02-01" } });
        await user.type(screen.getByLabelText("Responsibilities"), "Built accessible interfaces");

        const experienceTable = screen.getByRole("table", { name: "Experience" });
        expect(within(experienceTable).getByText("Frontend Engineer, Example Labs")).toBeInTheDocument();
        expect(within(experienceTable).getByText("2024-02-01")).toBeInTheDocument();
        expect(within(experienceTable).getByText("Built accessible interfaces")).toBeInTheDocument();
    });

    it("preserves data across independent section updates", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        await openSection(user, "Education");
        await user.type(screen.getByLabelText("School name"), "State University");
        await user.click(screen.getByRole("button", { name: "Done" }));

        await openSection(user, "Experience");
        await user.type(screen.getByLabelText("Company name"), "North Star Inc.");
        await user.click(screen.getByRole("button", { name: "Done" }));

        await openSection(user, "Personal Info");
        await user.type(screen.getByLabelText("Name"), "Grace Hopper");

        expect(screen.getByRole("heading", { name: "Grace Hopper" })).toBeInTheDocument();
        expect(screen.getByRole("table", { name: "Education" })).toHaveTextContent("State University");
        expect(screen.getByRole("table", { name: "Experience" })).toHaveTextContent("North Star Inc.");
    });

    it("Done collapses the active section without losing values", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        const educationTrigger = await openSection(user, "Education");
        await user.type(screen.getByLabelText("School name"), "City College");
        await user.click(screen.getByRole("button", { name: "Done" }));

        expect(educationTrigger).toHaveAttribute("aria-expanded", "false");
        expect(screen.getByRole("dialog", { name: "CV editor" })).toBeInTheDocument();
        expect(screen.getByRole("table", { name: "Education" })).toHaveTextContent("City College");

        await user.click(educationTrigger);
        expect(screen.getByLabelText("School name")).toHaveValue("City College");
    });

    it("Escape closes the editor, restores focus, and unlocks page scrolling", async () => {
        const user = userEvent.setup();
        renderApp();
        const menuToggle = screen.getByRole("button", { name: "Open CV editor" });

        await user.click(menuToggle);
        expect(document.body).toHaveStyle({ overflow: "hidden" });
        await user.keyboard("{Escape}");

        expect(screen.queryByRole("dialog", { name: "CV editor" })).not.toBeInTheDocument();
        expect(document.body).not.toHaveStyle({ overflow: "hidden" });
        expect(screen.getByRole("button", { name: "Open CV editor" })).toHaveFocus();
    });

    it("the backdrop closes the editor, restores focus, and unlocks page scrolling", async () => {
        const user = userEvent.setup();
        renderApp();
        const menuToggle = screen.getByRole("button", { name: "Open CV editor" });

        await user.click(menuToggle);
        expect(document.body).toHaveStyle({ overflow: "hidden" });
        await user.click(screen.getByRole("button", { name: "Dismiss editor backdrop" }));

        expect(screen.queryByRole("dialog", { name: "CV editor" })).not.toBeInTheDocument();
        expect(document.body).not.toHaveStyle({ overflow: "hidden" });
        expect(screen.getByRole("button", { name: "Open CV editor" })).toHaveFocus();
    });

    it("opens and closes the editor from the navbar toggle", async () => {
        const user = userEvent.setup();
        renderApp();

        await user.click(screen.getByRole("button", { name: "Open CV editor" }));
        const closeToggle = screen.getByRole("button", { name: "Close CV editor" });
        expect(closeToggle).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByRole("dialog", { name: "CV editor" })).toBeInTheDocument();
        expect(document.body).toHaveStyle({ overflow: "hidden" });

        await user.click(closeToggle);

        expect(screen.queryByRole("dialog", { name: "CV editor" })).not.toBeInTheDocument();
        expect(document.body).not.toHaveStyle({ overflow: "hidden" });
        expect(screen.getByRole("button", { name: "Open CV editor" })).toHaveFocus();
    });

    it("supports keyboard focus and activation for accordion sections", async () => {
        const user = userEvent.setup();
        renderApp();

        await openEditor(user);
        const personalInfoTrigger = screen.getByRole("button", { name: "Personal Info" });
        expect(personalInfoTrigger).toHaveFocus();

        await user.tab();
        const educationTrigger = screen.getByRole("button", { name: "Education" });
        expect(educationTrigger).toHaveFocus();

        await user.keyboard("{Enter}");
        expect(educationTrigger).toHaveAttribute("aria-expanded", "true");
        expect(screen.getByLabelText("School name")).toBeInTheDocument();
        expect(educationTrigger).toHaveFocus();
        expect(screen.getByRole("dialog", { name: "CV editor" })).toBeInTheDocument();
        expect(document.body).toHaveStyle({ overflow: "hidden" });

        await user.keyboard("{Enter}");
        expect(educationTrigger).toHaveAttribute("aria-expanded", "false");
        expect(screen.queryByLabelText("School name")).not.toBeInTheDocument();
        expect(educationTrigger).toHaveFocus();
        expect(document.body).toHaveStyle({ overflow: "hidden" });

        await user.keyboard("{Escape}");
        expect(screen.queryByRole("dialog", { name: "CV editor" })).not.toBeInTheDocument();
        expect(document.body).not.toHaveStyle({ overflow: "hidden" });
        expect(screen.getByRole("button", { name: "Open CV editor" })).toHaveFocus();
    });

    it("shows empty states and readable partial entries without date row headers", async () => {
        const user = userEvent.setup();
        renderApp();

        const educationTable = screen.getByRole("table", { name: "Education" });
        const experienceTable = screen.getByRole("table", { name: "Experience" });
        expect(within(educationTable).getByText("No education details added yet.")).toBeInTheDocument();
        expect(within(experienceTable).getByText("No experience details added yet.")).toBeInTheDocument();

        await openEditor(user);
        await openSection(user, "Education");
        await user.type(screen.getByLabelText("Title of study"), "Computer Science");
        await openSection(user, "Experience");
        await user.type(screen.getByLabelText("Responsibilities"), "Supported the engineering team");

        expect(within(educationTable).getByText("Computer Science")).toBeInTheDocument();
        expect(within(educationTable).queryByRole("rowheader")).not.toBeInTheDocument();
        expect(within(experienceTable).getByText("Supported the engineering team")).toBeInTheDocument();
        expect(within(experienceTable).queryByRole("rowheader")).not.toBeInTheDocument();
        expect(within(educationTable).queryByText("No education details added yet.")).not.toBeInTheDocument();
        expect(within(experienceTable).queryByText("No experience details added yet.")).not.toBeInTheDocument();
    });
});
