import { useCallback, useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Icon from '../../components/Icon';
import { Btn, Card, Divider, Field, Screen, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useApp } from '../../lib/store';
import { C, dateLabel, F, money, R, S } from '../../lib/theme';

export default function Account() {
  const { me, setMe, toast, setAdminKey } = useApp();
  const [form, setForm] = useState({ name: '', phone: '', address: '' });
  const [err, setErr] = useState(null);
  const [saved, setSaved] = useState([]);
  const [payments, setPayments] = useState([]);
  const [chat, setChat] = useState([]);
  const [msg, setMsg] = useState('');
  const [key, setKey] = useState('');
  const [keyErr, setKeyErr] = useState(null);

  useEffect(() => { if (me) setForm({ name: me.name, phone: me.phone, address: me.address }); }, [me]);

  const load = useCallback(async () => {
    try {
      const [p, c, shops] = await Promise.all([api.payments(), api.chat(), api.shops()]);
      setPayments(p); setChat(c); setSaved(shops.filter((x) => x.favourite));
    } catch { /* offline banner shows on Home */ }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    setErr(null);
    try { setMe(await api.updateMe(form)); toast('Details saved'); } catch (e) { setErr(e.message); }
  };
  const send = async () => {
    if (!msg.trim()) return;
    try { setChat(await api.sendChat(msg)); setMsg(''); } catch (e) { toast(e.message); }
  };
  const openAdmin = async () => {
    setKeyErr(null);
    try { await api.admin.summary(key.trim()); setAdminKey(key.trim()); setKey(''); router.push('/admin'); } catch (e) { setKeyErr(e.status === 401 ? 'That admin key is not right.' : e.message); }
  };

  return (
    <Screen onRefresh={load}>
      <Card>
        <T v="h2" accessibilityRole="header">My details</T>
        <Field label="Name" value={form.name} onChangeText={(name) => setForm({ ...form, name })} maxLength={40} autoComplete="name" error={err} />
        <Field label="Phone" value={form.phone} onChangeText={(phone) => setForm({ ...form, phone })} keyboardType="phone-pad" maxLength={16} autoComplete="tel" />
        <Field label="Delivery address" value={form.address} onChangeText={(address) => setForm({ ...form, address })} maxLength={80} autoComplete="street-address" />
        <Btn title="Save details" onPress={save} />
      </Card>

      <Card>
        <T v="h2" accessibilityRole="header">Saved shops</T>
        {saved.length === 0 && <T v="small">Tap the heart on a shop to save it.</T>}
        {saved.map((x) => (
          <Pressable key={x.id} onPress={() => router.push(`/shop/${x.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 48 }} accessibilityRole="link">
            <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: x.col, alignItems: 'center', justifyContent: 'center' }}><Icon name={x.k} color="#fff" size={20} stroke={1.8} /></View>
            <View style={{ flex: 1 }}><T v="bodyBold">{x.name}</T><T v="small">{x.km} km</T></View>
            <Icon name="chevron" color={C.mute} size={18} />
          </Pressable>
        ))}
      </Card>

      <Card>
        <T v="h2" accessibilityRole="header">KasiPay payments</T>
        {payments.slice(0, 8).map((p, i) => (
          <View key={p.id}>
            {i > 0 && <Divider />}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingTop: i ? S.md : 0 }}>
              <View style={{ flex: 1 }}><T>{p.label}</T><T v="small">{dateLabel(p.at)} · {p.partnerRef}</T></View>
              <T v="num" style={{ color: p.kind === 'refund' ? C.green : C.ink }}>{p.kind === 'refund' ? '+' : '−'}{money(p.amount)}</T>
            </View>
          </View>
        ))}
        <T v="small">Card payments are handled by an approved payment partner. Kasi360 keeps only the reference.</T>
      </Card>

      <Card>
        <T v="h2" accessibilityRole="header">Help</T>
        <View style={{ gap: S.sm }}>
          {chat.slice(-6).map((m, i) => (
            <View key={i} style={{ alignSelf: m.me ? 'flex-end' : 'flex-start', maxWidth: '85%', backgroundColor: m.me ? C.indigo : C.bg, borderWidth: m.me ? 0 : 1, borderColor: C.line, borderRadius: R.md, padding: S.md }}>
              <T style={{ color: m.me ? '#fff' : C.ink, fontSize: 14 }}>{m.text}</T>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: S.sm }}>
          <TextInput value={msg} onChangeText={setMsg} placeholder="Type a message" placeholderTextColor={C.mute} accessibilityLabel="Message support" onSubmitEditing={send} returnKeyType="send"
            style={{ flex: 1, minHeight: 48, borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingHorizontal: S.md, fontFamily: F.body, fontSize: 16, backgroundColor: C.bg, color: C.ink }} />
          <Btn title="Send" onPress={send} />
        </View>
      </Card>

      <Card>
        <T v="h3">Kasi360 team</T>
        <T v="small">Admin tools need an admin key. In the demo the key is kasi-admin-demo.</T>
        <Field label="Admin key" value={key} onChangeText={setKey} secureTextEntry autoCapitalize="none" error={keyErr} onSubmitEditing={openAdmin} />
        <Btn v="ghost" icon="admin" title="Open admin tools" onPress={openAdmin} disabled={!key.trim()} />
      </Card>
    </Screen>
  );
}
