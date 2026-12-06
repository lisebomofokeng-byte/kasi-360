import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import Icon from '../../components/Icon';
import ShopFront from '../../components/ShopFront';
import { Btn, Card, Empty, Loading, Pill, Screen, Stepper, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useApp } from '../../lib/store';
import { C, F, money, S } from '../../lib/theme';

export default function ShopScreen() {
  const { id } = useLocalSearchParams();
  const { cart, toast } = useApp();
  const [shop, setShop] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => { api.shop(id).then(setShop).catch((e) => setErr(e.message)); }, [id]);

  const fav = async () => {
    try {
      const { favourites } = await api.toggleFavourite(shop.id);
      const on = favourites.includes(shop.id);
      setShop({ ...shop, favourite: on });
      toast(on ? 'Saved to your shops' : 'Removed from your shops');
    } catch (e) { toast(e.message); }
  };

  if (err) return <Screen><Empty text={err} action={<Btn title="Back to shops" onPress={() => router.back()} />} /></Screen>;
  if (!shop) return <Screen><Loading /></Screen>;

  const inCart = cart.lines.filter((l) => l.shopId === shop.id);
  const count = inCart.reduce((t, l) => t + l.qty, 0);
  const sub = inCart.reduce((t, l) => t + l.qty * l.price, 0);
  const how = shop.modes.includes('Visit') ? 'Book a slot and pay ahead.'
    : shop.delivery ? `Collect free, or delivery for ${money(shop.delivery)} in about ${shop.eta} min.` : 'Collect from the shop.';

  return (
    <>
      <Stack.Screen options={{ title: shop.name }} />
      <Screen>
        <View style={{ borderRadius: 20, overflow: 'hidden' }}>
          <ShopFront shop={shop} height={150} id="page" />
          <Pressable onPress={fav} accessibilityRole="button" accessibilityLabel={shop.favourite ? 'Remove from saved shops' : 'Save this shop'}
            style={{ position: 'absolute', top: 12, right: 12, width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={shop.favourite ? 'heartFill' : 'heart'} color={C.red} size={22} />
          </Pressable>
        </View>
        <View style={{ gap: 6 }}>
          <T v="h1" accessibilityRole="header">{shop.name}</T>
          <T v="small" style={{ fontSize: 14 }}><T v="small" style={{ color: C.star, fontFamily: F.bold, fontSize: 14 }}>★ {shop.rating}</T> ({shop.reviews} ratings) · {shop.area}, {shop.km} km</T>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pill text={shop.open ? `Open until ${shop.hours[1]}:00` : `Opens at ${String(shop.hours[0]).padStart(2, '0')}:00`} tone={shop.open ? 'ok' : 'neutral'} />
            {shop.verified && <Pill text="Verified by Kasi360" tone="ind" />}
          </View>
          <T style={{ marginTop: 4 }}>{shop.about}</T>
          <T v="small">{how}</T>
        </View>

        {shop.items.map((it) => (
          <Card key={it.id} style={{ gap: S.md }}>
            <View style={{ flexDirection: 'row', gap: S.md, alignItems: 'center' }}>
              <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: shop.col, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={it.k} color="#fff" size={26} stroke={1.8} />
              </View>
              <View style={{ flex: 1 }}>
                <T v="bodyBold">{it.n}</T>
                <T v="small">{it.d}</T>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <T v="num" style={{ fontSize: 16 }}>{money(it.p)}</T>
              <Stepper qty={cart.qty(shop.id, it.id)} onAdd={() => cart.add(shop, it)} onRemove={() => cart.remove(shop.id, it.id)} label={it.n} />
            </View>
          </Card>
        ))}
        {count > 0 && <View style={{ height: 70 }} />}
      </Screen>
      {count > 0 && (
        <View style={{ position: 'absolute', left: S.lg, right: S.lg, bottom: S.xl }}>
          <Btn v="sun" title={`View cart · ${count} item${count > 1 ? 's' : ''} · ${money(sub)}`} icon="cart" onPress={() => router.push('/cart')} />
        </View>
      )}
    </>
  );
}
