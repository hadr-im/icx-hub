// Vercel serverless entry point. Vercel calls the default export per request
// instead of running a listener, so this imports the configured app without
// src/server.ts, which owns app.listen().

import app from '../src/app';

export default app;
