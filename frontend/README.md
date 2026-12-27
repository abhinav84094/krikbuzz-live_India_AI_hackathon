# Krikbuzz Live Frontend

This directory contains the Next.js web interface for Krikbuzz Live.

See the [repository README](../README.md) for the complete architecture, backend setup, environment variables, API documentation, and deployment instructions.

## Development

1. Start MongoDB and the backend from `../backend`.
2. Create `.env.local`:

   ```dotenv
   NEXT_PUBLIC_API_URL=http://localhost:5000
   NEXT_PUBLIC_WS_URL=ws://localhost:5000
   ```

3. Install dependencies and start the app:

   ```bash
   npm install
   npm run dev
   ```

Open `http://localhost:3000`.

## Commands

```bash
npm run dev
npm run lint
npm run build
npm start
```
