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

The screenshot shows the original team demo. In the portfolio version you can edit a caption before adding it to the queue. The original stays in draft history.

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

## Run locally

Use Node.js 24, npm and a separate MongoDB development database. Start MongoDB locally or supply a connection string for an isolated database. Run the commands below from the repository root.

**1. Install the dependencies and prepare the API settings.**

```sh
npm --prefix server ci
npm --prefix client ci
cp -n server/.env.example server/.env
openssl rand -hex 32
```

Paste the generated value after `JWT_SECRET=` in `server/.env`. The example uses a local database named `socialboard_demo`. Change `MONGODB_URI` if needed. Keep credentials out of Git. Never use a team or production database for this demo.

**2. Start the Express API in the first terminal.**

```sh
npm --prefix server run server
```

Wait for the MongoDB connection message. The API defaults to [localhost on port 3000](http://localhost:3000).

**3. Start the React client in a second terminal.**

```sh
npm --prefix client run dev
```

Open the address Vite prints, usually [localhost on port 5173](http://localhost:5173). See the [client instructions](client/README.md) to change the API address.

**4. Try a post without external services.** Create a demo login, open **Scheduler**, select LinkedIn, enter a caption and choose a future time. Click **Add to queue** and check the scheduled count on the dashboard. Posts are stored in MongoDB. This server does not start the automatic publishing worker.

## Optional integrations

| Feature | Server configuration |
| --- | --- |
| AI captions | Set `GEMINI_API_KEY`. Set `GEMINI_MODEL` if your key requires a different model. |
| Media uploads | Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`. |
| AI images | Also set `LEONARDO_API_KEY`. Images default to off. If an image request fails, the caption can still be saved. |
| Social connections | Leave `ZERNIO_API_KEY` blank for the local demo. With a key, starting a connection can create a provider profile. |

Restart the API after changing settings. External services can incur charges and receive the content you submit. This version does not migrate old account associations. Check profile ownership before reusing any existing Zernio data.

## Build and test

After installing dependencies, run these checks without a database or API keys.

```sh
npm --prefix server run build
npm --prefix server test
npm --prefix client run build
```

The server tests simulate provider responses and database writes. They cover text-only drafting, image failure, account filtering and queue validation. A live OAuth connection, media upload and publication remain unverified.
