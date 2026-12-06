import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import Icon from '../../components/Icon';
import { Btn, Card, Loading, Screen, Section, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useAdmin } from '../../lib/useAdmin';
import { useApp } from '../../lib/store';
import { C, dateLabel, F, money, S } from '../../lib/theme';

function Kpi({ label, value, alert }) {
  return (
    <View style={{ flexBasis: '47%', flexGrow: 1, backgroundColor: alert ? C.redTint : C.surface, borderRadius: 16, padding: S.md, gap: 4, borderWidth: 1, borderColor: alert ? 'transparent' : C.line }}>
      <T v="small">{label}</T>
      <T style={{ fontFamily: F.display, fontSize: 22, color: alert ? C.redInk : C.ink }}>{value}</T>
    </View>
  );
}

function NavRow({ icon, title, sub, to }) {
  return (
    <Pressable onPress={() => router.push(to)} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, minHeight: 56 }} accessibilityRole="link" accessibilityLabel={`${title}. ${sub}`}>
      <View style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: C.indigoTint, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={C.indigo} size={20} /></View>
      <View style={{ flex: 1 }}><T v="bodyBold">{title}</T><T v="small">{sub}</T></View>
      <Icon name="chevron" color={C.mute} size={18} />
    </Pressable>
  );
}

export default function AdminHome() {
  const { data: d, load } = useAdmin(api.admin.summary);
  const { setAdminKey } = useApp();
  if (!d) return <Screen><Loading /></Screen>;
  return (
    <Screen onRefresh={load}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.md }}>
        <Kpi label="Open safety alerts" value={d.openAlerts.length} alert={d.openAlerts.length > 0} />
        <Kpi label="Orders in progress" value={d.ordersInProgress} />
        <Kpi label="KasiPay today" value={money(d.gmvToday)} />
        <Kpi label="Fees today" value={money(d.feesToday)} />
        <Kpi label="Active shops" value={d.activeShops} />
        <Kpi label="KasiProtect subscribers" value={d.protectSubscribers} />
      </View>

      <Section title="Needs attention" />
      <Card>
        {d.openAlerts.length === 0 && d.pendingShops.length === 0 && <T v="small">Nothing waiting. All alerts acknowledged and shops reviewed.</T>}
        {d.openAlerts.map((a) => (
          <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <View style={{ flex: 1 }}><T v="bodyBold">Alert: {a.who}</T><T v="small">{a.area} · {dateLabel(a.createdAt)}</T></View>
            <Btn small v="red" title="Respond" onPress={() => router.push('/admin/alerts')} />
          </View>
        ))}
        {d.pendingShops.map((x) => (
          <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <View style={{ flex: 1 }}><T v="bodyBold">New shop: {x.name}</T><T v="small">{x.cat} · {x.area}</T></View>
            <Btn small title="Review" onPress={() => router.push('/admin/shops')} />
          </View>
        ))}
      </Card>

      <Card style={{ gap: 0 }}>
        <NavRow icon="alert" title="Safety alerts" sub="Acknowledge and track KasiProtect alerts" to="/admin/alerts" />
        <NavRow icon="shops" title="Shops" sub="Approve, verify, feature or suspend" to="/admin/shops" />
        <NavRow icon="orders" title="Orders and refunds" sub="KasiPay transactions" to="/admin/orders" />
        <NavRow icon="settings" title="Settings" sub="Fees, prices and audit log" to="/admin/settings" />
      </Card>
      <Btn v="ghost" title="Sign out of admin" onPress={() => { setAdminKey(null); router.replace('/account'); }} />
    </Screen>
  );
}
