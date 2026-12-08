# @kibo/www

The Kibo landing page (Next.js), in English (`/en`) and Spanish (`/es`).

```bash
bun run dev:www   # from the repo root, on http://localhost:3001
```

- `src/features/<section>/` holds each section of the page, and `src/shared/` what several use.
- Texts live in `packages/i18n/src/www-messages.ts`.
- The mockups' background is `public/background.png`.
