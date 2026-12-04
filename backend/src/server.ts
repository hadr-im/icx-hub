import app from './app';

/*
  Local entry point. Vercel does not use this file — it imports the app from
  api/index.ts and calls it per request — so nothing here may be needed in
  production. In particular, no scheduled jobs start from here: BCX Hub has
  no background syncs, and the outgoing app showed what one left running on
  a developer's laptop costs a shared service.
*/
const PORT = process.env['PORT'] ?? 4000;

app.listen(PORT, () => {
  console.log(`BCX Hub API on http://localhost:${PORT}`);
  console.log(`Swagger docs   http://localhost:${PORT}/api/docs`);
});

export default app;
