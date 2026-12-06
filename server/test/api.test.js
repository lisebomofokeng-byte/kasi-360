import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

let server, base;
const KEY = 'test-key';

before(async () => {
  const app = createApp({ adminKey: KEY, simMs: 0 });
  await new Promise((r) => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());
beforeEach(() => call('POST', '/dev/reset'));

async function call(method, path, body, headers = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
const adminCall = (m, p, b) => call(m, p, b, { 'x-admin-key': KEY });

test('lists only active shops, nearest first', async () => {
  const { status, body } = await call('GET', '/shops');
  assert.equal(status, 200);
  assert.ok(body.length >= 8);
  assert.ok(!body.some((s) => s.id === 's9'), 'pending shop hidden');
  for (let i = 1; i < body.length; i++) assert.ok(body[i - 1].km <= body[i].km);
});

test('checkout prices come from the server, not the client', async () => {
  const { status, body } = await call('POST', '/checkout', {
    lines: [{ shopId: 's1', productId: 's1-p1', qty: 2, price: 1 }, { shopId: 's1', productId: 's1-p2', qty: 1 }],
    modes: { s1: 'Delivery' },
    address: '1 Test St',
  });
  assert.equal(status, 201);
  assert.equal(body.orders.length, 1);
  const o = body.orders[0];
  assert.equal(o.subtotal, 89.99);
  assert.equal(o.delivery, 15);
  assert.equal(o.total, 104.99);
  assert.equal(o.statusLabel, 'Placed');
  const pay = await call('GET', '/payments');
  assert.equal(pay.body[0].orderId, o.id);
  assert.match(pay.body[0].partnerRef, /^PSP-/);
  assert.ok(!JSON.stringify(pay.body).match(/card|pan|cvv/i), 'no card data stored');
});

test('checkout rejects bad input', async () => {
  assert.equal((await call('POST', '/checkout', { lines: [] })).status, 400);
  assert.equal((await call('POST', '/checkout', { lines: [{ shopId: 's1', productId: 's1-p1', qty: 0 }] })).status, 400);
  assert.equal((await call('POST', '/checkout', { lines: [{ shopId: 's9', productId: 's9-p1', qty: 1 }] })).status, 400);
  const noAddr = await call('POST', '/checkout', { lines: [{ shopId: 's1', productId: 's1-p1', qty: 1 }], modes: { s1: 'Delivery' } });
  assert.equal(noAddr.status, 400);
  assert.equal(noAddr.body.error, 'Add a delivery address.');
  assert.equal((await call('POST', '/checkout', { lines: [{ shopId: 's6', productId: 's6-p1', qty: 1 }], modes: { s6: 'Delivery' } })).status, 400);
});

test('an order can be cancelled only before the shop accepts it', async () => {
  const { body } = await call('POST', '/checkout', { lines: [{ shopId: 's3', productId: 's3-p1', qty: 1 }] });
  const id = body.orders[0].id;
  const c = await call('POST', `/orders/${id}/cancel`);
  assert.equal(c.status, 200);
  assert.equal(c.body.statusLabel, 'Refunded');
  const pay = await call('GET', '/payments');
  assert.equal(pay.body[0].kind, 'refund');

  const second = await call('POST', '/checkout', { lines: [{ shopId: 's3', productId: 's3-p1', qty: 1 }] });
  await call('POST', '/dev/tick');
  assert.equal((await call('POST', `/orders/${second.body.orders[0].id}/cancel`)).status, 409);
});

test('orders move through their steps and can be rated', async () => {
  const { body } = await call('POST', '/checkout', { lines: [{ shopId: 's1', productId: 's1-p1', qty: 1 }], modes: { s1: 'Collect' } });
  const id = body.orders[0].id;
  assert.equal((await call('POST', `/orders/${id}/received`)).status, 409);
  await call('POST', '/dev/tick');
  await call('POST', '/dev/tick');
  const got = await call('POST', `/orders/${id}/received`);
  assert.equal(got.body.statusLabel, 'Collected');
  assert.equal((await call('POST', `/orders/${id}/rate`, { stars: 6 })).status, 400);
  assert.equal((await call('POST', `/orders/${id}/rate`, { stars: 4 })).body.rating, 4);
});

test('KasiProtect alert: received, cancel within 10 seconds, contacts told', async () => {
  const sent = await call('POST', '/alerts', { lat: -26.2389, lng: 27.9086 });
  assert.equal(sent.status, 201);
  assert.equal(sent.body.stage, 'received');
  assert.equal(sent.body.canCancel, true);
  assert.equal(sent.body.messages.length, 2);
  assert.ok(!/police|ambulance|dispatch/i.test(JSON.stringify(sent.body.messages)), 'never claims dispatch');
  const again = await call('POST', '/alerts', {});
  assert.equal(again.body.id, sent.body.id, 'no duplicate open alerts');
  const cancel = await call('POST', `/alerts/${sent.body.id}/cancel`);
  assert.equal(cancel.body.stage, 'cancelled');
  assert.deepEqual(cancel.body.told, ['Thabo Khumalo', 'Orlando West CPF patrol']);
  assert.equal((await call('GET', '/protect')).body.current, null);
});

test('KasiProtect alert: acknowledged by a responder, then closed as safe', async () => {
  const sent = await call('POST', '/alerts', {});
  const ack = await adminCall('POST', `/admin/alerts/${sent.body.id}/ack`);
  assert.equal(ack.body.stage, 'acknowledged');
  assert.equal((await call('POST', `/alerts/${sent.body.id}/cancel`)).status, 409);
  const closed = await call('POST', `/alerts/${sent.body.id}/close`);
  assert.equal(closed.body.stage, 'closed');
  assert.match(closed.body.messages.at(-1).text, /is safe/);
});

test('alerts need a subscription and a contact', async () => {
  await call('DELETE', '/protect/contacts/1');
  await call('DELETE', '/protect/contacts/0');
  assert.equal((await call('POST', '/alerts', {})).status, 400);
  await call('POST', '/protect/unsubscribe');
  assert.equal((await call('POST', '/alerts', {})).status, 403);
  assert.equal((await call('POST', '/protect/contacts', { name: 'A', phone: '123' })).status, 400);
  assert.equal((await call('POST', '/protect/contacts', { name: 'Ma', phone: '082 555 0199' })).status, 201);
});

test('admin routes need the admin key', async () => {
  assert.equal((await call('GET', '/admin/summary')).status, 401);
  assert.equal((await call('GET', '/admin/summary', undefined, { 'x-admin-key': 'wrong' })).status, 401);
  const s = await adminCall('GET', '/admin/summary');
  assert.equal(s.status, 200);
  assert.equal(s.body.pendingShops.length, 2);
});

test('admin approves a shop, changes the fee, and both are audited', async () => {
  assert.equal((await adminCall('POST', '/admin/shops/s9/approve')).body.status, 'Active');
  assert.ok((await call('GET', '/shops')).body.some((s) => s.id === 's9'));
  assert.equal((await adminCall('POST', '/admin/shops/s9/approve')).status, 409);
  assert.equal((await adminCall('PUT', '/admin/settings', { kasipayFeePct: 9 })).status, 400);
  assert.equal((await adminCall('PUT', '/admin/settings', { kasipayFeePct: 1.5 })).body.kasipayFeePct, 1.5);
  const log = (await adminCall('GET', '/admin/audit')).body.map((x) => x.what);
  assert.ok(log.includes('Approved shop: Gogo Dlamini\'s Atchaar'));
  assert.ok(log.includes('Changed kasipayFeePct from 1 to 1.5'));
});

test('unknown routes and bad JSON return clear errors', async () => {
  assert.equal((await call('GET', '/nope')).status, 404);
  const res = await fetch(base + '/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{bad' });
  assert.equal(res.status, 400);
});
