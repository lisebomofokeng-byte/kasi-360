import { useEffect, useState } from 'react';
import { Modal, View } from 'react-native';
import { router } from 'expo-router';
import Icon from '../../components/Icon';
import { Btn, Card, Divider, Empty, Field, Screen, Seg, Stepper, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useApp } from '../../lib/store';
import { C, money, S } from '../../lib/theme';

export default function Cart() {
  const { cart, me, modes, setModes, refresh } = useApp();
  const [shops, setShops] = useState({});
  const [address, setAddress] = useState(me?.address || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);

  const shopIds = [...new Set(cart.lines.map((l) => l.shopId))];
  useEffect(() => {
    shopIds.filter((id) => !shops[id]).forEach((id) => api.shop(id).then((sh) => setShops((m) => ({ ...m, [id]: sh }))).catch(() => {}));
  }, [shopIds.join(',')]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (me?.address && !address) setAddress(me.address); }, [me]); // eslint-disable-line react-hooks/exhaustive-deps

  const modeOf = (id) => modes[id] || shops[id]?.modes[0] || 'Collect';
  const groups = shopIds.map((id) => {
    const lines = cart.lines.filter((l) => l.shopId === id);
    const sub = lines.reduce((t, l) => t + l.qty * l.price, 0);
    const del = modeOf(id) === 'Delivery' ? shops[id]?.delivery || 0 : 0;
    return { id, name: lines[0].shopName, lines, sub, del };
  });
  const itemsTotal = groups.reduce((t, g) => t + g.sub, 0);
  const delTotal = groups.reduce((t, g) => t + g.del, 0);
  const total = itemsTotal + delTotal;
  const needsAddress = groups.some((g) => modeOf(g.id) === 'Delivery');

  const pay = async () => {
    setError(null);
    if (needsAddress && !address.trim()) { setError('Add a delivery address.'); return; }
    setBusy(true);
    try {
      const res = await api.checkout({
        lines: cart.lines.map((l) => ({ shopId: l.shopId, productId: l.productId, qty: l.qty })),
        modes: Object.fromEntries(groups.map((g) => [g.id, modeOf(g.id)])),
        address,
      });
      cart.clear();
      setDone(res);
      refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const doneModal = (
    <Modal visible={!!done} transparent animationType="fade" onRequestClose={() => setDone(null)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(20,22,43,0.45)', justifyContent: 'center', padding: S.xl }}>
        <View style={{ backgroundColor: C.bg, borderRadius: 20, padding: S.xl, alignItems: 'center', gap: S.md }} accessibilityViewIsModal>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.greenTint, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" color={C.green} size={34} stroke={2.5} /></View>
          <T v="h2" accessibilityRole="header">Payment confirmed</T>
          <T style={{ textAlign: 'center' }}>{done && `${money(done.total)} paid. Reference ${done.orders.map((o) => o.ref).join(', ')}. The shop has your order.`}</T>
          <Btn full title="Track my order" onPress={() => { setDone(null); router.navigate('/orders'); }} />
        </View>
      </View>
    </Modal>
  );

  if (!cart.lines.length) {
    return <Screen><Empty text={'Your cart is empty.\nAdd items from a shop near you.'} action={<Btn title="Browse shops" onPress={() => router.navigate('/')} />} />{doneModal}</Screen>;
  }

  return (
    <Screen>
      <T v="small" style={{ fontSize: 14 }}>Check your items, then pay with KasiPay.</T>
      {groups.map((g) => {
        const sh = shops[g.id];
        const opts = (sh?.modes || ['Collect']).map((m) => ({
          value: m, label: m === 'Visit' ? 'Book a slot' : m,
          sub: m === 'Delivery' ? `${money(sh.delivery)} · ~${sh.eta} min` : m === 'Collect' ? 'Free' : 'Pay ahead',
        }));
        return (
          <Card key={g.id}>
            <T v="h3">{g.name}</T>
            {g.lines.map((l, i) => (
              <View key={l.productId}>
                {i > 0 && <Divider />}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingTop: i > 0 ? S.md : 0 }}>
                  <View style={{ flex: 1 }}>
                    <T>{l.name}</T>
                    <T v="small">{money(l.qty * l.price)}</T>
                  </View>
                  <Stepper qty={l.qty} label={l.name} onAdd={() => cart.add({ id: l.shopId, name: l.shopName }, { id: l.productId, n: l.name, p: l.price })} onRemove={() => cart.remove(l.shopId, l.productId)} />
                </View>
              </View>
            ))}
            {opts.length > 1 && <Seg options={opts} value={modeOf(g.id)} onChange={(m) => setModes({ ...modes, [g.id]: m })} />}
          </Card>
        );
      })}

      <Card>
        {needsAddress && <Field label="Delivery address" value={address} onChangeText={setAddress} placeholder="Street and number, area" autoComplete="street-address" error={error === 'Add a delivery address.' ? error : null} />}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>Items</T><T v="num">{money(itemsTotal)}</T></View>
        {delTotal > 0 && <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T>Delivery</T><T v="num">{money(delTotal)}</T></View>}
        <Divider />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T v="h3">Total</T><T v="num" style={{ fontSize: 18 }}>{money(total)}</T></View>
        {error && error !== 'Add a delivery address.' && <T style={{ color: C.redInk }} accessibilityRole="alert">{error}</T>}
        <Btn v="sun" icon="lock" title={`Pay ${money(total)} with KasiPay`} onPress={pay} busy={busy} />
        <T v="small">Payments go through an approved payment partner. Kasi360 never stores card details.</T>
      </Card>

    </Screen>
  );
}
