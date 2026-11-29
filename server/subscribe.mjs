// Independent newsletter backend — preserves the original frontend contract:
//   POST /api/subscribe {email, company}
//     -> 200 {pending:true}  (double opt-in: "Almost there, confirm via the email just sent.")
//     -> 200 {pending:false} (immediate: "On the list. Talk soon.")
//     -> 400 {message:"That address does not look right, one more try."}
//   Honeypot field `company` filled -> silent accept, nothing stored.
//
// Storage: data/subscriptions.json (local, editable, independently owned).
// Delivery: the confirmation email is written to data/outbox/*.eml and the
// confirmation URL is logged. No external email provider is required to run
// locally; set SUBSCRIBE_MODE=immediate to skip double opt-in. To send real
// email, replace deliver() with your provider/SMTP integration.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dataDir = path.join(root, 'data');
const storeFile = path.join(dataDir, 'subscriptions.json');
const outboxDir = path.join(dataDir, 'outbox');
fs.mkdirSync(outboxDir, { recursive: true });

const MODE = process.env.SUBSCRIBE_MODE || 'double-opt-in'; // or 'immediate'
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function loadStore() {
  try { return JSON.parse(fs.readFileSync(storeFile, 'utf8')); }
  catch { return { subscriptions: [] }; }
}
function saveStore(store) {
  fs.writeFileSync(storeFile, JSON.stringify(store, null, 2));
}
function readBody(req, limit = 16 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
function json(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function deliver(subscription, confirmUrl) {
  // Local, inspectable delivery: write the exact email that would be sent.
  const eml = [
    `From: Jesper Landberg <newsletter@local>`,
    `To: ${subscription.email}`,
    `Subject: Confirm your subscription`,
    `Content-Type: text/plain; charset=utf-8`,
    ``,
    `Almost there. Confirm your subscription to the occasional newsletter:`,
    ``,
    confirmUrl,
    ``,
    `If you did not request this, ignore this email.`,
  ].join('\r\n');
  const file = path.join(outboxDir, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.eml`);
  fs.writeFileSync(file, eml);
  console.log(`[subscribe] confirmation for ${subscription.email}: ${confirmUrl} (email written to ${path.relative(root, file)})`);
}

export async function handleSubscribe(req, res) {
  let body;
  try { body = JSON.parse(await readBody(req) || '{}'); }
  catch { return json(res, 400, { message: 'That did not take, try again in a moment.' }); }
  const email = String(body.email || '').trim();
  const company = String(body.company || '');

  // Honeypot: bots fill the hidden company field. Accept silently, store nothing.
  if (company) return json(res, 200, { pending: false });

  if (!EMAIL_RE.test(email)) {
    return json(res, 400, { message: 'That address does not look right, one more try.' });
  }

  const store = loadStore();
  const existing = store.subscriptions.find(s => s.email.toLowerCase() === email.toLowerCase());
  if (existing && existing.status === 'confirmed') return json(res, 200, { pending: false });

  if (MODE === 'immediate') {
    if (existing) { existing.status = 'confirmed'; existing.confirmedAt = new Date().toISOString(); }
    else store.subscriptions.push({ email, status: 'confirmed', createdAt: new Date().toISOString(), confirmedAt: new Date().toISOString() });
    saveStore(store);
    console.log(`[subscribe] confirmed (immediate): ${email}`);
    return json(res, 200, { pending: false });
  }

  const token = crypto.randomBytes(24).toString('hex');
  if (existing) { existing.status = 'pending'; existing.token = token; existing.createdAt = new Date().toISOString(); }
  else store.subscriptions.push({ email, status: 'pending', token, createdAt: new Date().toISOString() });
  saveStore(store);
  const host = req.headers.host || 'localhost:3000';
  const proto = req.headers['x-forwarded-proto'] || 'http';
  deliver(existing || store.subscriptions[store.subscriptions.length - 1], `${proto}://${host}/api/confirm?token=${token}`);
  return json(res, 200, { pending: true });
}

export async function handleConfirm(req, res, u) {
  const token = u.searchParams.get('token') || '';
  const store = loadStore();
  const sub = store.subscriptions.find(s => s.token === token && s.status === 'pending');
  if (!sub) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<!doctype html><meta charset="utf-8"><title>Newsletter</title><body style="font-family:sans-serif;background:#000;color:#fff;display:grid;place-items:center;height:100vh"><p>This confirmation link is invalid or was already used.</p></body>');
  }
  sub.status = 'confirmed';
  sub.confirmedAt = new Date().toISOString();
  delete sub.token;
  saveStore(store);
  console.log(`[subscribe] confirmed: ${sub.email}`);
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<!doctype html><meta charset="utf-8"><title>Newsletter</title><body style="font-family:sans-serif;background:#000;color:#fff;display:grid;place-items:center;height:100vh"><p>On the list. Talk soon.</p></body>');
}
