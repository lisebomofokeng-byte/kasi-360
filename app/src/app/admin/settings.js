import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Btn, Card, Divider, Field, Loading, Screen, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useAdmin } from '../../lib/useAdmin';
import { useApp } from '../../lib/store';
import { dateLabel, S } from '../../lib/theme';

export default function AdminSettings() {
  const { data, load, adminKey } = useAdmin(api.admin.settings);
  const { data: log, load: loadLog } = useAdmin(api.admin.audit);
  const { toast } = useApp();
  const [f, setF] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => { if (data) setF({ kasipayFeePct: String(data.kasipayFeePct), protectPrice: String(data.protectPrice), cancelWindowMins: String(data.cancelWindowMins) }); }, [data]);
  if (!f) return <Screen><Loading /></Screen>;

  const save = async () => {
    setErr(null);
    try {
      await api.admin.saveSettings(adminKey, { kasipayFeePct: Number(f.kasipayFeePct.replace(',', '.')), protectPrice: Number(f.protectPrice), cancelWindowMins: Number(f.cancelWindowMins) });
      await load(); await loadLog();
      toast('Settings saved');
    } catch (e) { setErr(e.message); }
  };

  return (
    <Screen>
      <Card>
        <T v="h2" accessibilityRole="header">Fees and prices</T>
        <Field label="KasiPay fee (%), paid by the shop" value={f.kasipayFeePct} onChangeText={(v) => setF({ ...f, kasipayFeePct: v })} keyboardType="decimal-pad" />
        <Field label="KasiProtect price (R a month)" value={f.protectPrice} onChangeText={(v) => setF({ ...f, protectPrice: v })} keyboardType="number-pad" />
        <Field label="Free cancel window (minutes)" value={f.cancelWindowMins} onChangeText={(v) => setF({ ...f, cancelWindowMins: v })} keyboardType="number-pad" error={err} />
        <Btn title="Save settings" onPress={save} />
      </Card>
      <Card>
        <T v="h2" accessibilityRole="header">Audit log</T>
        {(log || []).map((x, i) => (
          <View key={i} style={{ gap: S.sm }}>
            {i > 0 && <Divider />}
            <T>{x.what}</T>
            <T v="small">{dateLabel(x.at)}</T>
          </View>
        ))}
      </Card>
    </Screen>
  );
}
