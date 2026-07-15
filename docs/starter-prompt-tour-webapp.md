# Starter Prompt — Interactive 360° Tour Platform

Copy everything below this line into Claude in your IDE.

---

## Context

You are the lead engineer on a new project in a fresh, empty repo (`interactive-webapps`). We are building an **interactive virtual tour web platform** — think of it as a productized version of https://www.montepiz.com/tour/start.html (a Pano2VR-style 360° hotel tour), but custom-built, brandable, and reusable across clients.

**Target sectors, in order of go-to-market priority:**
1. **Architectural firms & construction companies** (first client vertical — we have rendered files available):" D:\Renders" let prospects/clients walk through a building that only exists as renders.
2. **Hotels**: room and property walkthroughs to drive bookings.
3. **Tourism ministry / safari operators**: destination previews.

**Product promise:** a visitor opens a link and can freely look around and move through a space — a building render, a hotel suite, a safari lodge — directly in the browser, mobile included. We are constrained by whatever media each client provides, so the platform must be media-driven and config-driven: onboarding a new client tour means adding assets + a config file, never writing new code.

## Reference behavior to replicate (from the Monte Piz tour)

- Full-screen 360° equirectangular panorama viewer: drag/swipe to look around, scroll/pinch to zoom, gyroscope on mobile
- Hotspots embedded in each scene that navigate to adjacent scenes (walk from lobby → hallway → room)
- Thumbnail strip / scene gallery to jump directly to any scene
- Auto-rotate when idle, fullscreen toggle, branded loading screen, client logo overlay
- Optional info hotspots that open a small popup (e.g., "Master bedroom — 24 m²", materials, booking CTA)

## Required stack (do not re-litigate unless you find a blocker)

- **Next.js (latest stable, App Router) + TypeScript (strict) + Tailwind CSS**
- **Photo Sphere Viewer** (`@photo-sphere-viewer/core`) with plugins: `virtual-tour-plugin`, `markers-plugin`, `gallery-plugin`, `gyroscope-plugin`, `autorotate-plugin`. The viewer must live in a client component (`'use client'`), dynamically imported with SSR disabled.
- No backend, no database, no auth in v1. Static/SSG-friendly. Deployable to Vercel or a VPS behind nginx.
- Assets live in `/public/tours/<tour-slug>/`. Tour definitions live in `/content/tours/<tour-slug>.json` (or `.ts`), validated with zod.

## Core architecture requirements

1. **Config-driven tours.** A tour config defines: tour metadata (title, client, sector, branding colors, logo), an ordered list of scenes, and per scene: panorama file, thumbnail, initial camera yaw/pitch, link-hotspots (target scene + position), and info-hotspots (title, body, optional image/CTA).
2. **Routes:**
   - `/` — simple landing page pitching the product per sector (architecture, hotels, tourism) with links to demo tours
   - `/tours` — grid of available tours
   - `/tours/[slug]` — the full-screen tour player
3. **Two rendering modes per tour** (declared in config):
   - `mode: "360"` — the full Photo Sphere Viewer virtual tour (primary product)
   - `mode: "showcase"` — graceful fallback for clients who only supply flat renders: a polished full-screen image story (keyboard/swipe navigation, captions, optional before/after slider). Same config shape, same route.
4. **Performance:** lazy-load panoramas, preload only adjacent scenes, show loading progress, serve responsive thumbnails. Assume panoramas up to 8192×4096 JPEG.
5. **Mobile-first.** Touch and gyroscope must work; UI chrome must not obstruct the view on small screens.
6. **Demo content:** until real renders arrive, generate or source 2–3 placeholder equirectangular images (a procedural gradient sky with labeled markers is fine) and wire up a complete 3-scene demo tour ("demo-architecture") proving scene-to-scene hotspot navigation.

## Workflow — follow this strictly

Work in phases with approval gates. **Do not write implementation code until Phase 0 is approved.**

- **Phase 0 — Audit & options memo.** Inspect the (empty) repo and environment. Produce a short memo: proposed folder structure, tour config schema (full TypeScript types), any stack risks (e.g., Photo Sphere Viewer + Next.js SSR pitfalls and how you'll handle them), and anything you'd deviate on with justification. Wait for my approval.
- **Phase 1 — Scaffold.** Next.js + TS + Tailwind project, linting, folder structure, config schema + zod validation, placeholder assets. Runs clean with `npm run dev`.
- **Phase 2 — Tour engine.** The `/tours/[slug]` player with Photo Sphere Viewer: multi-scene navigation via hotspots, driven entirely by the JSON config. Demo tour fully walkable.
- **Phase 3 — UI chrome.** Thumbnail gallery strip, fullscreen, auto-rotate with idle detection, loading screen, client logo/branding from config, info-hotspot popups.
- **Phase 4 — Showcase mode + landing.** The flat-render fallback mode, the sector landing page, and the `/tours` index.
- **Phase 5 — Polish.** Mobile/gyro QA, performance pass (adjacent-scene preloading, image optimization), SEO metadata per tour, README documenting exactly how to add a new client tour.

At the end of each phase: summarize what changed, list files touched, state how to verify it manually, and stop for my approval before continuing.

## Quality bar

- TypeScript strict, no `any` in the config schema or player logic
- Every hardcoded value that a client would want to change must live in the tour config
- No paid libraries or services
- Commit-sized, reviewable changes — do not dump the whole app in one pass

Start with Phase 0 now.
