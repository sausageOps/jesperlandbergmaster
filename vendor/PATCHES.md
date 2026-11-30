# Runtime patches

Bundle edits are applied by `scripts/build.mjs` through `scripts/rebrand-bundle.mjs`
and `scripts/gallery-vertical.mjs`. Each patch checks its expected occurrences;
a mismatch aborts the
build rather than shipping a silently half-patched runtime. Pristine originals stay
in `vendor/original/`.

## DZyj3ghP.js
- `https://graphql.datocms.com/` -> `/api/graphql` (1 occurrence)
- Reason: guarantees content fetches never reach the upstream CMS even on a payload cache miss. The local shim serves the identical dataset from content/.

## Gallery panel geometry (mriNB3Nt.js + SSR markup)
The home-only patch replaces the Casa aspect with independently sized Siena-reference
viewport boxes in both SSR and runtime. Width breakpoints are 480 and 768px, with a
1920px track cap; the original controller breakpoint remains 650px. The WebGL mirror
reads the box from the DOM and images retain their per-project cover fit. Other route
markup retains its existing normalization.

## Desktop/tablet vertical gallery (mriNB3Nt.js + home SSR)
The home-only patch in `scripts/gallery-vertical.mjs` replaces the desktop
carousel with a vertical controller and responsive layout at 650px and up.
The mobile column, shared input plugin, folio and shaders remain unchanged.
It also anchors the home floor and clears stale intro-bar clips for this mode.

## Flat desktop/tablet gallery panels (home chunk only)
The home patch neutralizes the card ribbon, lean and hover dent uniforms at
650px and above; title and strip-pill poses follow the flat cards. The original
shader, geometry, mobile path, project routes and floor shader are unchanged.

## Desktop/tablet continuous ribbon (home chunk only)
The >=650px home controller moves the gallery as one track, the way the mobile
column does: the eased scroll is reduced to a single ribbon period (the whole
sequence plus one row gap, i.e. mobile's scrollHeight + rowGap) and every panel
is placed by adding whole periods to that one value. Panels keep their measured
rects, so their relative spacing is constant by construction; there is no perf-
card scroll animation, momentum or snapping. Panels are plain coplanar planes:
the card sheet/lean terms and the hover dent are held at zero, so no panel
bends, twists or dents. Mobile geometry, controller, shaders and renderer are
untouched.

## Desktop/tablet scroll-linked body response (home chunk only)
The mobile sheet answers a gesture through the renderer's smoothed scroll
signal. At 650px and above the same signal drives ONE rigid body transform for
the whole track - a lean about the viewport centre plus a pull-back along Z -
so the ribbon responds to position and velocity without any panel deforming:
all on-screen cards, titles and strip pills receive the identical quaternion
and the identical offset, and every panel stays a flat, coplanar plane. The
lean and pull are advanced in wall-clock time from the pending scroll the
track reports, settle to exactly zero when the gesture eases out, and are
removed with the home component. Nothing is derived per card, so there is no
per-panel lag, drift or momentum.

## Desktop/tablet mobile-reference edge
The home patch reuses the mobile WebGL viewport veil: its alpha follows the
same exponential as the mobile column instead of fading out on desktop. The
veil's shader, edge width, draw order and hideHome transition are unchanged.
On desktop home the floor grid and its reflection are disabled while its base
lighting remains; the original grid setting is restored on mobile or when
leaving home.

## Rebrand + link-behaviour cleanup (all bundles)
Every outbound destination — the previous owner's social accounts and email, the project
CTA destinations and the credited-studio tag destinations — is removed from both the
SSR markup and the runtime. Elements are kept: an anchor becomes a span with the same
class list, so layout, the `data-gl` WebGL registry and hover animations are unchanged,
and clicking does nothing. Internal routes are untouched.

- `{label:"Instagram",url:"https://www.instagram.com/jesperlandberg222/"},{label:"X",url:"https://x.com/jesper_alpacka"},{label:"LinkedIn",url:"https://www.linkedin.com/in/jesper-landberg-ba2984256/"}` -> `{label:"Instagram"},{label:"X"},{label:"LinkedIn"}` (2 occurrences)
- `ct("a",{ref_for:!0,ref:De(l),"data-gl":"text",href:v.url,target:"_blank",rel:"noopener",class:"label pointer-events-auto block"` -> `ct("span",{ref_for:!0,ref:De(l),"data-gl":"text",class:"label pointer-events-auto block"` (1 occurrence)
- `rd="jesper@alpacka.studio"` -> `rd=""` (1 occurrence)
- `window.location.href=`mailto:${rd}`;` -> `void 0;` (1 occurrence)
- `ct("a",{ref_key:"el",ref:s,"data-gl":"text",href:`mailto:${rd}`,class:"label pointer-events-auto block",onClick:o,` -> `ct("span",{ref_key:"el",ref:s,"data-gl":"text",class:"label pointer-events-auto block",` (1 occurrence)
- `onClick:p},"Jesper Landberg",512)` -> `onClick:p},"Voyagerscape",512)` (1 occurrence)
- `wz=["href"]` -> `wz=[]` (1 occurrence)
- `kz=["href","onPointerenter","onPointerleave"]` -> `kz=["onPointerenter","onPointerleave"]` (1 occurrence)
- `about:"Usually lead or sole developer, responsible for front-end architecture, animation, interaction and CMS, alongside international agencies and creative teams. Freelance, and available to studios and clients anywhere.",awards:"77 awards — 30× Awwwards, 40× FWA, 3× Webby, 2× Lovie",` -> `about:"Front-end architecture, animation, interaction and CMS, built alongside agencies and creative teams.",awards:"",` (1 occurrence)
- `" 77 awards — 30× Awwwards, 40× FWA, 3× Webby, 2× Lovie "` -> `""` (1 occurrence)
- `An occasional newsletter with insights and thoughts from a design engineer, drawn from over a decade of freelancing.` -> `An occasional newsletter with notes on craft, process and the work behind the projects on this site.` (1 occurrence)
- `EH={name:"Jesper Landberg",role:"Design engineer",email:"jesper@alpacka.studio",summary:"Jesper Landberg, Swedish design engineer, named Awwwards Independent of the Year in 2022 and 2024, building visually rich, motion-driven websites.",` -> `EH={name:"Voyagerscape",role:"Design studio",email:"",summary:"Voyagerscape is an independent design studio building visually rich, motion-driven websites.",` (1 occurrence)
- `" Jesper Landberg, Swedish design engineer, named Awwwards Independent of the Year in 2022 and 2024, building visually rich, motion-driven websites. Usually lead or sole developer, responsible for front-end architecture, animation, interaction and CMS, alongside international agencies and creative teams. "` -> `" Voyagerscape is an independent design studio building visually rich, motion-driven websites. "` (1 occurrence)
- `attached: Jesper is normally the lead or only developer, and works from a design partner rather than replacing one.` -> `attached: Voyagerscape works from a design partner rather than replacing one.` (1 occurrence)
- `# authored WITH its separator ("— Jesper Landberg"), which is why` -> `# authored WITH its separator ("— Voyagerscape"), which is why` (1 occurrence)
- `style:X({aspectRatio:`${s.width} / ${s.height}`}),"data-id":s.slug,"data-gl":"card"` -> (1 occurrence)
- `const h=N(()=>n.to?{is:ue,attrs:{to:n.to},live:!0}:n.url?{is:"a",attrs:{href:n.url,target:` -> (1 occurrence)
- `L(c(d).profiles,s=>($(),k("li",{key:s.url},[o("a",{href:s.url,target:"_blank",rel:"noopene` -> (1 occurrence)
- `o("li",null,[o("a",{href:`mailto:${c(d).email}`},y(c(d).email),9,pe)])` -> (1 occurrence)
- `a.link?(i(),r("a",{key:1,ref_for:!0,ref:l(w),href:a.link,target:"_blank",rel:"noopener",cl` -> (1 occurrence)
