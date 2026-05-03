# Smart Lost & Found Management System

This workspace contains a minimal backend and frontend scaffold for the Smart Lost & Found app described.

Structure:
- `server/` — Express + Socket.IO backend
- `client/` — Vite + React + Tailwind frontend

Run backend:
```
cd server
npm install
npm start
```

Run frontend:
```
cd client
npm install
npm run dev
```

Notes:
- Authentication is proxied to PESUAuth (`/api/auth`). Passwords are not stored locally.
- This is a demo scaffold (in-memory subscriptions, no DB). For production, add persistent storage, validation, and secure deployment.
