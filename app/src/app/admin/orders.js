import { View } from 'react-native';
import { Btn, Card, Loading, Pill, Screen, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useAdmin } from '../../lib/useAdmin';
import { dateLabel, money, S } from '../../lib/theme';

export default function AdminOrders() {
  const { data, load, run } = useAdmin(api.admin.orders);
  if (!data) return <Screen><Loading /></Screen>;
  return (
    <Screen onRefresh={load}>
      {data.map((o) => (
        <Card key={o.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: S.md }}>
            <View style={{ flex: 1 }}>
              <T v="h3">{o.ref} · {o.shop.name}</T>
              <T v="small">{dateLabel(o.createdAt)} · {o.mode}</T>
            </View>
            <Pill text={o.statusLabel} tone={o.status === 4 ? 'bad' : o.status === 3 ? 'ok' : 'warn'} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <T v="small">Fee {money(o.fee ?? o.total * 0.01)}</T>
            <T v="num">{money(o.total)}</T>
          </View>
          {o.status < 3 && <Btn small v="ghost" title="Refund" confirm="Confirm refund" style={{ alignSelf: 'flex-start' }}
            onPress={() => run((k) => api.admin.refund(k, o.id), `Refund of ${money(o.total)} started. Customer notified.`)} />}
        </Card>
      ))}
    </Screen>
  );
}
