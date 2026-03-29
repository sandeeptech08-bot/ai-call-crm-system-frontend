/// <reference types="next" />
/// <reference types="next/image-types/global" />
import "./.next/dev/types/routes.d.ts";

// NOTE: This file should not be edited
// see https://nextjs.org/docs/app/api-reference/config/typescript for more information.
┌─────────────────────────────────────────────────────────────────┐
│                         BROWSER (User)                          │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTP + WebSocket
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│              NEXT.JS FRONTEND  (localhost:3000)                 │
│                                                                 │
│  Pages:  /login  /register  /dashboard  /leads  /assistants    │
│          /projects  /call-history  /profile                     │
│                                                                 │
│  Auth.js v5  ──→  /api/auth/[...nextauth]                      │
│  (session cookie encrypted with AUTH_SECRET)                    │
│                                                                 │
│  Next.js API Routes (Proxy Layer):                              │
│  /api/agents/*  /api/leads/*  /api/projects/*                  │
│  /api/phone-numbers  /api/call-history/*                        │
│  /api/dashboard  /api/voices                                    │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTP (Bearer accessToken)
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│              EXPRESS BACKEND  (localhost:8080)                  │
│                                                                 │
│  authMiddleware → JWT verify → req.user attach                  │
│                                                                 │
│  Routes:                                                        │
│  /api/auth/*  /api/agents/*  /api/leads/*  /api/projects/*     │
│  /api/phone-numbers  /api/call-history/*  /api/webhook/bolna   │
└──┬───────────┬──────────────┬──────────────┬────────────────────┘
   │           │              │              │
   ▼           ▼              ▼              ▼
MongoDB     Redis          Bolna API     Socket.io
           (tokens        (api.bolna.ai)  (real-time)
           + queue)