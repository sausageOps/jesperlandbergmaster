// Local DatoCMS-compatible GraphQL shim. This is the FALLBACK content path:
// the browser normally hydrates from the prerendered _payload.json files and
// never issues a GraphQL request. If a payload cache miss ever triggers the
// bundled DatoCMS client, it hits this endpoint (the bundle's endpoint string
// is patched to /api/graphql) and receives the identical dataset, served from
// content/*.json with CDN hosts stripped so all media resolves locally.
//
// Supported operations (the only three the site uses): Projects, Home, Site.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const CDN_HOSTS = ['https://www.datocms-assets.com', 'https://image.mux.com', 'https://stream.mux.com'];
function localize(obj) {
  let txt = JSON.stringify(obj);
  for (const h of CDN_HOSTS) txt = txt.split(h).join('');
  return JSON.parse(txt);
}
const projects = localize(JSON.parse(fs.readFileSync(path.join(root, 'content/projects.json'), 'utf8')));
const home = localize(JSON.parse(fs.readFileSync(path.join(root, 'content/home.json'), 'utf8')));
const site = localize(JSON.parse(fs.readFileSync(path.join(root, 'content/site.json'), 'utf8')));

function readBody(req, limit = 256 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export async function handleGraphql(req, res) {
  let body;
  try { body = JSON.parse(await readBody(req) || '{}'); }
  catch { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ errors: [{ message: 'Invalid JSON' }] })); }
  const query = String(body.query || '');
  let data;
  if (/query\s+Projects/.test(query)) data = projects.data;
  else if (/query\s+Home/.test(query)) data = home.data;
  else if (/query\s+Site/.test(query)) data = site.data;
  else {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ errors: [{ message: 'Unsupported operation. This local shim serves Projects, Home and Site only.' }] }));
  }
  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify({ data }));
}
