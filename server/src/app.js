import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { seed, AREAS, CATEGORIES } from './seed.js';

export const ORDER_STEPS = {
  Collect: ['Placed', 'Accepted', 'Ready to collect', 'Collected'],
  Delivery: ['Placed', 'Accepted', 'On the way', 'Delivered'],
  Visit: ['Booked', 'Confirmed', 'Your slot', 'Done'],
};
export const REFUNDED = 4;
const MISTAKE_WINDOW_MS = 10_000;

const round2 = (n) => Math.round(n * 100) / 100;

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new ApiError(status, message); };

/**
 * Builds the Kasi360 API.
 * @param {object} opts
 * @param {string} [opts.dataFile] JSON file to persist state to. Omit to keep state in memory.
 * @param {string} [opts.adminKey] Key required in the x-admin-key header for /api/admin routes.
 * @param {number} [opts.simMs] How often the demo simulator moves orders and alerts along. 0 turns it off.
 * @param {string} [opts.webDir] Folder with the exported web app to serve at /.
 */
export function createApp({ dataFile, adminKey = 'kasi-admin-demo', simMs = 0, webDir } = {}) {
  let db;
  if (dataFile && fs.existsSync(dataFile)) db = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  else db = seed();
  const save = () => { if (dataFile) fs.writeFileSync(dataFile, JSON.stringify(db, null, 2)); };
  const nextId = (prefix) => `${prefix}${++db.seq}`;
  const audit = (what) => { db.audit.unshift({ at: new Date().toISOString(), what }); };

  // ---------- helpers ----------
  const shopById = (id) => db.shops.find((s) => s.id === id);
  const isOpen = (s, d = new Date()) => d.getHours() >= s.open[0] && d.getHours() < s.open[1];
  const distance = (s) => {
    const off = AREAS[db.user.area] ?? 0;
    return Math.max(0.2, round2(Math.abs(s.km - off) + (off > 0 ? 0.3 : 0)));
  };
  const modesFor = (s) => (s.svc ? ['Visit'] : s.del ? ['Collect', 'Delivery'] : ['Collect']);
  const shopCard = (s) => ({
    id: s.id, name: s.name, cat: s.cat, area: s.area, rating: s.rating, reviews: s.reviews,
    col: s.col, wall: s.wall, awn: s.awn, k: s.k, about: s.about, eta: s.eta, delivery: s.del,
    hours: s.open, open: isOpen(s), km: distance(s), modes: modesFor(s),
    verified: s.verified, featured: s.featured, favourite: db.user.favourites.includes(s.id),
  });
  const orderView = (o) => {
    const s = shopById(o.shopId);
    return {
      ...o,
      shop: { id: s.id, name: s.name, col: s.col, k: s.k },
      steps: ORDER_STEPS[o.mode],
      statusLabel: o.status === REFUNDED ? 'Refunded' : ORDER_STEPS[o.mode][o.status],
      canCancel: o.status === 0,
    };
  };
  const myAlert = () => db.alerts.find((a) => a.userId === db.user.id && ['received', 'acknowledged'].includes(a.stage));
  const alertView = (a) => ({
    ...a,
    canCancel: ['received'].includes(a.stage) && Date.now() - Date.parse(a.createdAt) < MISTAKE_WINDOW_MS,
  });
  const contactNames = () => db.protect.contacts.map((c) => c.name.replace(/\s*\(.*\)$/, ''));
  const notifyContacts = (a, message) => {
    // SMS sending is simulated in this demo: messages are recorded on the alert.
    a.messages = a.messages || [];
    for (const c of db.protect.contacts) a.messages.push({ to: c.name, phone: c.phone, text: message, at: new Date().toISOString() });
  };
  const refund = (o, by) => {
    o.status = REFUNDED;
    db.payments.unshift({ id: nextId('PY'), orderId: o.id, kind: 'refund', amount: o.total, partnerRef: `PSP-R${db.seq}`, at: new Date().toISOString(), label: `Refund: ${shopById(o.shopId).name}` });
    if (by) audit(`${by} refunded order ${o.ref} (R${o.total.toFixed(2)})`);
  };

  // ---------- demo simulator ----------
  // Stands in for the shop and responder apps, so orders and alerts move on their own.
  function tick() {
    let changed = false;
    for (const o of db.orders) {
      if (o.status < 2) { o.status += 1; changed = true; }
    }
    for (const a of db.alerts) {
      if (a.userId === db.user.id && a.stage === 'received' && Date.now() - Date.parse(a.createdAt) >= MISTAKE_WINDOW_MS) {
        a.stage = 'acknowledged';
        a.ackBy = contactNames()[0] || 'Community responder';
        a.ackMins = Math.max(1, Math.round((Date.now() - Date.parse(a.createdAt)) / 60000));
        changed = true;
      }
    }
    if (changed) save();
  }
  const timer = simMs > 0 ? setInterval(tick, simMs) : null;
  timer?.unref?.();

  // ---------- routes ----------
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '50kb' }));
  const api = express.Router();
  const wrap = (fn) => (req, res, next) => { try { const out = fn(req, res); if (out !== undefined) res.json(out); save(); } catch (e) { next(e); } };

  api.get('/health', (_req, res) => res.json({ ok: true }));
  api.get('/meta', wrap(() => ({ areas: Object.keys(AREAS), categories: CATEGORIES, steps: ORDER_STEPS, settings: { kasipayFeePct: db.settings.kasipayFeePct, protectPrice: db.settings.protectPrice } })));

  // Customer profile
  api.get('/me', wrap(() => db.user));
  api.put('/me', wrap((req) => {
    const { name, phone, address, area } = req.body || {};
    if (name !== undefined) { if (!String(name).trim()) fail(400, 'Enter your name.'); db.user.name = String(name).trim().slice(0, 40); }
    if (phone !== undefined) db.user.phone = String(phone).trim().slice(0, 16);
    if (address !== undefined) db.user.address = String(address).trim().slice(0, 80);
    if (area !== undefined) { if (!(area in AREAS)) fail(400, 'Choose an area from the list.'); db.user.area = area; }
    return db.user;
  }));
  api.post('/me/favourites/:shopId', wrap((req) => {
    const f = db.user.favourites, id = req.params.shopId;
    if (!shopById(id)) fail(404, 'Shop not found.');
    const i = f.indexOf(id);
    if (i < 0) f.push(id); else f.splice(i, 1);
    return { favourites: f };
  }));

  // Shops and search
  api.get('/shops', wrap((req) => {
    const { cat } = req.query;
    return db.shops
      .filter((s) => s.status === 'Active' && (!cat || cat === 'all' || s.cat === cat))
      .map(shopCard)
      .sort((a, b) => a.km - b.km);
  }));
  api.get('/shops/:id', wrap((req) => {
    const s = shopById(req.params.id);
    if (!s || s.status !== 'Active') fail(404, 'This shop is not available right now.');
    return { ...shopCard(s), items: s.items };
  }));
  api.get('/search', wrap((req) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (q.length < 2) return [];
    const hits = [];
    for (const s of db.shops.filter((x) => x.status === 'Active')) {
      for (const it of s.items) {
        if ((it.n + ' ' + it.d + ' ' + s.name + ' ' + s.cat).toLowerCase().includes(q)) hits.push({ shop: shopCard(s), item: it });
      }
    }
    return hits.slice(0, 30);
  }));

  // Orders and KasiPay checkout. Prices always come from the server, never the client.
  api.get('/orders', wrap(() => db.orders.filter((o) => o.userId === db.user.id).map(orderView)));
  api.post('/checkout', wrap((req, res) => {
    const { lines, modes = {}, address } = req.body || {};
    if (!Array.isArray(lines) || !lines.length) fail(400, 'Your cart is empty.');
    const byShop = new Map();
    for (const l of lines) {
      const s = shopById(l?.shopId);
      if (!s || s.status !== 'Active') fail(400, 'A shop in your cart is not available any more.');
      const it = s.items.find((x) => x.id === l.productId);
      if (!it) fail(400, `An item from ${s.name} is not available any more.`);
      const qty = Number(l.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > 50) fail(400, 'Quantities must be between 1 and 50.');
      if (!byShop.has(s.id)) byShop.set(s.id, []);
      byShop.get(s.id).push({ productId: it.id, name: it.n, qty, price: it.p });
    }
    const created = [];
    for (const [shopId, items] of byShop) {
      const s = shopById(shopId);
      const mode = modes[shopId] || modesFor(s)[0];
      if (!modesFor(s).includes(mode)) fail(400, `${s.name} does not offer ${mode.toLowerCase()}.`);
      if (mode === 'Delivery' && !String(address || '').trim()) fail(400, 'Add a delivery address.');
      const subtotal = round2(items.reduce((t, x) => t + x.qty * x.price, 0));
      const delivery = mode === 'Delivery' ? s.del : 0;
      const total = round2(subtotal + delivery);
      const id = nextId('OR');
      created.push({
        id, ref: `KP${db.seq}`, userId: db.user.id, shopId, mode, items, subtotal, delivery, total,
        fee: round2(total * db.settings.kasipayFeePct / 100), // paid by the shop, not the customer
        status: 0, createdAt: new Date().toISOString(),
        address: mode === 'Delivery' ? String(address).trim().slice(0, 80) : undefined,
      });
    }
    // KasiPay: in production this is a hosted payment page from an approved partner.
    // Kasi360 only keeps the partner's reference, never card details.
    for (const o of created) {
      db.orders.unshift(o);
      db.payments.unshift({ id: nextId('PY'), orderId: o.id, kind: 'payment', amount: o.total, partnerRef: `PSP-${db.seq}${Math.random().toString(36).slice(2, 6).toUpperCase()}`, at: o.createdAt, label: shopById(o.shopId).name });
    }
    res.status(201);
    return { orders: created.map(orderView), total: round2(created.reduce((t, o) => t + o.total, 0)) };
  }));
  const myOrder = (id) => {
    const o = db.orders.find((x) => x.id === id && x.userId === db.user.id);
    if (!o) fail(404, 'Order not found.');
    return o;
  };
  api.post('/orders/:id/cancel', wrap((req) => {
    const o = myOrder(req.params.id);
    if (o.status !== 0) fail(409, 'The shop has already accepted this order. Message the shop to change it.');
    refund(o);
    return orderView(o);
  }));
  api.post('/orders/:id/received', wrap((req) => {
    const o = myOrder(req.params.id);
    if (o.status !== 2) fail(409, 'This order is not ready yet.');
    o.status = 3;
    return orderView(o);
  }));
  api.post('/orders/:id/rate', wrap((req) => {
    const o = myOrder(req.params.id);
    const stars = Number(req.body?.stars);
    if (o.status !== 3) fail(409, 'You can rate an order once it is done.');
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) fail(400, 'Choose 1 to 5 stars.');
    o.rating = stars;
    return orderView(o);
  }));
  api.post('/orders/:id/report', wrap((req) => {
    const o = myOrder(req.params.id);
    const msg = `Problem with order ${o.ref} from ${shopById(o.shopId).name}`;
    db.chat.push({ me: true, text: msg, at: new Date().toISOString() });
    db.chat.push({ me: false, text: 'Sorry about that. Tell us what went wrong (missing item, wrong item, late or damaged) and we will sort it out with the shop.', at: new Date().toISOString() });
    return { chat: db.chat };
  }));
  api.get('/payments', wrap(() => db.payments.filter((p) => db.orders.find((o) => o.id === p.orderId)?.userId === db.user.id)));

  // Help chat
  api.get('/chat', wrap(() => db.chat));
  api.post('/chat', wrap((req) => {
    const text = String(req.body?.text || '').trim().slice(0, 500);
    if (!text) fail(400, 'Type a message.');
    db.chat.push({ me: true, text, at: new Date().toISOString() });
    const q = text.toLowerCase();
    const reply = /refund|cancel|money back/.test(q) ? 'You can cancel an order and get a full refund until the shop accepts it. Refunds show in your KasiPay payments within 3 to 5 working days.'
      : /late|where|track|order/.test(q) ? 'Open Orders to see each step. If a delivery is more than 20 minutes late, reply here with the order number and we will contact the shop.'
      : /pay|card|kasipay|safe/.test(q) ? 'KasiPay works through an approved payment partner. Kasi360 never sees or stores your card number.'
      : 'Thanks, a support agent will reply here soon. Weekdays 08:00 to 18:00.';
    db.chat.push({ me: false, text: reply, at: new Date().toISOString() });
    return db.chat;
  }));

  // KasiProtect. It alerts contacts and community responders; it never dispatches police or ambulances.
  api.get('/protect', wrap(() => ({ ...db.protect, price: db.settings.protectPrice, current: myAlert() ? alertView(myAlert()) : null, history: db.alerts.filter((a) => a.userId === db.user.id).map(alertView) })));
  api.post('/protect/subscribe', wrap(() => { db.protect.active = true; return db.protect; }));
  api.post('/protect/unsubscribe', wrap(() => { db.protect.active = false; return db.protect; }));
  api.put('/protect/share', wrap((req) => { db.protect.share = !!req.body?.share; return db.protect; }));
  api.post('/protect/contacts', wrap((req, res) => {
    const name = String(req.body?.name || '').trim().slice(0, 40);
    const phone = String(req.body?.phone || '').replace(/[^\d+ ]/g, '').trim().slice(0, 16);
    if (!name) fail(400, 'Enter the contact\'s name.');
    if (phone.replace(/\D/g, '').length < 10) fail(400, 'Phone number needs at least 10 digits.');
    if (db.protect.contacts.length >= 5) fail(400, 'You can have up to 5 emergency contacts.');
    db.protect.contacts.push({ name, phone });
    res.status(201);
    return db.protect;
  }));
  api.delete('/protect/contacts/:i', wrap((req) => {
    const i = Number(req.params.i);
    if (!db.protect.contacts[i]) fail(404, 'Contact not found.');
    db.protect.contacts.splice(i, 1);
    return db.protect;
  }));
  api.post('/alerts', wrap((req, res) => {
    if (!db.protect.active) fail(403, 'Start KasiProtect to send alerts.');
    if (!db.protect.contacts.length) fail(400, 'Add an emergency contact first.');
    if (myAlert()) return alertView(myAlert());
    const { lat, lng } = req.body || {};
    const hasGps = db.protect.share && Number.isFinite(lat) && Number.isFinite(lng);
    const a = {
      id: nextId('AL'), userId: db.user.id, who: db.user.name, area: db.user.area,
      location: db.protect.share ? (hasGps ? { lat: round2(lat * 1000) / 1000, lng: round2(lng * 1000) / 1000 } : { area: db.user.area }) : null,
      createdAt: new Date().toISOString(), stage: 'received', ackBy: null,
    };
    notifyContacts(a, `KasiProtect alert from ${db.user.name}${a.location ? ` near ${db.user.area}` : ''}. Please check on them.`);
    db.alerts.unshift(a);
    res.status(201);
    return alertView(a);
  }));
  const myAlertById = (id) => {
    const a = db.alerts.find((x) => x.id === id && x.userId === db.user.id);
    if (!a) fail(404, 'Alert not found.');
    return a;
  };
  api.post('/alerts/:id/cancel', wrap((req) => {
    const a = myAlertById(req.params.id);
    if (!alertView(a).canCancel) fail(409, 'This alert can no longer be cancelled. Close it when you are safe.');
    a.stage = 'cancelled';
    notifyContacts(a, `${db.user.name} sent a KasiProtect alert by mistake. No action needed.`);
    return { ...alertView(a), told: contactNames() };
  }));
  api.post('/alerts/:id/close', wrap((req) => {
    const a = myAlertById(req.params.id);
    if (!['received', 'acknowledged'].includes(a.stage)) fail(409, 'This alert is already closed.');
    a.stage = 'closed';
    a.closedAt = new Date().toISOString();
    notifyContacts(a, `${db.user.name} is safe and has closed their KasiProtect alert.`);
    return { ...alertView(a), told: contactNames() };
  }));

  // ---------- admin ----------
  const admin = express.Router();
  admin.use((req, _res, next) => next(req.get('x-admin-key') === adminKey ? undefined : new ApiError(401, 'Admin key needed.')));
  admin.get('/summary', wrap(() => {
    const today = new Date().toDateString();
    const paid = db.orders.filter((o) => o.status !== REFUNDED);
    const gmvToday = round2(paid.filter((o) => new Date(o.createdAt).toDateString() === today).reduce((t, o) => t + o.total, 0));
    return {
      activeShops: db.shops.filter((s) => s.status === 'Active').length,
      pendingShops: db.shops.filter((s) => s.status === 'Pending').map((s) => ({ id: s.id, name: s.name, cat: s.cat, area: s.area, appliedAt: s.appliedAt })),
      ordersInProgress: db.orders.filter((o) => o.status < 3).length,
      gmvToday,
      feesToday: round2(gmvToday * db.settings.kasipayFeePct / 100),
      openAlerts: db.alerts.filter((a) => a.stage === 'received').map(alertView),
      protectSubscribers: 1 + 214, // demo figure: this user plus seeded community subscribers
    };
  }));
  admin.get('/shops', wrap(() => db.shops.map((s) => ({ id: s.id, name: s.name, cat: s.cat, area: s.area, status: s.status, verified: s.verified, featured: s.featured, rating: s.rating, appliedAt: s.appliedAt }))));
  admin.post('/shops/:id/:action', wrap((req) => {
    const s = shopById(req.params.id);
    if (!s) fail(404, 'Shop not found.');
    const a = req.params.action;
    const allowed = { approve: s.status === 'Pending', decline: s.status === 'Pending', verify: s.status === 'Active' && !s.verified, feature: s.status === 'Active', suspend: s.status === 'Active', reinstate: s.status === 'Suspended' };
    if (!(a in allowed)) fail(400, 'Unknown action.');
    if (!allowed[a]) fail(409, `Can't ${a} a shop that is ${s.status.toLowerCase()}.`);
    if (a === 'approve') { s.status = 'Active'; s.verified = true; }
    if (a === 'decline') s.status = 'Declined';
    if (a === 'verify') s.verified = true;
    if (a === 'feature') s.featured = !s.featured;
    if (a === 'suspend') s.status = 'Suspended';
    if (a === 'reinstate') s.status = 'Active';
    const past = { approve: 'Approved', decline: 'Declined', verify: 'Verified', suspend: 'Suspended', reinstate: 'Reinstated', feature: s.featured ? 'Featured' : 'Unfeatured' };
    audit(`${past[a]} shop: ${s.name}`);
    return { id: s.id, status: s.status, verified: s.verified, featured: s.featured };
  }));
  admin.get('/orders', wrap(() => db.orders.map(orderView)));
  admin.post('/orders/:id/refund', wrap((req) => {
    const o = db.orders.find((x) => x.id === req.params.id);
    if (!o) fail(404, 'Order not found.');
    if (o.status >= 3) fail(409, 'Completed or refunded orders cannot be refunded here.');
    refund(o, 'Admin');
    return orderView(o);
  }));
  admin.get('/alerts', wrap(() => db.alerts.map(alertView)));
  admin.post('/alerts/:id/ack', wrap((req) => {
    const a = db.alerts.find((x) => x.id === req.params.id);
    if (!a) fail(404, 'Alert not found.');
    if (a.stage !== 'received') fail(409, 'This alert is already acknowledged or closed.');
    a.stage = 'acknowledged';
    a.ackBy = 'Kasi360 responder';
    a.ackMins = Math.max(1, Math.round((Date.now() - Date.parse(a.createdAt)) / 60000));
    audit(`Acknowledged safety alert from ${a.who}`);
    return alertView(a);
  }));
  admin.get('/settings', wrap(() => db.settings));
  admin.put('/settings', wrap((req) => {
    const b = req.body || {};
    const next = { ...db.settings };
    if (b.kasipayFeePct !== undefined) { const v = Number(b.kasipayFeePct); if (!(v >= 0 && v <= 5)) fail(400, 'KasiPay fee must be between 0% and 5%.'); next.kasipayFeePct = v; }
    if (b.protectPrice !== undefined) { const v = Number(b.protectPrice); if (!(v >= 0 && v <= 500)) fail(400, 'KasiProtect price must be between R0 and R500.'); next.protectPrice = v; }
    if (b.cancelWindowMins !== undefined) { const v = Number(b.cancelWindowMins); if (!(Number.isInteger(v) && v >= 0 && v <= 60)) fail(400, 'Cancel window must be 0 to 60 minutes.'); next.cancelWindowMins = v; }
    for (const k of Object.keys(next)) if (next[k] !== db.settings[k]) audit(`Changed ${k} from ${db.settings[k]} to ${next[k]}`);
    db.settings = next;
    return db.settings;
  }));
  admin.get('/audit', wrap(() => db.audit.slice(0, 50)));
  api.use('/admin', admin);

  // Test and demo helpers
  api.post('/dev/tick', wrap(() => { tick(); return { ok: true }; }));
  api.post('/dev/reset', wrap(() => { db = seed(); return { ok: true }; }));

  app.use('/api', api);
  app.use('/api', (_req, _res, next) => next(new ApiError(404, 'Not found.')));

  if (webDir && fs.existsSync(webDir)) {
    app.use(express.static(webDir));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(webDir, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side. Try again.' : err.message || 'Bad request.' });
  });

  app.locals.tick = tick;
  app.locals.stop = () => timer && clearInterval(timer);
  return app;
}
