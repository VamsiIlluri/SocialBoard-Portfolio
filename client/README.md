# SocialBoard client

This is the React and TypeScript interface for the [SocialBoard portfolio demo](../README.md).
Use Node.js 24 and run these commands from this directory.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. The homepage works on its own. To sign in, start the [Express API](../README.md#run-locally) in another terminal.

The client expects the API at `http://localhost:3000`. To change it, put `VITE_API_URL=http://localhost:3001` in `client/.env.local` using the port of your API, then restart Vite. Browser configuration is public. Keep credentials in `server/.env` only.

Run `npm run build` to type-check the client and create the production bundle in `dist/`.
