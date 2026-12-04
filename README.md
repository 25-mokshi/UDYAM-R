# Udyam frontend

The Udyam frontend for the campus project, built with React, TypeScript, Vite, and React Router. It uses Zod validation and browser `localStorage`. There are no seeded partner stories or accepted portfolio examples: briefs, opportunities, applications, projects, reviews, and outcomes are created through the interface.

## Run locally

```sh
npm install
npm run dev
```

Open the local address printed by Vite (usually `http://localhost:5173`).

Node.js is used by Vite to run development and create the static build; this project does not include a Node.js backend server.

## Workflows included

- Local sign-in screen: choose a student or partner workspace profile. This does not create an account or authenticate a person.
- Partner desk: create a brief, record partner/reviewer confirmation, publish or close it, review learner requests, and assign accepted requests to projects.
- Learner workspace: browse and search published briefs, request to join with consent, record criteria progress and private check-ins, and submit a real handover link for review.
- Reviewer workflow: the named reviewer can leave feedback, request changes, or accept the deliverable after criteria are complete.
- Portfolio: accepted projects appear with their original brief context, reviewer, date, and handover link.
- Opportunities: partner-confirmed listings can be published and learners can record interest or applications with explicit consent.

## Local data and limits

All editable application data is stored in the browser under `udyam-app-state-v1`. It is scoped to the current browser profile and device; it does not sync between learners, contacts, or reviewers. The Partner desk and reviewer forms support local workflow validation, but the frontend has no authentication, server, API, database, or identity verification. Do not use browser-only data as a shared production record. Clearing site data removes the workspace.

Typography uses device fonts (Charter/Iowan/Georgia for headings and Avenir/system UI for body copy). The app does not download web fonts or use stock photos. The visual system is intentionally quiet and content-led so actual partner requests and learner work carry the page.
