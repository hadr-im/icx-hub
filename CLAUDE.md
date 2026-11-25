# ICX Hub

Sales-lead CRM for AIESEC's incoming (ICX) departments: IGV, IGT and BD.

## Source of truth

**`ICX_HUB_SPEC.md` is the agreed specification.** Read it before changing behaviour. Build in
the order of its §14, and show each step working before starting the next. A rule that changes
in conversation is written into the spec, not only into code.

## Design reference

The UI must match the **EPs Tracking Tool** at `D:\eps-tracking-tool` pixel for pixel: the same
components, theme tokens (`frontend/src/index.css`), fonts (Poppins, plus Pacifico as the brand
face), spacing, radii, tables and mobile cards. When building a screen, port the corresponding
component from there rather than redesigning it. Status pills use that app's pastel badge style.

## Layout

```
backend/    Express 5 + Prisma 6 + Postgres (Supabase), deployed on Vercel (dub1)
frontend/   React 19 + Vite 8 + Tailwind 4 + TanStack Query/Table + Base UI
```

## Backend architecture — four layers, dependencies point inward only

| Layer | Holds | May import |
|---|---|---|
| `Domain/` | entities, enums, repository interfaces (`abstracts/`), plain types | nothing outside Domain |
| `Application/` | use cases, DTOs, mappers, `AppError` | Domain |
| `Infrastructure/` | Prisma repositories, JWT, OAuth, mail, factories, the DI container | Domain, Application |
| `Presentation/` | Express routes, controllers, middlewares | Application (via the container) |

- Use cases depend on **interfaces** from `Domain/abstracts`, never on Prisma.
- Permission checks live in the **use case**, and the route also guards with `roleMiddleware`.
  Both stay, so a route remounted without its guard is still safe.
- Controllers translate `AppError` into its status code. Anything else is a 500 and its message
  is not exposed.

## Rules that are easy to get wrong

- **Only a lead's owner edits it.** TL, VP, LCP, Admin and BD view and comment (spec §6).
- **The Admin cannot validate leads.** The LCP can (spec §7.4).
- **Duplicates:** a phone or email match blocks; a name match only warns (spec §7.5).
  The database enforces the block as well.
- **No background jobs.** Nothing may start on boot that calls EXPA or another shared service.
- **Secrets stay in `.env`.** The privileged sign-up code is `PRIVILEGED_SIGNUP_CODE` and is
  never written into the repo.

## Commands

```bash
# backend
npm run dev                # API on :4000, Swagger at /api/docs
npx tsc --noEmit           # type-check
npx prisma migrate dev     # needs DATABASE_URL / DIRECT_URL in .env

# frontend
npm run dev                # :5173
npx tsc -b && npx vite build
```
