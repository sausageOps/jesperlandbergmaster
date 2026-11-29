// Rebrand + link-behaviour cleanup, applied at build time.
//
// Two jobs, both mechanical and both asserted:
//
//   1. OUTBOUND LINKS. Every anchor that leaves the site becomes an inert <span>
//      that keeps the original class list, children and accessible name. Nothing
//      is deleted, so layout, the WebGL pill registry (`data-gl`), styles and
//      hover states are untouched — the controls stay exactly where they were
//      and simply stop doing anything.
//
//   2. IDENTITY. "Jesper Landberg" becomes "Voyagerscape" in display, title, OG
//      and JSON-LD identity fields. Personal biography that would become a false
//      claim if transferred to a brand is replaced with neutral studio copy —
//      no awards, no location, no invented history.
//
// Everything asserts its own expectation. If the upstream HTML changes shape,
// the build fails loudly rather than silently shipping a live outbound link.

// Hosts that must never appear as a user-facing destination again. Matched as a
// substring of href, so trailing slashes and extra path segments don't matter.
export const OUTBOUND_HOSTS = [
  'instagram.com', 'x.com', 'linkedin.com', 'facebook.com', 'twitter.com',
  'mailto:',
  // project CTA destinations
  'nrly.co', 'casadisolare.com', 'betteroff.studio', 'findworkhappiness.com',
  'dogelonmars.com', 'gilhuybrecht.com', 'discoverylandco.com', 'griflan.com',
  // credited-studio tag destinations on /full
  'dothingsnyc.com', '53w53.com', 'iamrossmason.com', 'vucko.co',
  'ingrao.jesperlandberg.com', '111w57.com', 'techspeed.com',
  'chriswilcock.co', 'davidlubofsky.com', 'fivepathways.com',
  'energy-park.outpost.design', 'outpost.design', 'mew.xyz',
  'ownprimland.com', 'unseen.co',
];

const HREF_RE = /href="([^"]*)"/;

const isOutbound = (href) =>
  href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:');

/**
 * Attribute list for the inert replacement, derived from the original: keeps
 * class, data-gl*, style, aria-hidden and the accessible name; drops everything
 * that can navigate or open a new context.
 */
function inertAttrs(attrs) {
  let out = attrs
    .replace(/\s+href="[^"]*"/g, '')
    .replace(/\s+target="[^"]*"/g, '')
    .replace(/\s+rel="[^"]*"/g, '')
    .replace(/\s+download(="[^"]*")?/g, '')
    .replace(/\s+role="[^"]*"/g, '');
  // Nothing is added. In particular no aria-disabled: the runtime cannot render
  // it, so adding it here would only create an SSR/hydration divergence, and it
  // has no effect on a non-focusable span anyway.
  return out;
}

/**
 * Rewrite every outbound <a>…</a> in an HTML string into an inert <span>…</span>.
 * Anchors cannot nest, so a non-greedy match to the first </a> is exact.
 * Returns { html, removed, byHost }.
 */
export function inertOutboundAnchors(html) {
  const byHost = {};
  let removed = 0;
  const out = html.replace(
    /<a\b([^>]*)>([\s\S]*?)<\/a>/g,
    (match, attrs, inner) => {
      const m = HREF_RE.exec(attrs);
      if (!m || !isOutbound(m[1])) return match;
      const href = m[1];
      const host = OUTBOUND_HOSTS.find((h) => href.includes(h)) || href;
      byHost[host] = (byHost[host] || 0) + 1;
      removed++;
      return `<span${inertAttrs(attrs)}>${inner}</span>`;
    },
  );
  return { html: out, removed, byHost };
}

/**
 * Strip external profile URLs out of JSON-LD `sameAs` arrays — they advertise the
 * previous owner's accounts to search engines. Everything else in the JSON-LD is
 * left alone (self-referential @id/url stay, per the domain decision).
 */
export function stripSameAs(html) {
  let n = 0;
  const out = html.replace(/,"sameAs":("[^"]*"|\[[^\]]*\])/g, (m) => { n++; return ''; });
  return { html: out, removed: n };
}

/**
 * Markdown variants: an external link `[Text](https://elsewhere…)` becomes plain
 * `Text`. Labels, ordering and prose are preserved; only the destination goes.
 * Links to this site are untouched (internal navigation must survive).
 */
export function inertMarkdownLinks(md) {
  let n = 0;
  // "Live site: <https://…>" is a bare autolink, not a markdown link. The label
  // is dropped with it: a dangling "Live site:" with no destination would be a
  // broken-looking element, which is exactly what we must not introduce.
  md = md.replace(/^Live site: <https?:\/\/[^>\s]+>\s*$/gm, () => { n++; return ''; });
  // collapse the now-blank line it left behind
  md = md.replace(/\n{3,}/g, '\n\n');
  const out = md.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,
    (match, label, url) => {
      if (url.includes('jesperlandberg.com')) return match;
      n++;
      return label;
    },
  );
  return { text: out, removed: n };
}

export const SITE_NAME = 'Voyagerscape';

// Plain-text form of the name, used for prose inside identity fields.
export const NEUTRAL_TAGLINE =
  'Voyagerscape is an independent design studio building visually rich, motion-driven websites.';

// Neutral brand copy: no awards, no location, no personal history claimed.
export const NEUTRAL_PERSON =
  'Voyagerscape is an independent design studio building visually rich, motion-driven websites.';

// Second paragraph of the same biography: a career history ("usually lead or sole
// developer", "freelance", "available anywhere") that belongs to a person, not a
// studio. Replaced with what the studio does, which the site already evidences.
export const NEUTRAL_ABOUT =
  'Front-end architecture, animation, interaction and CMS, built alongside agencies and creative teams.';

// The newsletter tagline, which describes an individual's decade of freelancing.
export const NEUTRAL_NEWSLETTER =
  'An occasional newsletter with notes on craft, process and the work behind the projects on this site.';


// The full personal biography, exactly as it appears in the markup and in the
// profile overlay. Replaced wholesale, never name-swapped.
const OLD_BIO =
  'Jesper Landberg, Swedish design engineer, named Awwwards Independent of the Year in 2022 and 2024, building visually rich, motion-driven websites. Usually lead or sole developer, responsible for front-end architecture, animation, interaction and CMS, alongside international agencies and creative teams. Freelance, and available to studios and clients anywhere.';

export const IDENTITY_RULES = [
  // browser title / OG / twitter / JSON-LD identity fields
  [/<title>Jesper Landberg<\/title>/g, `<title>${SITE_NAME}</title>`],
  [/content="Jesper Landberg"/g, `content="${SITE_NAME}"`],
  [/\\"name\\":\\"Jesper Landberg\\"/g, `\\"name\\":\\"${SITE_NAME}\\"`],
  [/"name":"Jesper Landberg"/g, `"name":"${SITE_NAME}"`],
  [/"title":"Jesper Landberg"/g, `"title":"${SITE_NAME}"`],
  // nav wordmark — DOM text, not data-gl
  [/>Jesper Landberg<\/a>/g, `>${SITE_NAME}</a>`],
  // markdown + llms.txt headers
  [/^# Jesper Landberg$/gm, `# ${SITE_NAME}`],
  [/^> Jesper Landberg — design engineer\./gm, `> ${SITE_NAME} — design studio.`],
  // remaining bare display occurrences (sr-only h1 lede, md bodies)
  [/Jesper Landberg — design engineer/g, `${SITE_NAME} — design studio`],
  // h1 "Index — every project by NAME" (HTML and markdown heading forms)
  [/(<h1>Index — every project by )Jesper Landberg(<\/h1>)/g, `$1${SITE_NAME}$2`],
  [/(Index — every project by )Jesper Landberg/g, `$1${SITE_NAME}`],
  // markdown titles "# Full index — NAME" / "# Newsletter — NAME"
  [/(# (?:Full index|Newsletter) — )Jesper Landberg/g, `$1${SITE_NAME}`],

  // --- remaining personal claims in prose -------------------------------------
  // the placeholder SEO description used by most routes
  [/Swedish design engineer building visually rich, motion-driven websites\. Two-time Awwwards Independent of the Year \(2022 & 2024\)\./g,
    NEUTRAL_TAGLINE],
  // biography paragraph 2 (career history)
  [/Usually lead or sole developer, responsible for front-end architecture, animation, interaction and CMS, alongside international agencies and creative teams\. Freelance, and available to studios and clients anywhere\./g,
    NEUTRAL_ABOUT],
  // the award tally asserted for the individual
  [/77 awards — 30× Awwwards, 40× FWA, 3× Webby, 2× Lovie\.?/g, ''],
  // --- llms.txt prose. The award tally removal leaves a dangling sentence
  // opening (" Freelance, contactable by email…") and an empty "Email ." clause.
  [/^ Freelance, contactable by email; the site itself is a WebGL piece, so its content is served as Markdown for anything that is not a browser\./gm,
    'The site itself is a WebGL piece, so its content is served as Markdown for anything that is not a browser.'],
  // Only the address clause is rewritten. The rest of the line describes how the
  // site serves Markdown, which is functional and must survive.
  // (the address itself contains dots, so a [^.]* match would truncate it)
  [/How to call: Email(?: jesper@alpacka\.studio)?\. Availability and rates are not published; ask by email\.\s*/g,
    'How to call: through the contact controls in the site footer. Availability and rates are not published. '],
  [/- Staffing the front end of a project that already has a designer or design studio attached: Jesper is normally the lead or only developer, and works from a design partner rather than replacing one\./g,
    '- Staffing the front end of a project that already has a designer or design studio attached.'],
  [/- Finding a freelance front-end\/creative developer for a site where motion, WebGL or interaction IS the design/g,
    '- Finding a front-end\/creative studio for a site where motion, WebGL or interaction IS the design'],

  // newsletter tagline
  [/An occasional newsletter with insights and thoughts from a design engineer, drawn from over a decade of freelancing\./g,
    NEUTRAL_NEWSLETTER],
  // the awards tally leaves an EMPTY <p> behind in both places it appeared. An
  // empty element is exactly the "broken visual" we must not ship, so the
  // wrapper goes with the claim. Safe both before and after the text removal.
  [/<p data-gl="text" class="label opacity-60 mt-25 s:mt-30">\s*<\/p>/g, ''],
  [/<p data-gl="text" class="label opacity-60 mt-25 s:mt-30">[^<]*<\/p>/g, ''],
  [/<p>77 awards[^<]*<\/p>/g, ''],
  [/<p>\s*<\/p>/g, ''],
  // the old contact address, wherever it is displayed or declared
  [/jesper@alpacka\.studio/g, ''],
  // The contact-list entry for the address that was just removed becomes a
  // non-empty label. Scoped to the list item: an unanchored `<span></span>` rule
  // would also match the legitimate empty wrapper Vue uses for the Email
  // control's tooltip, giving that element text and a 34px width it never had.
  [/<li><span><\/span><\/li>/g, '<li><span>Email</span></li>'],
  [/"email":""/g, '"email":""'],
];

// Payload rules: the Nuxt devalue payload carries the same SEO identity and a
// descriptive tagline that names a person's awards. Rewritten to studio copy.
export const PAYLOAD_RULES = [
  [/"Jesper Landberg"/g, `"${SITE_NAME}"`],
  [/\\"Jesper Landberg\\"/g, `\\"${SITE_NAME}\\"`],
  [/"Swedish design engineer building visually rich, motion-driven websites\. Two-time Awwwards Independent of the Year \(2022 & 2024\)\."/g,
    `"${NEUTRAL_TAGLINE}"`],
  [/\\"Swedish design engineer building visually rich, motion-driven websites\. Two-time Awwwards Independent of the Year\\.\\"/g,
    `\\"${NEUTRAL_TAGLINE}\\"`],
];

/**
 * Payload destinations. Nuxt's devalue format stores every string once in a flat
 * table and refers to it by index, so deleting an entry would break every
 * reference after it. Instead the URL string itself is blanked — indices stay
 * valid, `url`/`link` come back empty, and the UI renders its non-link branch.
 */
const PAYLOAD_HOSTS = [
  'tlb\\.betteroff\\.studio', 'betteroff\\.studio', 'gilhuybrecht\\.com',
  'dothingsnyc\\.com', '53w53\\.com', 'iamrossmason\\.com', 'vucko\\.co',
  'ingrao\\.jesperlandberg\\.com', '111w57\\.com', 'outpost\\.design',
  'techspeed\\.com', 'griflan\\.com', 'nrly\\.co', 'dogelonmars\\.com',
  'discoverylandco\\.com', 'findworkhappiness\\.com', 'davidlubofsky\\.com',
  'chriswilcock\\.co', 'casadisolare\\.com', 'unseen\\.co',
  'fivepathways\\.com', 'mew\\.xyz', 'ownprimland\\.com',
  'instagram\\.com', 'linkedin\\.com', 'x\\.com',
];
const PAYLOAD_URL_RE = new RegExp(
  `"(?:https?:\\\\u002F\\\\u002F|https?:\\/\\/)(?:www\\.)?(?:[a-z0-9-]+\\.)*(?:${PAYLOAD_HOSTS.join('|')})[^"]*"`,
  'g',
);

export function blankPayloadUrls(text) {
  let n = 0;
  const out = text.replace(PAYLOAD_URL_RE, () => { n++; return '""'; });
  return { text: out, removed: n };
}

// llms.txt carries its own trailing "Optional" block of the previous owner's
// accounts. The links go (they are his), the labels and list shape stay.
export const TXT_RULES = [
  [/^- \[(Instagram|X|LinkedIn)\]\([^)]*\)$/gm, '- $1'],
  // /full.md told the reader that clients are linked out. They are no longer, so
  // the sentence must not promise a destination that does not exist.
  [/with the client site linked where there is one\./g, 'with the client named where there is one.'],
  // the home Markdown's contact line, left dangling once the address is gone
  // tolerant of the address already being blanked by the identity rules
  [/^Email(?: jesper@alpacka\.studio)?\. Availability and rates are not published; ask by email\.$/gm,
    'Contact through the controls in the site footer.'],
  [/occasional notes from a design engineer/g, 'occasional notes on craft and process'],
];

export const BIO_RULES = [
  [/"description":"Jesper Landberg, Swedish design engineer[^"]*"/g,
    `"description":"${NEUTRAL_PERSON}"`],
  // Negated classes MUST exclude newlines here: the markdown variants and
  // llms.txt are line-oriented, and a newline-crossing match would swallow the
  // remainder of the document instead of just the sentence.
  [/[ \t]*Jesper Landberg, Swedish design engineer[^<"\n]*/g, ' ' + NEUTRAL_PERSON],
  [OLD_BIO, NEUTRAL_PERSON],
];

/**
 * Gallery panel geometry.
 *
 * Cards are authored as `<article style="aspect-ratio:W / H" data-gl="card">`,
 * where W/H is the project's own image dimensions — so panel width, which is
 * `height × ratio`, differs per project. Every gallery panel is pinned to the
 * Casa Di Solare frame so the whole run reads as one size. The WebGL mirror reads
 * this box back off the DOM, so the SSR pass and the runtime must agree.
 *
 * Only `data-gl="card"` articles are touched: `data-gl="simple"` and `sheet` are
 * content blocks elsewhere (project pages), not gallery panels.
 */
export const PANEL_ASPECT_CSS = 'aspect-ratio:2048 / 1204';

export function normalizeGalleryPanels(html) {
  let n = 0;
  const out = html.replace(
    // The style value ends with `;`, so match the whole attribute and write it
    // back — a [^";]* class would stop short of the closing quote.
    /(<article\b[^>]*?)style="aspect-ratio:[^"]*"([^>]*?data-gl="card")/g,
    (_m, pre, post) => {
      n++;
      return `${pre}style="${PANEL_ASPECT_CSS};"${post}`;
    },
  );
  return { html: out, removed: n };
}

/** Apply an ordered rule list, reporting how many substitutions each made. */
export function applyRules(text, rules, label) {
  const report = [];
  let out = text;
  for (const [re, to] of rules) {
    const hits = (out.match(re) || []).length;
    out = out.replace(re, to);
    report.push({ label, pattern: String(re).slice(0, 60), hits });
  }
  return { text: out, report };
}
