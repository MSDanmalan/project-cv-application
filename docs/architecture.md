# CV Builder architecture

## System overview

The CV Builder is a client-side React application for editing one CV document, previewing it as it is edited, and saving or exporting that document in the browser. It has no server-side application or account layer.

The app is bootstrapped from `index.html` by `src/main.jsx`, which mounts `App` under `React.StrictMode`. React 18 provides the UI, Vite 8 builds and serves the app, and CSS handles the workspace and print layouts. `PropTypes` describes component contracts. The principal code areas are:

- `src/App.jsx` — document state, editor/preview composition, persistence orchestration, and file actions.
- `src/menu.jsx` — controlled CV editing forms and accordion state.
- `src/components/` — CV preview sections and their shared table component.
- `src/model/` — document factories, validation, localStorage, JSON import, and JSON export.
- `src/App.css` and `src/styles/` — workspace, preview, responsive, and print styling.

### Scope and limitations

The app currently supports one CV document at a time. It has no user accounts or cloud synchronization and stores the current document in the browser's `localStorage`. Storage is specific to the browser and origin, so a saved CV is not automatically available in another browser or on another device. It can also be lost if browser storage is cleared.

## Component architecture

`App` renders a `NavBar`, the responsive workspace controls, an editor pane, and a preview pane. The `NavBar` provides the native File actions disclosure, the hidden JSON file input, and save/import/export status feedback.

The editor pane renders `Menu` from `src/menu.jsx`. `Menu` composes the Personal Info and Professional Summary forms and a shared entry collection form for Education, Work Experience, Skills, Projects, Certifications, and Languages. Each panel is an accordion; `Menu` keeps only the currently expanded panel in its local `activeDropdown` state. Form values themselves come from the document passed by `App`.

The preview pane renders `Header` and `Main`, both defined in `App.jsx`. `Header` passes personal information to `PersonalInfo` (`src/components/info.jsx`). `Main` composes `ProfessionalSummary`, `Education`, `Experience`, `Skills`, `Projects`, `Certifications`, and `Languages`. Those components read document fields and render the corresponding CV section; `SectionTable` (`src/components/section-table.jsx`) supplies the shared table and empty-state structure.

## State management

The single in-memory source of truth is `cvDocument` state in `App`. Its shape is defined by the factories in `src/model/cv.js`:

- Metadata: `schemaVersion`, document `id`, `title`, `createdAt`, and `updatedAt`.
- Document-level values: `personalInfo` and `professionalSummary`.
- Repeatable arrays: `education`, `workExperience`, `skills`, `projects`, `certifications`, and `languages`.

Document and repeatable-entry factories create UUIDs with `crypto.randomUUID()`. New repeatable sections begin as empty arrays. The editor receives the document and callbacks as props; the preview receives document values as props. `App` updates document and entry objects immutably, locating entries by their IDs, and stamps content updates with a new `updatedAt` value. React re-renders both panes from the same state, so preview changes are immediate. The `mobileView` and `isMobile` values in `App` control which pane is shown on narrow screens; they are UI state and are not part of the CV document.

## Persistence

`src/model/cv-storage.js` owns storage access and document validation. `loadCvDocument` reads the namespaced key `cv-builder:document` when `App` initializes. It parses and validates stored JSON and returns the saved document if valid. Missing, malformed, invalid, unsupported-version, or inaccessible storage results in a fresh document and a corresponding status message; storage failures are caught so the app can still run.

Validation checks that the document is an object with schema version 1, valid UUID document and entry IDs, string metadata/personal fields, and correctly typed fields in each repeatable array. Duplicate IDs are rejected within an individual repeatable section.

`App` marks content updates with a `hasUnsavedChanges` ref. An effect watches `cvDocument` and calls `saveCvDocument` only after a content update, avoiding an automatic write of the initial restored document. The storage helper validates again before writing. Save success and failure are reflected through the status region in the header.

## Import and export

### JSON backup

JSON actions are grouped in the File actions menu in `NavBar`.

- **Export:** `App` passes its current document to `downloadCvBackup` in `src/model/cv-export.js`. The helper serializes the complete document with two-space indentation, creates a dated `cv-backup-YYYY-MM-DD.json` filename, and downloads it using a Blob URL and temporary anchor. It removes the anchor and revokes the URL afterward; failures return a failure result for the UI status.
- **Import:** The menu opens a hidden file input restricted to JSON. `App` clears the input after selection and passes the file to `readCvBackupFile` in `src/model/cv-import.js`. That helper reads the file, parses JSON, and reuses `validateCvDocument` from `cv-storage.js`. After successful validation, `App` asks for confirmation. Once confirmed, importing replaces the currently open CV document in full, including its metadata and entry IDs, and enters the normal autosave effect. Cancelled or failed imports leave the document unchanged and report their result in the status region.

### PDF

Export PDF calls the browser's `window.print()` from `NavBar`, opening the browser's native print dialog where the user can choose **Save as PDF**. `src/App.css` defines A4 page sizing and print rules that hide navigation and the editor and print the CV preview. Print rules also restore the preview if its mobile pane is hidden in the screen layout.

## Responsive workspace

At desktop widths, `.workspace` in `src/App.css` uses a two-column CSS grid with the editor on the left and preview on the right. At widths up to 899px, the grid becomes a single-pane layout and the **Edit CV** and **Preview** buttons are displayed. `App` tracks the `(max-width: 899px)` media query; on mobile the editor is selected initially. The buttons update `mobileView`, and the inactive pane receives the HTML `hidden` attribute, keeping its React state mounted while removing its content from display and keyboard navigation. At widths up to 400px, the application header moves its title above the status and File actions control.

## Architecture diagram

```mermaid
flowchart TD
    Browser[Browser]
    Entry["index.html and src/main.jsx"]
    App["App.jsx<br/>CV document state and callbacks"]
    Nav["NavBar<br/>File actions and status"]
    Menu["src/menu.jsx<br/>Menu and editor forms"]
    Preview[Header and Main]
    PreviewSections["src/components preview sections"]
    Factories["src/model/cv.js<br/>document and entry factories"]
    Storage["src/model/cv-storage.js<br/>validation and localStorage"]
    Import["src/model/cv-import.js<br/>file read and JSON parse"]
    Export["src/model/cv-export.js<br/>formatted JSON download"]
    Print["src/App.css<br/>A4 print rules"]
    Tests["src/App.test.jsx and src/model/*.test.js"]

    Browser --> Entry --> App
    App -->|document and callbacks| Menu
    Menu -->|immutable edit operations| App
    App -->|same cvDocument props| Preview --> PreviewSections
    Factories -->|empty document fallback| Storage
    Factories -->|new repeatable entries| Menu
    App -->|initialize and autosave| Storage
    Storage -->|validated document and status| App
    Nav -->|file selection callback| App
    App -->|selected JSON file| Import
    Import -->|validate through cv-storage| Storage
    Import -->|confirmed document replacement| App
    App -->|current CV document| Export
    Nav -->|window.print| Print
    Tests -. exercise .-> App
    Tests -. cover .-> Storage
    Tests -. cover .-> Import
    Tests -. cover .-> Export
```

## Testing architecture

`vite.config.js` configures Vitest to run in jsdom and load `src/test/setup.js`. The setup imports jest-dom matchers and performs Testing Library cleanup after each test.

`src/App.test.jsx` is the UI integration suite. It renders the actual app under `React.StrictMode` and exercises editing, live preview updates, repeatable entries, mobile pane switching, file actions, persistence, JSON import/export, and PDF print invocation. Model-focused tests live alongside their modules: `src/model/cv.test.js`, `cv-storage.test.js`, `cv-import.test.js`, and `cv-export.test.js`. They cover factories, validation and storage behavior, JSON file parsing, and download serialization/cleanup.
