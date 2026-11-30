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

## Desktop/tablet per-frame scroll cost
The home patch tags the panels its own controller owns at measure time, so the
per-frame hooks test track membership with a property read instead of one
`closest()` walk per card, title and pill (measured: 43.9 -> 20.0 ancestor walks
per render tick at >=650px, mobile unchanged). The card field is memoised per
panel per frame and derives its half-height directly from the camera instead of
allocating a sheet; quaternions are reused scratch objects; the floor anchor
reuses the rect the controller already measured instead of forcing a layout read;
and a settled panel no longer rewrites an identical translate3d every frame.
Mobile geometry, controller, shaders and renderer are untouched.

## Desktop/tablet mobile-reference edge and scroll response
The home patch reuses the mobile WebGL viewport veil. It samples the mobile
scroll-bulge field and its local tangent at each card centre, moving and tilting
the flat card, title and pill together without per-vertex curvature. The desktop
column also uses the mobile input target and parking margin. On desktop home,
the floor grid and its reflection are disabled while its base lighting remains;
the original grid setting is restored on mobile or when leaving home.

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
