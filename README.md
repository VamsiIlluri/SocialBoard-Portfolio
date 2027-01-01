# SocialBoard

**AI-assisted social media drafting and scheduling** · Lewis University · Fall 2026

SocialBoard helps a social media manager turn a brief into a draft, review it, and choose where and when to publish. The draft can include an AI-generated image, but the caption works independently. This case study focuses on the path from a prompt to a saved draft.

**Team** · Yeshwanth Bommagani (team lead), Ramteja Chikkudu and Vamsi Krishna Illuri  
**Stack** · React, TypeScript, Vite, Tailwind CSS, Node.js, Express and MongoDB

## My contribution

I’m Vamsi Krishna Illuri. I worked on AI-assisted drafting, media uploads, social account integration and testing. For the local demo, I ran the client and API, checked the MongoDB connection, signed in and generated a LinkedIn draft in AI Composer.

## From prompt to draft

1. **Compose.** The React client sends a prompt, tone and image preference to the authenticated `POST /api/posts/generate` endpoint.
2. **Generate.** The Express controller asks Gemini for a caption and a description that can guide image generation.
3. **Handle optional media.** When requested, the server submits the image description to Leonardo AI, checks the job status and uploads a completed image to Cloudinary. If the image request fails, the controller can still save the caption.
4. **Review.** The API saves the result in MongoDB with the user ID. AI Composer can load previous drafts through `GET /api/posts/generations`. Scheduling is a separate action.

## Demo and review

The test prompt asked for a LinkedIn introduction to AI Civilization, a project in early development. The generated draft announced a launch and described a working reliability engine. Both claims went beyond the prompt. I left the draft unpublished.

A more accurate opening would be *“I’ve started building AI Civilization to explore how AI agents could collaborate and earn trust over time.”*

<img src="./ai-composer.png" width="640" alt="SocialBoard review window with the prompt and generated LinkedIn draft. No channels are selected and the Schedule Post button is inactive.">

## What I tested

| Area | Local result |
| --- | --- |
| Client and API | Vite served the app, Express started and MongoDB connected. |
| Account access | I signed in and opened the dashboard. |
| Text generation | AI Composer returned a draft that I could review in the scheduling window. |
| Image generation and media storage | I did not run a separate end-to-end Leonardo AI and Cloudinary test. |
| Social accounts and publishing | I did not verify live account connections or publish a post. Automatic scheduling was paused for the demo. |

## Next test

Use a simulated image-service error to check that the caption stays available in draft history and the interface tells the user that the image failed. This would exercise the fallback without spending image credits or connecting a live social account.

---

## Repository Structure

- `client/` — React, TypeScript, Vite and Tailwind CSS frontend
- `server/` — Node.js, Express and MongoDB backend

## Technologies and Integrations

- Google Gemini AI
- Leonardo AI
- Cloudinary
- Zernio API
- JWT Authentication
- Node Cron

## Local Development

Install dependencies and configure the required environment variables.

### Backend

    cd server
    npm ci
    npm run server

### Frontend

    cd client
    npm ci
    npm run dev

## Security

Environment files and API credentials must be configured locally.
Sensitive configuration files are excluded through `.gitignore`.

## Project Information

Developed as a collaborative Master's in Computer Science
project at Lewis University, Fall 2026.
