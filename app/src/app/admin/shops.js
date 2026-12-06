import { View } from 'react-native';
import { Btn, Card, Loading, Pill, Screen, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useAdmin } from '../../lib/useAdmin';
import { dateLabel, S } from '../../lib/theme';

const ORDER = { Pending: 0, Active: 1, Suspended: 2, Declined: 3 };

export default function AdminShops() {
  const { data, load, run } = useAdmin(api.admin.shops);
  if (!data) return <Screen><Loading /></Screen>;
  const act = (id, action, msg) => run((k) => api.admin.shopAction(k, id, action), msg);
  const shops = [...data].sort((a, b) => ORDER[a.status] - ORDER[b.status]);
  return (
    <Screen onRefresh={load}>
      {shops.map((s) => (
        <Card key={s.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: S.md }}>
            <View style={{ flex: 1 }}>
              <T v="h3">{s.name}</T>
              <T v="small">{s.cat} · {s.area}{s.appliedAt && s.status === 'Pending' ? ` · applied ${dateLabel(s.appliedAt)}` : ''}</T>
            </View>
            <Pill text={s.status} tone={s.status === 'Active' ? 'ok' : s.status === 'Pending' ? 'warn' : 'bad'} />
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {s.verified && <Pill text="Verified" tone="ind" />}
            {s.featured && <Pill text="Featured" tone="warn" />}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>
            {s.status === 'Pending' && <>
              <Btn small title="Approve" onPress={() => act(s.id, 'approve', `${s.name} approved and live`)} />
              <Btn small v="ghost" title="Decline" confirm="Confirm decline" onPress={() => act(s.id, 'decline', `${s.name} declined`)} />
            </>}
            {s.status === 'Active' && <>
              {!s.verified && <Btn small v="ghost" title="Verify" onPress={() => act(s.id, 'verify', `${s.name} verified`)} />}
              <Btn small v="ghost" title={s.featured ? 'Unfeature' : 'Feature'} onPress={() => act(s.id, 'feature', s.featured ? 'Removed from featured' : 'Featured on Home')} />
              <Btn small v="ghost" title="Suspend" confirm="Confirm suspend" onPress={() => act(s.id, 'suspend', `${s.name} suspended`)} />
            </>}
            {s.status === 'Suspended' && <Btn small title="Reinstate" onPress={() => act(s.id, 'reinstate', `${s.name} reinstated`)} />}
          </View>
        </Card>
      ))}
    </Screen>
  );
}
