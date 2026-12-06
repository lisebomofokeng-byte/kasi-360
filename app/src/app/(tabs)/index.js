import { useCallback, useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import Icon from '../../components/Icon';
import ShopFront from '../../components/ShopFront';
import { Card, Empty, Loading, Offline, Pill, Screen, Section, Stepper, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useApp } from '../../lib/store';
import { C, F, money, R, S } from '../../lib/theme';

const LOGO = '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#ffc93c"/><path d="M20 6a14 14 0 1 1-13.3 9.6" fill="none" stroke="#23308f" stroke-width="4" stroke-linecap="round"/><path d="M3 11l4 5 5-3.5" fill="none" stroke="#23308f" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="20" r="4.5" fill="#23308f"/></svg>';

const CATS = [['all', 'All', 'grid'], ['Groceries', 'Groceries', 'basket'], ['Food', 'Food', 'bowl'], ['Bakery', 'Bakery', 'bread'], ['Fruit & veg', 'Fruit & veg', 'leaf'], ['Beauty', 'Beauty', 'scissors'], ['Clothing', 'Clothing', 'shirt'], ['Services', 'Services', 'car']];

function TopBar({ area, onArea }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.top, { paddingTop: insets.top + 10 }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }} accessibilityRole="header" accessibilityLabel="Kasi360">
        <SvgXml xml={LOGO} width={30} height={30} />
        <T style={{ fontFamily: F.display, color: '#fff', fontSize: 18 }}>Kasi360</T>
      </View>
      <Pressable onPress={onArea} style={s.area} accessibilityRole="button" accessibilityLabel={`Area: ${area}. Change area`}>
        <Icon name="pin" size={16} color={C.sun} />
        <T style={{ fontFamily: F.semi, color: '#fff', fontSize: 14 }} numberOfLines={1}>{area.split(',')[0]}</T>
      </Pressable>
    </View>
  );
}

export function ShopCard({ shop }) {
  return (
    <Pressable onPress={() => router.push(`/shop/${shop.id}`)} style={({ pressed }) => [s.shop, pressed && { opacity: 0.9 }]}
      accessibilityRole="button" accessibilityLabel={`${shop.name}, ${shop.open ? 'open' : 'closed'}, rated ${shop.rating}, ${shop.km} kilometres`}>
      <ShopFront shop={shop} height={112} />
      <View style={{ padding: S.md, gap: 4 }}>
        {shop.verified && <Pill text="Verified by Kasi360" tone="ind" />}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <T v="h3" style={{ flex: 1 }} numberOfLines={1}>{shop.name}</T>
          <Pill text={shop.open ? 'Open' : 'Closed'} tone={shop.open ? 'ok' : 'neutral'} />
        </View>
        <T v="small">
          <T v="small" style={{ color: C.star, fontFamily: F.bold }}>★ {shop.rating}</T> ({shop.reviews}) · {shop.km} km · {shop.modes.includes('Visit') ? 'Book a slot' : shop.delivery ? `Delivery ${money(shop.delivery)}` : 'Collect only'}
        </T>
      </View>
    </Pressable>
  );
}

export default function Home() {
  const { me, setMe, meta, orders, offline, loadAll, cart, toast } = useApp();
  const [cat, setCat] = useState('all');
  const [shops, setShops] = useState(null);
  const [q, setQ] = useState('');
  const [hits, setHits] = useState(null);
  const [areaOpen, setAreaOpen] = useState(false);

  const load = useCallback(async () => {
    try { setShops(await api.shops(cat)); } catch { setShops([]); }
  }, [cat]);
  useEffect(() => { load(); }, [load, me?.area]);

  useEffect(() => {
    if (q.trim().length < 2) { setHits(null); return; }
    const t = setTimeout(() => api.search(q).then(setHits).catch(() => setHits([])), 250);
    return () => clearTimeout(t);
  }, [q]);

  const chooseArea = async (area) => {
    setAreaOpen(false);
    try { setMe(await api.updateMe({ area })); toast(`Showing shops near ${area.split(',')[0]}`); } catch (e) { toast(e.message); }
  };

  const active = orders.filter((o) => o.status < 3);
  const featured = (shops || []).filter((x) => x.featured);
  const first = me?.name?.split(' ')[0] || '';

  return (
    <>
      <TopBar area={me?.area || 'Orlando West, Soweto'} onArea={() => setAreaOpen(true)} />
      {offline && <Offline onRetry={loadAll} />}
      <Screen onRefresh={async () => { await loadAll(); await load(); }}>
        <View>
          <T v="h1" accessibilityRole="header">Shop local{first ? `, ${first}` : ''}</T>
          <T v="small" style={{ marginTop: 4, fontSize: 14 }}>{shops ? `${shops.length} kasi businesses near ${(me?.area || '').split(',')[0]}. ` : ''}Pay safely with KasiPay.</T>
        </View>

        <View style={s.search}>
          <Icon name="search" size={20} color={C.mute} />
          <TextInput value={q} onChangeText={setQ} placeholder="Search kota, braids, bread…" placeholderTextColor={C.mute}
            style={s.searchInput} accessibilityLabel="Search shops and products" returnKeyType="search" />
          {q ? <Pressable onPress={() => setQ('')} accessibilityLabel="Clear search" style={{ padding: 6 }}><Icon name="close" size={18} color={C.mute} /></Pressable> : null}
        </View>

        {hits ? (
          <View style={{ gap: S.md }}>
            <Section title={hits.length ? `${hits.length} result${hits.length > 1 ? 's' : ''}` : 'No results'} />
            {hits.length === 0 && <Empty text={`Nothing found for “${q}”. Try “bread” or “braai”.`} />}
            {hits.map(({ shop, item }) => (
              <Card key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                <View style={[s.glyph, { backgroundColor: shop.col }]}><Icon name={item.k} color="#fff" size={26} stroke={1.8} /></View>
                <View style={{ flex: 1 }}>
                  <T v="bodyBold">{item.n}</T>
                  <Pressable onPress={() => router.push(`/shop/${shop.id}`)} accessibilityRole="link"><T v="small" style={{ color: C.indigo }}>{shop.name} · {shop.km} km</T></Pressable>
                  <T v="num" style={{ marginTop: 4 }}>{money(item.p)}</T>
                </View>
                <Stepper qty={cart.qty(shop.id, item.id)} onAdd={() => cart.add(shop, item)} onRemove={() => cart.remove(shop.id, item.id)} label={item.n} />
              </Card>
            ))}
          </View>
        ) : (
          <>
            {active.map((o) => (
              <Pressable key={o.id} onPress={() => router.push('/orders')} accessibilityRole="button" accessibilityLabel={`${o.shop.name}, ${o.statusLabel}, step ${o.status + 1} of 4. Open orders`}>
                <Card tint={C.sunTint} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                  <View style={[s.glyph, { backgroundColor: o.shop.col }]}><Icon name={o.shop.k} color="#fff" size={26} stroke={1.8} /></View>
                  <View style={{ flex: 1 }}>
                    <T v="bodyBold">{o.shop.name}</T>
                    <T v="small">{o.statusLabel} · tap to track</T>
                  </View>
                  <Pill text={`Step ${o.status + 1} of 4`} tone="warn" />
                </Card>
              </Pressable>
            ))}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }} accessibilityRole="tablist">
              {CATS.map(([k, label, g]) => {
                const on = cat === k;
                return (
                  <Pressable key={k} onPress={() => setCat(k)} style={{ alignItems: 'center', width: 76, gap: 6 }} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label}>
                    <View style={[s.cat, on && { borderColor: C.indigo, backgroundColor: C.indigoTint }]}><Icon name={g} color={C.indigo} size={30} stroke={1.8} /></View>
                    <T style={{ fontFamily: F.semi, fontSize: 13 }} numberOfLines={1}>{label}</T>
                  </Pressable>
                );
              })}
            </ScrollView>

            {cat === 'all' && featured.length > 0 && (
              <>
                <Section title="Featured this week" />
                <FlatList horizontal data={featured} keyExtractor={(x) => x.id} showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: S.md }} snapToInterval={312} decelerationRate="fast"
                  renderItem={({ item }) => (
                    <Pressable onPress={() => router.push(`/shop/${item.id}`)} style={s.hero} accessibilityRole="button" accessibilityLabel={`${item.name}. ${item.about}`}>
                      <View style={StyleSheet.absoluteFill}><ShopFront shop={item} height={176} id="hero" /></View>
                      <View style={s.heroText}>
                        <T style={{ fontFamily: F.display, color: '#fff', fontSize: 18, lineHeight: 22 }} numberOfLines={2}>{item.name}</T>
                        <T style={{ color: '#fff', fontSize: 13, marginTop: 4, fontFamily: F.medium }} numberOfLines={2}>{item.about}</T>
                      </View>
                    </Pressable>
                  )} />
              </>
            )}

            <Section title={cat === 'all' ? 'Near you' : cat} right={<T v="small">Closest first</T>} />
            {!shops ? <Loading /> : shops.length === 0 ? <Empty text="No shops in this category yet." /> : (
              <View style={{ gap: S.md }}>{shops.map((x) => <ShopCard key={x.id} shop={x} />)}</View>
            )}
            <T v="small" style={{ textAlign: 'center' }}>Shops, prices and ratings are sample data in this demo.</T>
          </>
        )}
      </Screen>

      <Modal visible={areaOpen} transparent animationType="slide" onRequestClose={() => setAreaOpen(false)}>
        <Pressable style={s.scrim} onPress={() => setAreaOpen(false)} accessibilityLabel="Close" />
        <View style={s.sheet}>
          <T v="h2" accessibilityRole="header">Choose your area</T>
          {(meta?.areas || []).map((a) => (
            <Pressable key={a} onPress={() => chooseArea(a)} style={s.sheetRow} accessibilityRole="radio" accessibilityState={{ checked: a === me?.area }} aria-checked={a === me?.area}>
              <Icon name="pin" size={18} color={a === me?.area ? C.indigo : C.mute} />
              <T v={a === me?.area ? 'bodyBold' : 'body'} style={{ flex: 1 }}>{a}</T>
              {a === me?.area && <Icon name="check" size={18} color={C.indigo} />}
            </Pressable>
          ))}
        </View>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  top: { backgroundColor: C.indigo, paddingHorizontal: S.lg, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.md },
  area: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 12, minHeight: 40, borderRadius: 12, maxWidth: 190 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: C.line, backgroundColor: C.surface, borderRadius: R.md, paddingHorizontal: 12, minHeight: 50 },
  searchInput: { flex: 1, fontFamily: F.body, fontSize: 16, color: C.ink, paddingVertical: 10 },
  cat: { width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, borderWidth: 2, borderColor: 'transparent' },
  glyph: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  shop: { borderRadius: 18, overflow: 'hidden', borderWidth: 1, borderColor: C.line, backgroundColor: C.surface },
  hero: { width: 300, height: 176, borderRadius: 20, overflow: 'hidden', justifyContent: 'flex-end' },
  heroText: { padding: S.lg, paddingRight: 0, maxWidth: '62%' },
  scrim: { flex: 1, backgroundColor: 'rgba(20,22,43,0.4)' },
  sheet: { backgroundColor: C.bg, padding: S.lg, paddingBottom: S.xxl, borderTopLeftRadius: 20, borderTopRightRadius: 20, gap: 4 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderBottomWidth: 1, borderBottomColor: C.line },
});
