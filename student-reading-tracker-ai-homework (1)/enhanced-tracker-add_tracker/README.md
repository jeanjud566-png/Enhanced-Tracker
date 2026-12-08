# Student Reading Tracker — AI Integration

This project adds an AI Book Recommendations feature to the existing Student Reading Tracker. A reader enters a favorite book and can optionally add its author, a preferred genre, and other interests. The server sends that information to Google's Gemini API and returns three recommendations with short explanations.

## Features
- Existing student directory, editing, and soft-delete/anonymization workflow.
- AI-generated book recommendations through a server-side Gemini API request.
- API-key protection: the Gemini key is read only by the Express server and is never exposed in React/browser code.
- Loading, validation, and error states in the recommendation form.

## Requirements
- Node.js 18 or newer (the server uses the built-in `fetch`).
- The existing Neon PostgreSQL database and `DATABASE_URL`.
- A Gemini API key from Google AI Studio: https://aistudio.google.com/app/apikey

## Run locally
1. Create a `.env` file in the project root using `.env.example` as a template. Add your real `DATABASE_URL` and `GEMINI_API_KEY`. Do not commit `.env`.
2. Install the server dependencies and generate the Prisma client: `cd server && npm install && npx prisma generate --schema ../prisma/schema.prisma`.
3. Start the API from the `server` folder: `npm run dev` (it listens on port 5000).
4. In another terminal, install and start the React client: `cd client && npm install && npm start`.
5. The React development server is configured to proxy `/api` requests to `http://localhost:5000`.

## Deploy
The React client is configured for Netlify in `netlify.toml`. The Express API must also be hosted at a public HTTPS URL because Netlify static hosting does not run this Express server automatically.

1. Push this project to a GitHub repository on a separate homework branch.
2. Create a Netlify site from that repository. Netlify should detect the `client` base directory and use `npm run build` with `build` as the publish directory.
3. Deploy the Express server to a Node host (for example, Render). For a Render Web Service using the repository root as its root directory, use build command `cd server && npm install && npx prisma generate --schema ../prisma/schema.prisma && npm run build` and start command `cd server && npm start`. Set `DATABASE_URL` and `GEMINI_API_KEY` in that host's environment settings. The current server enables CORS; restrict it to your Netlify domain before production if desired.
4. In Netlify site environment variables, add `REACT_APP_API_BASE_URL` with the deployed server's API base URL, ending in `/api`. Trigger a fresh Netlify deploy after setting it.
5. Test the deployed student list and generate AI recommendations before submitting the Netlify deploy/preview URL.

## Homework branch
From the repository root, create a new branch before committing this work:

```bash
git switch -c hw-ai-integration
```

Then commit and push:

```bash
git add .
git commit -m "Add AI book recommendations"
git push -u origin hw-ai-integration
```

## Environment variables
- `DATABASE_URL`: existing Neon PostgreSQL connection string (server only).
- `GEMINI_API_KEY`: Google Gemini API key (server only).
- `GEMINI_MODEL`: optional Gemini model name; defaults to `gemini-2.5-flash`.
- `REACT_APP_API_BASE_URL`: public API base URL used by the React client, ending in `/api`.

Never put `GEMINI_API_KEY` in a variable beginning with `REACT_APP_`, commit it to Git, or paste it into frontend code.
