import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Icon from '../../components/Icon';
import { Btn, Card, Empty, Pill, Screen, Section, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useApp } from '../../lib/store';
import { C, dateLabel, F, money, S } from '../../lib/theme';

function Steps({ steps, at }) {
  return (
    <View style={{ flexDirection: 'row', gap: 4 }} accessibilityLabel={`Step ${at + 1} of ${steps.length}: ${steps[at]}`}>
      {steps.map((label, i) => (
        <View key={label} style={{ flex: 1, gap: 6 }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: i <= at ? C.indigo : C.line }} />
          <T style={{ fontSize: 11, fontFamily: i === at ? F.bold : F.body, color: i <= at ? C.ink : C.mute }} numberOfLines={2}>{label}</T>
        </View>
      ))}
    </View>
  );
}

function Stars({ value, onRate }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }} accessibilityRole="radiogroup" accessibilityLabel="Rate this order">
      {[1, 2, 3, 4, 5].map((n) => (
        <Pressable key={n} onPress={() => onRate(n)} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}
          accessibilityRole="radio" accessibilityState={{ checked: value === n }} aria-checked={value === n} accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}>
          <Icon name={value >= n ? 'starFill' : 'star'} color={C.star} size={24} stroke={1.6} />
        </Pressable>
      ))}
    </View>
  );
}

function OrderCard({ o }) {
  const { setOrders, toast, cart } = useApp();
  const replace = (next) => setOrders((list) => list.map((x) => (x.id === next.id ? next : x)));
  const act = async (fn, msg) => {
    try { const r = await fn(); if (r?.id) replace(r); if (msg) toast(typeof msg === 'function' ? msg(r) : msg); } catch (e) { toast(e.message); }
  };
  const again = async () => {
    try {
      const shop = await api.shop(o.shop.id);
      for (const line of o.items) {
        const it = shop.items.find((x) => x.id === line.productId);
        if (it) for (let i = 0; i < line.qty; i++) cart.add(shop, it);
      }
      router.navigate('/cart');
    } catch (e) { toast(e.message); }
  };
  const refunded = o.status === 4;
  const done = o.status === 3;
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
        <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: o.shop.col, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={o.shop.k} color="#fff" size={22} stroke={1.8} />
        </View>
        <View style={{ flex: 1 }}>
          <T v="h3">{o.shop.name}</T>
          <T v="small">{dateLabel(o.createdAt)} · {o.ref}</T>
        </View>
        <Pill text={o.statusLabel} tone={refunded ? 'bad' : done ? 'ok' : 'warn'} />
      </View>
      <T v="small" style={{ color: C.ink }}>{o.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</T>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T v="small">{o.mode === 'Visit' ? 'Booking' : o.mode}{o.delivery ? ` · ${money(o.delivery)} fee` : ''}</T>
        <T v="num">{money(o.total)}</T>
      </View>
      {!refunded && !done && <Steps steps={o.steps} at={o.status} />}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>
        {o.canCancel && <Btn small v="ghost" title="Cancel & refund" confirm="Tap again to cancel" onPress={() => act(() => api.cancelOrder(o.id), (r) => `Order cancelled. Refund of ${money(r.total)} started.`)} />}
        {o.status === 2 && <Btn small title={o.mode === 'Visit' ? 'Done' : o.mode === 'Collect' ? "I've collected it" : "I've got it"} onPress={() => act(() => api.received(o.id), 'Thanks! Rate your order below.')} />}
        {done && <Btn small v="ghost" title="Report a problem" onPress={async () => { try { await api.report(o.id); router.navigate('/account'); toast('Help chat opened'); } catch (e) { toast(e.message); } }} />}
        {(done || refunded) && <Btn small v="ghost" title="Order again" onPress={again} />}
      </View>
      {done && (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T v="small">{o.rating ? 'Your rating' : 'How was it?'}</T>
          <Stars value={o.rating || 0} onRate={(n) => act(() => api.rate(o.id, n), 'Thanks for rating')} />
        </View>
      )}
    </Card>
  );
}

export default function Orders() {
  const { orders, refresh } = useApp();
  const active = orders.filter((o) => o.status < 3);
  const past = orders.filter((o) => o.status >= 3);
  return (
    <Screen onRefresh={refresh}>
      <Section title="In progress" />
      {active.length ? active.map((o) => <OrderCard key={o.id} o={o} />)
        : <Empty text="No orders in progress." action={<Btn v="ghost" title="Find something good" onPress={() => router.navigate('/')} />} />}
      <Section title="Past orders" />
      {past.length ? past.map((o) => <OrderCard key={o.id} o={o} />) : <Empty text="Your finished orders will show here." />}
    </Screen>
  );
}
