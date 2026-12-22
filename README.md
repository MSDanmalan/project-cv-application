# CV Builder

A responsive, client-side CV builder with a live preview and browser-based backup and PDF export.

[Open the live demo](https://cv-app-msdanmallan.netlify.app/)

## Features

- Edit personal information, a professional summary, education, work experience, skills, projects, certifications and languages.
- Add and remove education and work experience entries, along with entries for skills, projects, certifications and languages. Preview changes as you edit.
- Automatically save the current CV document in browser `localStorage`.
- Export formatted JSON backups and import schema-validated backups. Importing asks for confirmation before replacing the open CV.
- Export a print-ready PDF through the browser's native print dialog.
- Use the two-column editor and preview on desktop, or switch between **Edit CV** and **Preview** on mobile.

## Screenshots

- [Desktop workspace](docs/screenshots/desktop-workspace.png)
- [Mobile editor](docs/screenshots/mobile-editor.png)
- [Mobile preview](docs/screenshots/mobile-preview.png)
- [File actions menu](docs/screenshots/file-actions.png)

## Technology

- React 18 and JavaScript
- Vite 8
- CSS
- ESLint 9
- Vitest 5, jsdom, and React Testing Library

## Getting started

```sh
git clone https://github.com/msdanmalan/Project-cv-application.git
cd Project-cv-application
npm install
npm run dev
```

Vite prints the local development URL after the server starts.

Run the project checks with:

```sh
npm test
npm run lint
npm run build
```

To serve a production build locally, run `npm run preview` after `npm run build`.
