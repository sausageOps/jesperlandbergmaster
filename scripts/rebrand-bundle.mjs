// Corrections that must be applied to the JavaScript bundles, not just the HTML.
//
// The runtime re-creates some of this markup after hydration, so HTML-only edits
// are insufficient: the profile overlay's social list and the email component are
// built from string literals in the bundle, and they would re-appear — with live
// hrefs — the moment Vue takes over. This file rewrites those literals at build
// time.
//
// Every rule declares the exact number of occurrences it expects. A mismatch is a
// hard build failure, deliberately: a future bundle swap must not be able to
// silently reintroduce a link to the previous owner's accounts.

import { SITE_NAME, NEUTRAL_PERSON } from './rebrand.mjs';

/**
 * Master gallery-panel geometry.
 *
 * Every project panel is sized `height × imageAspect` — the width is derived from
 * each project's own intrinsic image dimensions, so a 1372×1029 still (1.333) is
 * markedly narrower than a 2048×1204 one (1.701) at the same panel height. Casa Di
 * Solare is the reference: its dimensions are pinned here and every panel uses
 * them, which makes width, height, aspect and radius identical across the gallery.
 *
 * The image itself is drawn with a cover fit (`uvCover` in the shader) against the
 * project's own source size, so the picture CROPS to the new frame instead of
 * being stretched. The WebGL mirror reads the panel box back off the DOM
 * (`this.aspect = d.width/d.height`), so this one value drives both layers.
 */
export const PANEL_WIDTH = 2048;
export const PANEL_HEIGHT = 1204;

// The three social entries, as they appear in BOTH literal arrays in the bundle
// (the profile overlay component and the EH.profiles record). Both are mapped
// with `target:"_blank"`, so they must lose `url` and `target` together.
const SOCIAL_OLD =
  '{label:"Instagram",url:"https://www.instagram.com/jesperlandberg222/"},{label:"X",url:"https://x.com/jesper_alpacka"},{label:"LinkedIn",url:"https://www.linkedin.com/in/jesper-landberg-ba2984256/"}';
const SOCIAL_NEW = '{label:"Instagram"},{label:"X"},{label:"LinkedIn"}';

// The Email component: a clipboard write with a mailto: fallback.
const EMAIL_OLD_A = 'rd="jesper@alpacka.studio"';
const EMAIL_NEW_A = 'rd=""';

/**
 * Rules applied to a bundle. `count` is the exact expected number of matches.
 * `mode` is 'replace' (string) or 'regex'.
 *
 * Rules for the lazy-loaded route chunks. These are where the runtime REBUILDS
 * markup after hydration: the pill component decides <a> vs <span> from a `url`
 * prop, and both the /full tag list and the contact list render anchors from
 * data. Patching only the HTML would leave all three live once Vue mounts.
 *
 * Each rule's `count` is the exact expected number of matches; 0 means "must not
 * appear here, and if it stops appearing that is fine".
 */
export const CHUNK_RULES = [
  // --- Gallery cards: pin every panel to the master ratio. The expression is
  // the only place per-project dimensions reach panel geometry; replacing it
  // with a constant keeps the shared sizing logic in charge and avoids adding
  // per-project CSS overrides. The `count` assertion means the build fails if a
  // future bundle swaps this expression out. ---
  { mode: 'string',
    from: 'style:X({aspectRatio:`${s.width} / ${s.height}`}),"data-id":s.slug,"data-gl":"card"',
    to:   `style:X({aspectRatio:\`${PANEL_WIDTH} / ${PANEL_HEIGHT}\`}),"data-id":s.slug,"data-gl":"card"`,
    count: 1 },

  // --- Pill component: a `url` no longer yields an anchor. It keeps rendering
  // (same classes, same data-gl="pill", same children, same hover events) but as
  // an inert span, so every project CTA stays visually identical and dead. ---
  { mode: 'string',
    from: 'const h=N(()=>n.to?{is:ue,attrs:{to:n.to},live:!0}:n.url?{is:"a",attrs:{href:n.url,target:"_blank",rel:"noopener"},live:!0}:n.button?',
    to:   'const h=N(()=>n.to?{is:ue,attrs:{to:n.to},live:!0}:n.url?{is:"span",attrs:{},live:!0}:n.button?',
    count: 1 },

  // --- the contact list renderer in the home/newsletter chunks maps
  // `c(d).profiles` into <a href:s.url target=_blank>; with the url gone the
  // anchor must go too, or Vue emits href="undefined". ---
  { mode: 'string',
    from: 'L(c(d).profiles,s=>($(),k("li",{key:s.url},[o("a",{href:s.url,target:"_blank",rel:"noopener"},y(s.label),9,ce)])))',
    to:   'L(c(d).profiles,s=>($(),k("li",{key:s.label},[o("span",null,y(s.label))])))',
    count: 1 },

  // --- said contact list's email entry ---
  { mode: 'string',
    from: 'o("li",null,[o("a",{href:`mailto:${c(d).email}`},y(c(d).email),9,pe)])',
    to:   'o("li",null,[o("span",null,"Email")])',
    count: 1 },

  // --- /full tag list: drop the external branch so a credited studio still
  // renders as a span with identical classes (it already has a span branch). ---
  { mode: 'string',
    from: 'a.link?(i(),r("a",{key:1,ref_for:!0,ref:l(w),href:a.link,target:"_blank",rel:"noopener",class:"pointer-events-auto cursor-pointer whitespace-nowrap text-18 s:text-30 leading-none tracking-[-0.05em]",onPointerenter:s=>c(o,!0),onPointerleave:s=>c(o,!1)},v(a.title),41,ae)):(i(),r("span",{key:2,ref_for:!0,ref:l(w),class:"pointer-events-auto whitespace-nowrap text-18 s:text-30 leading-none tracking-[-0.05em]",onPointerenter:s=>c(o,!0),onPointerleave:s=>c(o,!1)},v(a.title),41,oe))',
    to:   '(i(),r("span",{key:2,ref_for:!0,ref:l(w),class:"pointer-events-auto whitespace-nowrap text-18 s:text-30 leading-none tracking-[-0.05em]",onPointerenter:s=>c(o,!0),onPointerleave:s=>c(o,!1)},v(a.title),41,oe))',
    count: 1 },
];

export const BUNDLE_RULES = [
  // --- social arrays: two occurrences (profile component + EH.profiles) ---
  { mode: 'string', from: SOCIAL_OLD, to: SOCIAL_NEW, count: 2 },

  // --- the profile list maps `href:v.url` + `target:"_blank"`; without a url we
  // must also drop the target so Vue does not render an empty anchor attribute.
  { mode: 'string',
    from: 'ct("a",{ref_for:!0,ref:De(l),"data-gl":"text",href:v.url,target:"_blank",rel:"noopener",class:"label pointer-events-auto block"',
    to:   'ct("span",{ref_for:!0,ref:De(l),"data-gl":"text",class:"label pointer-events-auto block"',
    count: 1 },

  // --- email address literal (drives the mailto: fallback and the clipboard) ---
  { mode: 'string', from: EMAIL_OLD_A, to: EMAIL_NEW_A, count: 1 },

  // --- the mailto: fallback itself, so a clipboard failure does nothing ---
  { mode: 'string', from: 'window.location.href=`mailto:${rd}`;', to: 'void 0;', count: 1 },

  // --- the Email control: an anchor with a mailto: href becomes a span, so it
  // matches the SSR markup and cannot open a mail client after hydration. ---
  { mode: 'string',
    from: 'ct("a",{ref_key:"el",ref:s,"data-gl":"text",href:`mailto:${rd}`,class:"label pointer-events-auto block",onClick:o,',
    to:   'ct("span",{ref_key:"el",ref:s,"data-gl":"text",class:"label pointer-events-auto block",',
    count: 1 },

  // --- identity: the nav wordmark anchor inside the Profile component ---
  { mode: 'string', from: 'onClick:p},"Jesper Landberg",512)', to: `onClick:p},"${SITE_NAME}",512)`, count: 1 },

  // --- patch-flag arrays. Vue reads these to pick its rendering path, so each
  // must describe what the patched render call produces. `wz` belongs to the
  // profile Email control, `kz` to the profile social list. `DH` (the error
  // page's internal nav) keeps its href and is deliberately untouched. ---
  { mode: 'string', from: 'wz=["href"]', to: 'wz=[]', count: 1 },
  { mode: 'string', from: 'kz=["href","onPointerenter","onPointerleave"]',
    to: 'kz=["onPointerenter","onPointerleave"]', count: 1 },

  // --- identity: the biography's second paragraph, award tally and newsletter
  // tagline, all inside the EH record consumed by the profile overlay. ---
  { mode: 'string',
    from: 'about:"Usually lead or sole developer, responsible for front-end architecture, animation, interaction and CMS, alongside international agencies and creative teams. Freelance, and available to studios and clients anywhere.",awards:"77 awards — 30× Awwwards, 40× FWA, 3× Webby, 2× Lovie",',
    to:   'about:"Front-end architecture, animation, interaction and CMS, built alongside agencies and creative teams.",awards:"",',
    count: 1 },

  // --- identity: the visible awards line in the profile overlay ---
  { mode: 'string',
    from: '" 77 awards — 30× Awwwards, 40× FWA, 3× Webby, 2× Lovie "',
    to:   '""', count: 1 },

  // --- identity: the newsletter tagline describing an individual freelancer ---
  { mode: 'string',
    from: 'An occasional newsletter with insights and thoughts from a design engineer, drawn from over a decade of freelancing.',
    to:   'An occasional newsletter with notes on craft, process and the work behind the projects on this site.',
    count: 1 },

  // --- identity: the EH record's own name (feeds llms.txt / structured data) ---
  { mode: 'string', from: 'EH={name:"Jesper Landberg",role:"Design engineer",email:"jesper@alpacka.studio",summary:"Jesper Landberg, Swedish design engineer, named Awwwards Independent of the Year in 2022 and 2024, building visually rich, motion-driven websites.",',
    to: `EH={name:"${SITE_NAME}",role:"Design studio",email:"",summary:"${NEUTRAL_PERSON}",`,
    count: 1 },

  // --- identity: the profile overlay intro paragraph (visibly rendered) ---
  { mode: 'string', from: '" Jesper Landberg, Swedish design engineer, named Awwwards Independent of the Year in 2022 and 2024, building visually rich, motion-driven websites. Usually lead or sole developer, responsible for front-end architecture, animation, interaction and CMS, alongside international agencies and creative teams. "',
    to: `" ${NEUTRAL_PERSON} "`, count: 1 },

  // --- prose that refers to the previous owner by first name. Neutralised, not
  // name-swapped: attributing his career history to the brand would be a false
  // claim. The sentence keeps its meaning for a studio. ---
  { mode: 'string', from: 'attached: Jesper is normally the lead or only developer, and works from a design partner rather than replacing one.',
    to: 'attached: Voyagerscape works from a design partner rather than replacing one.',
    count: 1 },

  // --- identity: a source comment that still names him. Cosmetic, but it is a
  // string in the shipped bundle and would show up in any audit. ---
  { mode: 'string', from: '# authored WITH its separator (\"— Jesper Landberg\"), which is why',
    to: '# authored WITH its separator (\"— Voyagerscape\"), which is why', count: 1 },
];

/**
 * Apply the rules, asserting every declared count.
 * @returns {{text: string, applied: Array}} throws on any mismatch.
 */
export function tagRewrite(text, rules = BUNDLE_RULES, { strict = true } = {}) {
  let out = text;
  const applied = [];
  for (const r of rules) {
    const hits = out.split(r.from).length - 1;
    if (!strict && hits === 0) { applied.push({ from: r.from.slice(0, 60), count: 0 }); continue; }
    if (hits !== r.count) {
      throw new Error(
        `bundle patch: expected ${r.count} occurrence(s) of ${JSON.stringify(r.from.slice(0, 70))}, found ${hits}. ` +
        `Refusing to build — a silently unpatched bundle would leave live outbound links.`,
      );
    }
    if (r.count > 0) out = out.split(r.from).join(r.to);
    applied.push({ from: r.from.slice(0, 60), count: hits });
  }
  return { text: out, applied };
}
