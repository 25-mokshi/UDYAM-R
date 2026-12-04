# Udyam Frontend

React + TypeScript + Vite frontend for the Udyam project.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Production build

```bash
npm run build
```

## Workspaces

- **Public landing:** overview of Udyam and the six-stage work journey.
- **Participant (student):** browse briefs, apply, track projects and milestones, and view accepted portfolio outcomes.
- **Operator (campus/partner):** create and publish briefs, review applications, assign participants, and manage opportunity listings.
- **Reviewer:** see projects assigned to the matching reviewer name and review submitted deliverables against agreed criteria.
- **Administrator:** view platform-level counts and navigate across briefs, projects, outcomes, and partner operations.

## Data and integration note

This is a frontend prototype. State is stored in the current browser's localStorage; it is not a shared database, secure authentication system, or backend role-permission layer. Role selection is for demonstrating the corresponding frontend workspace. Connect the team's backend and enforce authorization server-side before production use.

## Design note

The original Udyam light theme, color tokens, typography, shared components, and page styling are retained. The public landing page and role-specific views were added using the existing design system; no dark-theme replacement was applied.
