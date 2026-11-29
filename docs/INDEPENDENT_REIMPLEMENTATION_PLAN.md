# Independent Reimplementation Plan

**Phase 2 · read-only · 2026-11-29**
Exactly what must be independently reimplemented to make the user's **own** portfolio fully editable and independent, with proposed file paths, dependencies, phasing, and acceptance criteria. The original site is a **behavioural/visual reference only** — never runtime infrastructure. **The delivered migration stays frozen; nothing recovered here is merged into it.**

---

## 1. Goal & principles

- Build the user's own portfolio: own identity, content, media, gallery engine, shaders, and build.
- Reuse only **verified-permission** code: the two MIT recoveries (alpacka motion, dom-gpu-text) + OSS dependencies. Everything else is authored fresh against the behavioural spec.
- **Do not** copy the author's compiled engine, GLSL text, content, media, or font into the new project. The verbatim-recoverable bundle text (offsets in the gallery/shader reports) is a *reference for behaviour*, not a source to paste.
- Content/media fully decoupled from rendering (the schema in `CONTENT_AND_MEDIA_PIPELINE.md` is the contract).
- No dependency installs were performed during this investigation; the dependency list below is a plan, not an action.

---

## 2. Legitimate reuse foundation (available now)

| Component | Source | License | Use |
|-----------|--------|---------|-----|
| Spring/flip/drag/velocity | `@alpacka/motion` (GitHub TS) | MIT | core motion model; replaces most GSAP tween state |
| Text splitting / sticky | `@alpacka/split`, `@alpacka/sticky` | MIT | optional primitives |
| GPU-text technique + atlas build | dom-gpu-text skill `reference/*` + `glyphs.mjs` | MIT | text subsystem (port WGSL→GLSL) + font→atlas build |
| three.js r185 | npm | MIT | renderer, loaders, math |
| KTX2Loader / GLTFLoader | three.js examples | MIT | compressed textures / models |
| Basis Universal CLI (`basisu`/`toktx`) | BinomialLLC | Apache-2.0 | KTX2 compression build step |
| opentype.js | npm | MIT | glyph atlas build |
| GSAP 3.15.0 core | npm | Standard "no charge" | discrete timelines (portfolio qualifies) — **or** replace with alpacka springs + motion.dev (MIT) |
| Vue 3.5 / Nuxt 3.21 / Vite / Tailwind | npm | MIT | app framework + styling |

**Not reusable without a separate license:** the author's folio engine JS, custom GLSL (sheet/post/pill/ring/ground/hud), GraphQL comment text, content, media, ABC Diatype font + derived atlases.

---

## 3. What must be independently reimplemented

Every category-4 subsystem from `GALLERY_SOURCE_RECOVERY.md`. Proposed tree (Nuxt 3 + Vue 3 + TS + Vite + Tailwind; a `src/gl` engine independent of the framework):

```
portfolio/
├─ package.json · nuxt.config.ts · tsconfig.json · tailwind.config.ts · .env.example
├─ app/
│  ├─ app.vue                      # boot + preloader + GL mount      (ref: app setup ~1137000)
│  ├─ pages/{index, full, newsletter, [...all]}.vue
│  ├─ pages/projects/[slug].vue    # detail                          (ref: rY37MP56.js)
│  ├─ components/{Text,Pill,Simple,Award,Progress,Readable}.vue
│  ├─ composables/{useFolio,useResize,useEvent,useScroll,useContent}.ts
│  └─ plugins/{scroll,folio,prefetch}.ts
├─ src/gl/
│  ├─ core.ts                      # renderer/scenes/camera/resize/destroy   (BU @879296)
│  ├─ post.ts                      # lens/bloom/ball + trail feedback        (gU @860235; pU/mU)
│  ├─ wipe.ts                      # sheet transition                        (NU; _U @862814)
│  ├─ idle.ts                      # uniform-hash frame-skip                 (FU @877310)
│  ├─ folio.ts                     # controller, DECOMPOSED from god-object  (jB @1045514)
│  ├─ registry.ts                  # plane registration + shared-element fly (UF @1042561)
│  ├─ rail.ts                      # Full Index hover rail                   (OF @1036350)
│  ├─ sheets/{geometry,deform}.ts  # ribbon geometry + roll/twist/bow/avoid  (Yu chunk 21,532 B)
│  ├─ materials/{image,sheet,pill,ring,sky,ground,hud,award}.ts
│  ├─ text/{font,measure,layer,shaders}.ts   # PORT of MIT dom-gpu-text      (qn @909283)
│  ├─ textures.ts                  # KTX2 + manifest + plain fallback        (@1053006–1053908)
│  ├─ video.ts                     # detached VideoTexture + rVFC wake       (@1051778)
│  └─ cleanup.ts                   # dispose sweep / registry prune          (110 dispose sites)
├─ src/shaders/
│  ├─ chunks/{cover,roundedBox,clip,bulge,lean,sheet,lens}.glsl   # authored fresh
│  └─ *.{vert,frag}                # independently authored GLSL
├─ src/interaction/{scroll,drag,keyboard,pointer}.ts
├─ src/content/{schema,loader,media}.ts
├─ scripts/{glyphs.mjs (MIT), textures.mjs, media.mjs}
├─ content/{projects,home,site}.json     # OWN content
├─ public/{fonts,glyphs,textures,models,media}/
└─ test/                           # vitest + Playwright (reuse verify.mjs patterns)
```

### Module dependency graph
```
content ─→ folio ─→ { core, registry, rail, sheets, materials, text, interaction }
core ─→ { post, wipe, idle, textures, video }
text ─→ { font, measure, layer, shaders }      # MIT dom-gpu-text port
interaction ─→ @alpacka/motion (MIT)           # springs/drag/velocity
folio ─→ @alpacka/motion (MIT) + GSAP-or-MIT timelines
materials/sheets ─→ src/shaders (authored) + three (MIT)
scripts/glyphs ─→ opentype.js (MIT)            # build-time atlas
scripts/textures ─→ basisu/toktx (Apache-2.0)  # build-time KTX2
```

### Per-module reference & dependency notes
- **core.ts** — three.js; camera fov 53.4 / z 41.18 / near .1 / far 2000; DPR cap 2; antialias/alpha/high-performance; autoClear false; sRGB output; two scenes (world + overlay); tick pipeline order per shader audit §3; full destroy. Deps: three, alpacka ticker.
- **post.ts / wipe.ts / idle.ts** — three.js render targets; authored GLSL informed by the *behaviour* (lens/bloom/ball, trail feedback, two-slot sheet crossfade, uniform-hash frame skip). Do **not** paste `pU/_U/mU`; author fresh. Deps: core, three.
- **folio.ts** — decompose the ~140-method god-object into: cards, flights, titles, hole/ball, nav slots, scrub, hud, content sync. Deps: core, registry, rail, sheets, materials, text, interaction, alpacka motion, timeline lib.
- **registry.ts** — DOM↔GL bridge; `data-flip` auto/none/hold; rect measurement; fly/retire. Deps: alpacka flip/flight (MIT), core.
- **sheets/deform.ts** — ribbon geometry + deformation (roll/twist/bow/avoid/tunnel). Author the math fresh from the behavioural spec; `Yu` is reference only. Deps: three, authored GLSL.
- **materials/*.ts** — image/sheet/pill/ring/sky/ground/hud/award. Author GLSL fresh; uniform contracts documented in shader audit §2. Deps: three, authored shaders.
- **text/*.ts** — **port the MIT dom-gpu-text reference** (font/measure/layer/shaders) from WGSL to GLSL per `SKILL.md` "Porting to WebGL2 / three.js" (RGBA32F width 1024, texelFetch). Curve coverage (exact-area + Slug; credit Lengyel). Deps: MIT reference, three, opentype.js build.
- **textures.ts / video.ts / cleanup.ts** — KTX2Loader + manifest + fallback; detached VideoTexture + rVFC + visibility pause; dispose sweep. Deps: three (MIT), Basis (Apache-2.0).
- **interaction/*.ts** — custom scroll (touch/wheel/keydown + ticker), drag/inertia (alpacka drag + velocity-tracker MIT), Escape close-stack (layered, input guard), pointer. Deps: alpacka motion (MIT).
- **app/pages/components** — Nuxt/Vue; boot/preloader (3 bars, progress, min-duration, bootRelease), home strip, detail, Full Index, newsletter, catch-all; Readable sr-only for a11y/SEO. Deps: Nuxt/Vue (MIT), Tailwind (MIT), folio.
- **content/*.ts + scripts** — own schema/loader (JSON or headless CMS), media manifest, glyph atlas build (MIT glyphs.mjs), KTX2 compression (basisu). Deps: opentype.js (MIT), Basis CLI (Apache-2.0).

---

## 4. Phased plan & acceptance criteria

| Phase | Deliverable | Acceptance |
|-------|-------------|------------|
| **0** | Scaffold (Nuxt/Vite/Tailwind/TS), content schema, **own** media + **licensed/open font**, glyph atlas build | builds; content renders as plain HTML; atlas generated from own font; 0 author content |
| **1** | GL core + static image planes + textures (KTX2 + fallback) | home strip renders planes; aspect-correct; 0 external requests; offline loads |
| **2** | Text subsystem (MIT port) + DOM sync | glyph coverage crisp at any size/angle; DOM selection/a11y intact; textMatch vs DOM |
| **3** | Motion (alpacka) + shared-element flights + drag/scroll | hover/press/drag continuous (no restart); fling velocity carries; scroll smooth |
| **4** | Sheets/ribbon deformation + materials | sheet roll/twist/bow matches behavioural spec; image/sheet materials correct |
| **5** | Post/wipe/trail + project↔project transitions | lens/bloom/ball + trail; wipe crossfade; slot transitions smooth; no GPU leaks |
| **6** | HUD (pill/ring/award) + Full Index rail | pill hover disc/ring/cross/arrow; rail hover/pick; selectTitle navigation |
| **7** | Preloader/boot + lifecycle/cleanup + responsive | boot progress + min-duration; dispose on unmount; 14 widths no overflow; DPR cap |
| **8** | QA parity (behavioural) + perf + a11y/SEO | reuse verify.mjs 5-section harness: network 0 external, offline clean-profile, functional (history/newsletter/video), responsive 14/14, visual textMatch; Lighthouse/a11y pass |

**QA harness reuse:** the migration's `scripts/verify.mjs` patterns (NAV_WAIT, folioVideos polling, classifyFailed, report-merge) transfer directly to the new project's Playwright suite. Target **behavioural** parity, not pixel parity with the author's site.

---

## 5. Effort estimate (honest, rough)

This is a substantial custom engine (folio ~140 methods; ~16 custom shaders, several 15 KB+; deliberate post/wipe/trail/reflect pipeline; full lifecycle). Rough focused-engineer ranges:

- Phase 0–1 (scaffold + core + planes + textures): **1–2 weeks**
- Phase 2 (text port): **1–2 weeks** (MIT reference de-risks this)
- Phase 3 (motion + flights + drag/scroll): **1–2 weeks** (alpacka MIT de-risks)
- Phase 4 (sheets/deform + materials): **2–4 weeks** (shader/geometry tuning dominates)
- Phase 5 (post/wipe/trail + transitions): **2–3 weeks**
- Phase 6 (HUD + rail): **1–2 weeks**
- Phase 7 (boot/cleanup/responsive): **1 week**
- Phase 8 (QA/perf/a11y): **1–2 weeks**

**Total ≈ 10–18 person-weeks**, dominated by shader authoring and interaction tuning. The two MIT recoveries meaningfully reduce text + motion risk. These are planning estimates, not commitments.

---

## 6. Key decision points

1. **Shader rights.** For the user's own portfolio, **author GLSL fresh** informed by the behavioural spec + MIT text reference. The author's custom GLSL (sheet/post/pill/ring/ground/hud) is copyrighted; reusing it verbatim requires an explicit license from `jesper@alpacka.studio`. The MIT dom-gpu-text covers the *text* shaders only. **Recommendation: clean-room authorship.**
2. **GSAP vs MIT motion.** alpacka MIT springs can replace most GSAP state. Keep GSAP core for discrete timelines under its no-charge terms (portfolio qualifies), **or** go fully MIT (alpacka + motion.dev). Recommendation: alpacka-first, GSAP optional.
3. **Text backend.** WebGL2/GLSL (matches original, broad support) vs WebGPU (MIT reference native). **Recommendation: WebGL2 port** per SKILL.md guide.
4. **Framework.** Nuxt 3 (SSR/SEO/payloads, matches original behaviour) vs Vite+Vue SPA. **Recommendation: Nuxt 3** for portfolio SEO.
5. **Font.** License your own face or use an open-license font (e.g. Inter, Geist, Host Grotesk); regenerate the atlas with MIT `glyphs.mjs`. **Do not reuse ABC Diatype or its atlases.**

---

## 7. What NOT to do
- Do **not** merge recovered bundle text, the author's engine, content, media, or font into the new project (or back into the frozen migration).
- Do **not** label any authored-from-reference code as "original source."
- Do **not** hotlink the author's CDN as runtime infrastructure.
- Do **not** claim 100% parity without behavioural comparisons; do **not** claim independence without clean-profile network verification.
- Do **not** install/upgrade dependencies as part of this investigation (none were installed).

---

## 8. Independence verification (final gate)
- Clean browser profile, network log: **0 requests** to `jesperlandberg.com`, `datocms-assets.com`, `mux.com`, or any author CDN.
- Offline: app boots, gallery renders, videos play, navigation works.
- All content/media/font are the user's own (licensed/open).
- Engine source is fully editable TypeScript/GLSL in `src/`, with a working build and QA suite.
- Provenance audit passes: every file is Bucket A/B/C/E (authorized) or freshly authored; no Bucket D/F/G/H material in the new project.

**End of investigation. The migration remains frozen and delivered; this plan is the path to the user's own independent, fully editable portfolio.**
