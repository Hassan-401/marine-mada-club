# Marine Mada Football Academy — Website, Player Portal & Admin

Premium cinematic website + player-development platform for Marine Mada Football Academy (Alexandria).
Built with **Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · GSAP + ScrollTrigger · Lenis**,
running on **Cloudflare Workers** (OpenNext adapter) with **D1** (database) and **R2** (uploaded media).

> Phase 1 delivered the frontend; Phase 2 (this version) moves all data to D1, adds real sign-in,
> persistent admin/coach edits with an audit log, invite links, rate limiting and permission-checked private media.

---

## Run it

```bash
npm install
npm run db:reset:local # create the local D1 database and load the demo data (first run, or to start over)
npm run dev            # http://localhost:3000 — uses the local D1/R2 in .wrangler/
```

