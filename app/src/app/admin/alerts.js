import { View } from 'react-native';
import { Btn, Card, Loading, Pill, Screen, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useAdmin } from '../../lib/useAdmin';
import { C, dateLabel, F, S } from '../../lib/theme';

const STEPS = ['Sent', 'Received', 'Acknowledged'];
const stepOf = (a) => (a.stage === 'acknowledged' || (a.stage === 'closed' && a.ackBy) ? 3 : 2);
const label = { received: 'Received', acknowledged: 'Acknowledged', closed: 'Closed', cancelled: 'Cancelled' };

export default function AdminAlerts() {
  const { data, load, run } = useAdmin(api.admin.alerts);
  if (!data) return <Screen><Loading /></Screen>;
  return (
    <Screen onRefresh={load}>
      <T v="small" style={{ color: C.ink }}>Kasi360 does not dispatch emergency services. Responders should call SAPS 10111 or ambulance 10177 when needed.</T>
      {data.map((a) => (
        <Card key={a.id} tint={a.stage === 'received' ? C.redTint : undefined}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: S.md }}>
            <View style={{ flex: 1 }}><T v="h3">{a.who}</T><T v="small">{a.area} · {dateLabel(a.createdAt)}</T></View>
            <Pill text={label[a.stage]} tone={a.stage === 'received' ? 'bad' : 'ok'} />
          </View>
          {a.stage !== 'cancelled' && (
            <View style={{ flexDirection: 'row', gap: 4 }}>
              {STEPS.map((s, i) => (
                <View key={s} style={{ flex: 1, gap: 4 }}>
                  <View style={{ height: 6, borderRadius: 3, backgroundColor: i < stepOf(a) ? C.green : C.line }} />
                  <T style={{ fontSize: 12, fontFamily: F.semi, color: i < stepOf(a) ? C.ink : C.mute }}>{s}</T>
                </View>
              ))}
            </View>
          )}
          {a.location?.lat && <T v="small">Location: {a.location.lat}, {a.location.lng}</T>}
          {a.stage === 'received'
            ? <Btn v="red" title="Acknowledge as responder" onPress={() => run((k) => api.admin.ack(k, a.id), `Acknowledged. ${a.who} can see someone is responding.`)} />
            : <T v="small">{a.stage === 'cancelled' ? 'Cancelled by the person: sent by mistake' : a.ackBy ? `Acknowledged by ${a.ackBy}${a.ackMins ? ` in ${a.ackMins} min` : ''}` : 'Closed by the person before acknowledgement'}</T>}
        </Card>
      ))}
    </Screen>
  );
}
