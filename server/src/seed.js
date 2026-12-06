// Sample data for the Kasi360 demo. Shops, prices and ratings are not real.

const P = (n, p, d, k) => ({ n, p, d, k });

export const AREAS = {
  'Orlando West, Soweto': 0,
  'Dube, Soweto': 1.1,
  'Meadowlands, Soweto': 2.3,
  'Pimville, Soweto': 3.2,
};

export const CATEGORIES = ['Groceries', 'Food', 'Bakery', 'Fruit & veg', 'Beauty', 'Clothing', 'Services'];

const SHOPS = [
  { id: 's1', name: "Mama Thandi's Spaza", cat: 'Groceries', area: 'Orlando West', km: 0.4, rating: 4.7, reviews: 58, col: '#23308f', wall: '#f2e6c9', awn: '#ffc93c', k: 'basket', open: [6, 21], eta: 20, del: 15, featured: true,
    about: 'Everyday groceries, airtime and fresh kotas since 2014.',
    items: [P('Kota (made fresh)', 35, 'Quarter loaf, chips, polony, cheese, egg', 'bowl'), P('White bread loaf', 19.99, '700g, baked today', 'bread'), P('Fresh milk 1L', 21.5, 'Full cream', 'bottle'), P('Eggs (6)', 29.99, 'Large', 'egg'), P('Maize meal 5kg', 79.99, 'Super maize', 'basket'), P('Cooldrink 2L', 26.99, 'Assorted flavours', 'bottle'), P('Airtime voucher R10', 10, 'All networks', 'phone')] },
  { id: 's2', name: "Nandi's Kitchen", cat: 'Food', area: 'Jabavu', km: 2.2, rating: 4.8, reviews: 63, col: '#e5482f', wall: '#fff1e6', awn: '#23308f', k: 'bowl', open: [10, 20], eta: 35, del: 20, featured: true,
    about: 'Home-cooked kasi plates. Sunday seven colours every day.',
    items: [P('Sunday seven colours', 75, 'Rice, chicken and seven sides', 'bowl'), P('Quarter bunny chow', 55, 'Beef curry', 'bread'), P('Mogodu & pap', 65, 'Saturday special', 'bowl'), P('Lunch pack', 55, 'Pap, wors and chakalaka', 'bowl'), P('Ginger beer 500ml', 18, 'Homemade', 'bottle')] },
  { id: 's3', name: 'Ekasi Bakery', cat: 'Bakery', area: 'Dube', km: 1.9, rating: 4.6, reviews: 74, col: '#b26a00', wall: '#fbe7c6', awn: '#e5482f', k: 'bread', open: [5, 18], eta: 25, del: 15,
    about: 'Vetkoek, scones and cakes baked every morning.',
    items: [P('Vetkoek (6)', 21, 'Fresh every morning', 'bread'), P('Scones (6)', 30, 'Buttermilk', 'bread'), P('Birthday cake', 280, 'Order a day ahead', 'cake'), P('Brown bread', 18.5, 'High fibre', 'bread')] },
  { id: 's4', name: 'Mzansi Fresh Veg', cat: 'Fruit & veg', area: 'Meadowlands', km: 3.4, rating: 4.4, reviews: 39, col: '#2e7d32', wall: '#e8f5e0', awn: '#ffc93c', k: 'leaf', open: [7, 18], eta: 40, del: 20,
    about: 'Fresh fruit and veg from local growers.',
    items: [P('Potatoes 2kg', 32, 'Washed', 'leaf'), P('Tomatoes 1kg', 24, 'Firm, ripe', 'leaf'), P('Spinach bunch', 15, 'Picked this morning', 'leaf'), P('Bananas (6)', 22, 'Ripe', 'leaf'), P('Onions 2kg', 28, 'Brown', 'leaf')] },
  { id: 's5', name: 'Shisanyama ka Bheki', cat: 'Food', area: 'Orlando East', km: 1.4, rating: 4.7, reviews: 140, col: '#5d2c14', wall: '#f3d9b8', awn: '#e5482f', k: 'fire', open: [11, 22], eta: 45, del: 25, featured: true,
    about: 'Weekend braai spot. Meat grilled to order.',
    items: [P('Braai plate for 1', 85, 'Wors, chops, pap, chakalaka', 'fire'), P('Braai platter for 4', 320, 'Mixed meat, pap, two salads', 'fire'), P('Wors roll', 35, 'With relish', 'fire')] },
  { id: 's6', name: 'Lerato Hair Studio', cat: 'Beauty', area: 'Orlando East', km: 1.2, rating: 4.9, reviews: 112, col: '#c2185b', wall: '#fde4ee', awn: '#ffc93c', k: 'scissors', open: [8, 18], eta: 0, del: 0, svc: true,
    about: 'Braids, cuts and treatments. Book a slot and pay ahead.',
    items: [P('Wash & blow-dry', 120, 'About 45 min', 'scissors'), P('Braids (medium)', 450, 'About 4 hours, hair included', 'scissors'), P('Kids cut', 60, 'Under 12', 'scissors')] },
  { id: 's7', name: 'Kagiso Tailoring', cat: 'Clothing', area: 'Pimville', km: 5.0, rating: 4.6, reviews: 31, col: '#6a1b9a', wall: '#efe3f6', awn: '#ffc93c', k: 'shirt', open: [8, 17], eta: 0, del: 30,
    about: 'School uniforms, alterations and shweshwe made to measure.',
    items: [P('School uniform set', 420, 'Shirt, trousers or skirt, tie', 'shirt'), P('Trouser hem', 50, 'Ready next day', 'scissors'), P('Shweshwe dress, made to measure', 650, 'Ready in 7 days', 'shirt')] },
  { id: 's8', name: "Bra Sello's Car Wash", cat: 'Services', area: 'Phiri', km: 2.6, rating: 4.5, reviews: 91, col: '#0277bd', wall: '#dff1fb', awn: '#ffc93c', k: 'car', open: [7, 18], eta: 0, del: 0, svc: true,
    about: 'Hand wash and valet while you wait.',
    items: [P('Wash & vacuum', 90, 'About 40 min', 'car'), P('Full valet', 250, 'About 2 hours', 'car'), P('Engine wash', 80, 'Add-on', 'car')] },
  { id: 's9', name: "Gogo Dlamini's Atchaar", cat: 'Groceries', area: 'Diepkloof', km: 3.8, rating: 0, reviews: 0, col: '#c77700', wall: '#fff0cc', awn: '#2e7d32', k: 'basket', open: [8, 17], eta: 40, del: 20,
    about: 'Homemade mango atchaar and chakalaka, family recipe.',
    items: [P('Mango atchaar 500g', 45, 'Medium hot', 'basket'), P('Chakalaka 400g', 35, 'Mild', 'basket')] },
  { id: 's10', name: 'Phiri Phone Repairs', cat: 'Services', area: 'Phiri', km: 2.7, rating: 0, reviews: 0, col: '#37474f', wall: '#e7ecef', awn: '#ffc93c', k: 'phone', open: [9, 18], eta: 0, del: 0, svc: true,
    about: 'Screens, batteries and charging ports fixed same day.',
    items: [P('Screen replacement', 650, 'Most Android phones', 'phone'), P('Battery replacement', 350, 'About 1 hour', 'phone')] },
];

const daysAgo = (n) => new Date(Date.now() - n * 864e5).toISOString();

export function seed() {
  const pending = ['s9', 's10'];
  return {
    shops: SHOPS.map((s) => ({
      ...s,
      items: s.items.map((it, i) => ({ id: `${s.id}-p${i + 1}`, ...it })),
      status: pending.includes(s.id) ? 'Pending' : 'Active',
      verified: !pending.includes(s.id),
      featured: !!s.featured,
      appliedAt: s.id === 's9' ? daysAgo(1) : s.id === 's10' ? daysAgo(3) : null,
    })),
    user: {
      id: 'u1', name: 'Nomsa Khumalo', phone: '071 555 0142',
      area: 'Orlando West, Soweto', address: '1432 Vilakazi St, Orlando West',
      favourites: ['s1', 's5'],
    },
    orders: [
      { id: 'OR1001', ref: 'KP1001', userId: 'u1', shopId: 's2', mode: 'Delivery', items: [{ productId: 's2-p1', name: 'Sunday seven colours', qty: 1, price: 75 }, { productId: 's2-p5', name: 'Ginger beer 500ml', qty: 2, price: 18 }], subtotal: 111, delivery: 20, total: 131, status: 1, createdAt: new Date().toISOString(), address: '1432 Vilakazi St, Orlando West' },
      { id: 'OR1000', ref: 'KP1000', userId: 'u1', shopId: 's1', mode: 'Collect', items: [{ productId: 's1-p1', name: 'Kota (made fresh)', qty: 2, price: 35 }, { productId: 's1-p6', name: 'Cooldrink 2L', qty: 1, price: 26.99 }], subtotal: 96.99, delivery: 0, total: 96.99, status: 3, createdAt: daysAgo(2), rating: 5 },
      { id: 'OR0999', ref: 'KP0999', userId: 'u1', shopId: 's6', mode: 'Visit', items: [{ productId: 's6-p1', name: 'Wash & blow-dry', qty: 1, price: 120 }], subtotal: 120, delivery: 0, total: 120, status: 3, createdAt: daysAgo(9) },
    ],
    payments: [
      { id: 'PY1001', orderId: 'OR1001', kind: 'payment', amount: 131, partnerRef: 'PSP-7F3K21', at: new Date().toISOString(), label: "Nandi's Kitchen" },
      { id: 'PY1000', orderId: 'OR1000', kind: 'payment', amount: 96.99, partnerRef: 'PSP-7F2Q90', at: daysAgo(2), label: "Mama Thandi's Spaza" },
      { id: 'PY0999', orderId: 'OR0999', kind: 'payment', amount: 120, partnerRef: 'PSP-7E9L04', at: daysAgo(9), label: 'Lerato Hair Studio' },
    ],
    protect: {
      active: true, share: true,
      contacts: [{ name: 'Thabo Khumalo (brother)', phone: '082 555 0123' }, { name: 'Orlando West CPF patrol', phone: '011 555 0170' }],
    },
    alerts: [
      { id: 'AL0003', userId: 'u7', who: 'Lerato Sithole', area: 'Orlando East, Soweto', createdAt: daysAgo(4), stage: 'closed', ackBy: 'Community responder (CPF)', ackMins: 6 },
      { id: 'AL0002', userId: 'u8', who: 'Sipho Dlamini', area: 'Meadowlands, Soweto', createdAt: daysAgo(1), stage: 'closed', ackBy: 'Platform responder', ackMins: 3 },
      { id: 'AL0001', userId: 'u9', who: 'Zanele Mokoena', area: 'Dube, Soweto', createdAt: new Date(Date.now() - 20 * 60e3).toISOString(), stage: 'received', ackBy: null },
    ],
    settings: { kasipayFeePct: 1.0, protectPrice: 35, cancelWindowMins: 5 },
    chat: [{ me: false, text: 'Hi Nomsa! Kasi360 support here. Ask about an order, a refund or KasiPay.', at: new Date().toISOString() }],
    audit: [
      { at: daysAgo(2), what: 'Verified shop: Lerato Hair Studio' },
      { at: daysAgo(5), what: 'Featured shop: Shisanyama ka Bheki' },
    ],
    seq: 1100,
  };
}
