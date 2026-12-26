# Viberation

The AI coding tool directory, Learn hub and guided walkthroughs. Next.js App
Router, Supabase, Tailwind.

## Running it

Against the shared Supabase project, which is what `.env.local` points at by
default:

```bash
npm run dev
```

Everything a visitor can see works this way. What does not is anything behind
a session: `/account`, onboarding and `/admin` all need a signed-in user, and
the shared project is production data.

## Local stack, for gated screens

Use this when the change is behind a login. It runs Postgres, GoTrue and the
rest in Docker, applies the migrations in `supabase/migrations`, and seeds a
staff account that exists only on your machine.

```bash
npx supabase start          # once per machine, pulls images
npx supabase db reset       # applies migrations + seeds
```

Point the app at it by replacing the two values in `.env.local` with the
`API_URL` and `ANON_KEY` that `npx supabase status` prints, then restart
`npm run dev`. Keep the shared values somewhere; swapping back is the same two
lines.

Then sign in:

```bash
npm run dev:login           # prints a one-time link, open it
```

The seeded account (`staff@local.test`) has **no password**. The script mints a
login link through the local stack's service-role key, so there is no
credential in the repo to leak and nothing to type into a form. It refuses to
run against any host but localhost.

### When another project already uses the ports

Every Supabase project defaults to the same ports, so `supabase start` fails
if another project's stack (`fiberflow-ops`, say) already has 54321. You don't
have to stop it. Move this one from 543xx to 553xx, before starting:

```bash
sed -i -E 's/= 543/= 553/; s/= 8083/= 8093/' supabase/config.toml
npx supabase start
```

The API is then at `http://127.0.0.1:55321`. `npx supabase status` prints the
new values for `.env.local`, and `npm run dev:login` picks them up by itself.

Don't commit the port change. When you are done, stop the stack first, then
put the file back:

```bash
npx supabase stop
git restore supabase/config.toml
```

`npx supabase db reset` reseeds and clears anything you did locally. The seed
lives in `supabase/seed-dev-staff.sql`, deliberately outside `seed.sql` so the
shared project can never pick it up.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Conventions, architecture and what is deliberately out of scope live in
`CLAUDE.md`.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy

The site runs on Netlify, which builds `main` on every push and gives every PR a deploy preview. Setup notes are in `CLAUDE.md` under Hosting; the old Vercel and Cloudflare configs are in `hosting-backup/`.
