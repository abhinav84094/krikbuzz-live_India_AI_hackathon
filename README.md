# Krikbuzz Live

Krikbuzz Live is a real-time cricket match experience that combines a simulated match engine, live ball-by-ball updates, fan predictions, moderated chat, match commentary, and an AI assistant.

The repository contains a Next.js web application and a TypeScript/Express API backed by MongoDB.

## Features

- Live match dashboard with T20 and ODI support
- Ball-by-ball simulation and score updates
- WebSocket delivery with missed-event replay
- Fan signup and login with JWT authentication
- Role-based admin match controls
- Match creation and scheduled match lifecycle
- Emergency match stopping
- Next-over prediction buckets: `0-5`, `6-10`, and `11+`
- Evaluated prediction leaderboard
- Match chat with moderation
- Gemini-powered match commentary and questions
- Responsive Next.js interface

## Technology Stack

| Area | Technology |
| --- | --- |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Backend | Node.js, Express 5, TypeScript |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens, bcrypt |
| Realtime | Native WebSocket (`ws`) |
| AI | Google Gemini API |
| Deployment | Netlify configuration for the frontend |

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── ai/
│   │   │   ├── chat/
│   │   │   ├── match/
│   │   │   └── prediction/
│   │   └── server.ts
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── context/
│   │   └── lib/
│   └── package.json
└── README.md
```

## Prerequisites

- Node.js 20 or newer
- npm
- A MongoDB database (local or hosted)
- A Google Gemini API key for AI commentary and match questions

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/abhinav84094/krikbuzz-live_India_AI_hackathon.git
cd krikbuzz-live_India_AI_hackathon
```

### 2. Configure the backend

Create `backend/.env`:

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/krikbuzz
JWT_SECRET=replace-with-a-long-random-secret
CLIENT_URL=http://localhost:3000

ADMIN_NAME=Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace-with-a-strong-password

GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.5-flash
```

The backend requires `MONGODB_URI`, `JWT_SECRET`, and all three admin variables at startup. Gemini variables are required only when using AI chat/commentary features.

### 3. Install dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 4. Start the backend

In the `backend` directory:

```bash
npm run dev
```

The API will listen on `http://localhost:5000`.

At startup, the backend connects to MongoDB, creates the configured admin user if needed, initializes a demo match, and starts the match lifecycle scheduler.

### 5. Configure the frontend

Create `frontend/.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_WS_URL=ws://localhost:5000
```

For HTTPS deployments, use `https://` for the API URL and `wss://` for the WebSocket URL.

### 6. Start the frontend

In the `frontend` directory:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment Variables

### Backend

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | Signs login and authentication tokens |
| `PORT` | No | HTTP port; defaults to `5000` |
| `CLIENT_URL` | No | Allowed CORS origin; defaults to `http://localhost:3000` |
| `ADMIN_NAME` | Yes | Initial admin display name |
| `ADMIN_EMAIL` | Yes | Initial admin login email |
| `ADMIN_PASSWORD` | Yes | Initial admin password (minimum 8 characters) |
| `GEMINI_API_KEY` | For AI features | Google Gemini API key |
| `GEMINI_MODEL` | No | Gemini model; frontend moderation defaults to `gemini-2.5-flash` |

### Frontend

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Express API base URL |
| `NEXT_PUBLIC_WS_URL` | Yes | WebSocket base URL |

## API Overview

All endpoints are prefixed with `/api`.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/signup` | Public | Create a fan account |
| `POST` | `/api/auth/login` | Public | Authenticate and receive a JWT |
| `GET` | `/api/matches` | Public | List matches |
| `GET` | `/api/matches/:id/balls?since=0` | Public | Get ball events after a sequence number |
| `POST` | `/api/matches` | Admin | Create a match |
| `POST` | `/api/matches/:id/simulate` | Admin | Start or emergency-stop a match |
| `POST` | `/api/matches/:id/ask` | Public | Ask an AI question about a match |
| `POST` | `/api/matches/:id/predictions` | Authenticated | Submit a next-over prediction |
| `GET` | `/api/matches/:id/leaderboard` | Public | Get the evaluated match leaderboard |
| `GET` | `/api/matches/:id/chat` | Public | Read chat history |
| `POST` | `/api/matches/:id/chat` | Authenticated | Send a chat message |

Send authenticated requests with:

```http
Authorization: Bearer <jwt>
```

### Example Requests

Create a match:

```bash
curl -X POST http://localhost:5000/api/matches \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin-jwt>" \
  -d '{
    "matchId": "ind-vs-eng",
    "title": "India vs England",
    "format": "T20",
    "battingTeam": "India",
    "bowlingTeam": "England",
    "scheduledStartAt": "2026-12-28T10:00:00.000Z"
  }'
```

Submit a prediction:

```bash
curl -X POST http://localhost:5000/api/matches/demo/predictions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <jwt>" \
  -d '{
    "innings": 1,
    "overNumber": 2,
    "predictedBucket": "6-10"
  }'
```

Ask a match question:

```bash
curl -X POST http://localhost:5000/api/matches/demo/ask \
  -H "Content-Type: application/json" \
  -d '{"question": "How is India batting right now?"}'
```

## WebSocket Protocol

Connect to:

```text
ws://localhost:5000/ws?matchId=<match-id>&since=<last-sequence>
```

The server replays missed ball events and continues streaming events for the selected match. Event types include ball updates, chat messages, commentary, and match lifecycle events.

## Build and Validation

Frontend:

```bash
cd frontend
npm run lint
npm run build
```

Backend:

```bash
cd backend
npm run typecheck
npm run build
```

Start the compiled backend:

```bash
cd backend
npm start
```

## Deployment

### Frontend

The repository includes `frontend/netlify.toml` for Netlify deployment. Build the `frontend` directory with:

- Build command: `npm run build`
- Publish directory: `.next`

Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_WS_URL` in the hosting environment. Rebuild after changing `NEXT_PUBLIC_*` variables.

### Backend

Deploy `backend` to a Node.js host with:

- Install command: `npm install`
- Build command: `npm run build`
- Start command: `npm start`

Provide the backend environment variables, use a persistent MongoDB deployment, and expose WebSocket upgrades on the same public host and port.
