import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import Icon from '../../components/Icon';
import { Btn, Card, Divider, Field, Pill, Screen, T } from '../../components/ui';
import { api } from '../../lib/api';
import { useApp } from '../../lib/store';
import { C, dateLabel, F, S } from '../../lib/theme';

const HOLD_MS = 1500;
const UNDO_MS = 10_000;
const SIZE = 220;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const buzz = (style) => { if (Platform.OS !== 'web') Haptics.impactAsync(style).catch(() => {}); };
const names = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0] || 'Your contacts');

// Emergency numbers are always one tap away (design review finding #1).
export function CallButtons() {
  const call = (n) => Linking.openURL(`tel:${n}`).catch(() => {});
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S.sm }}>
      {[['Call SAPS 10111', '10111'], ['Ambulance 10177', '10177'], ['Call 112', '112']].map(([label, n]) => (
        <Btn key={n} v="red" small icon="call" title={label} onPress={() => call(n)} style={{ flexGrow: 1 }} a11y={`${label}. Opens your phone dialler`} />
      ))}
    </View>
  );
}

function HelpButton({ onSend, disabled }) {
  const p = useRef(new Animated.Value(0)).current;
  const anim = useRef(null);
  const [holding, setHolding] = useState(false);
  const start = () => {
    if (disabled) return;
    setHolding(true);
    buzz(Haptics.ImpactFeedbackStyle.Light);
    anim.current = Animated.timing(p, { toValue: 1, duration: HOLD_MS, easing: Easing.linear, useNativeDriver: false });
    anim.current.start(({ finished }) => {
      setHolding(false);
      p.setValue(0);
      if (finished) { buzz(Haptics.ImpactFeedbackStyle.Heavy); onSend(); }
    });
  };
  const stop = () => { anim.current?.stop(); };
  return (
    <View style={{ alignItems: 'center', paddingVertical: S.md }}>
      <View style={{ width: SIZE + 28, height: SIZE + 28, alignItems: 'center', justifyContent: 'center' }}>
        <View style={[s.halo, disabled && { opacity: 0.4 }]} />
        <Pressable
          onPressIn={start}
          onPressOut={stop}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel="Help. Press and hold for 1.5 seconds to send an emergency alert"
          accessibilityHint="Alerts your emergency contacts. You can cancel for 10 seconds."
          accessibilityActions={[{ name: 'activate' }]}
          onAccessibilityAction={(e) => e.nativeEvent.actionName === 'activate' && !disabled && onSend()}
          style={[s.help, disabled && { opacity: 0.45 }, holding && { transform: [{ scale: 0.97 }] }]}
        >
          <T style={{ fontFamily: F.display, color: '#fff', fontSize: 34 }}>HELP</T>
          <T style={{ fontFamily: F.medium, color: '#fff', fontSize: 15 }}>{holding ? 'Keep holding…' : 'Press and hold'}</T>
        </Pressable>
        <Svg width={SIZE + 28} height={SIZE + 28} style={StyleSheet.absoluteFill} pointerEvents="none">
          <AnimatedCircle cx={(SIZE + 28) / 2} cy={(SIZE + 28) / 2} r={104 + 10} stroke={C.sun} strokeWidth={7} fill="none"
            strokeLinecap="round" strokeDasharray={`${2 * Math.PI * 114}`} strokeDashoffset={p.interpolate({ inputRange: [0, 1], outputRange: [2 * Math.PI * 114, 0] })}
            transform={`rotate(-90 ${(SIZE + 28) / 2} ${(SIZE + 28) / 2})`} />
        </Svg>
      </View>
    </View>
  );
}

function Timeline({ alert, sentAt }) {
  const rows = [
    ['Alert sent from your phone', true, dateLabel(sentAt).split(', ').pop()],
    ['Received by Kasi360', ['received', 'acknowledged'].includes(alert.stage), 'Your contacts have been sent an SMS'],
    [alert.ackBy ? `Acknowledged by ${alert.ackBy}` : 'Acknowledged', alert.stage === 'acknowledged', alert.stage === 'acknowledged' ? 'Someone is responding' : 'Waiting…'],
  ];
  return (
    <View style={{ gap: S.md }}>
      {rows.map(([label, on, sub]) => (
        <View key={label} style={{ flexDirection: 'row', gap: S.md, alignItems: 'flex-start' }} accessibilityLabel={`${label}. ${on ? 'Done' : 'Waiting'}`}>
          <View style={[s.dot, on && { backgroundColor: C.green, borderColor: C.green }]}>{on && <Icon name="check" color="#fff" size={14} stroke={3} />}</View>
          <View style={{ flex: 1 }}>
            <T v="bodyBold" style={!on && { color: C.mute }}>{label}</T>
            <T v="small">{on ? sub : 'Waiting…'}</T>
          </View>
        </View>
      ))}
    </View>
  );
}

export default function Safety() {
  const { protect, setProtect, refresh, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [cname, setCname] = useState('');
  const [cphone, setCphone] = useState('');
  const [cerr, setCerr] = useState(null);
  const current = protect?.current;

  useEffect(() => {
    if (!current) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [current]);

  if (!protect) return <Screen><T v="small">Loading KasiProtect…</T></Screen>;

  const reload = async () => setProtect(await api.protect());
  const run = async (fn, msg) => {
    setBusy(true);
    try { const r = await fn(); await reload(); if (msg) toast(typeof msg === 'function' ? msg(r) : msg); } catch (e) { toast(e.message); } finally { setBusy(false); }
  };

  const send = async () => {
    let coords = {};
    if (protect.share) {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Promise.race([
            Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
            new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000)),
          ]);
          coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        }
      } catch { /* send with area only */ }
    }
    const n = protect.contacts.length;
    await run(() => api.sendAlert(coords), `Alert sent to ${n} contact${n === 1 ? '' : 's'}`);
  };

  if (!protect.active) {
    return (
      <Screen>
        <T v="small" style={{ fontSize: 14 }}>A panic button that alerts the people you trust, with your location.</T>
        <Card>
          <T v="h2">R{protect.price} a month</T>
          {['Alert your emergency contacts in one press', 'Share your location only when you send an alert', 'Community responders in your area see your alert', 'Every alert logged with times'].map((x) => (
            <View key={x} style={{ flexDirection: 'row', gap: S.sm }}><Icon name="check" color={C.green} size={18} stroke={2.5} /><T style={{ flex: 1 }}>{x}</T></View>
          ))}
          <Btn v="sun" title="Start KasiProtect" busy={busy} onPress={() => run(api.subscribe, 'KasiProtect is on. Add your emergency contacts.')} />
          <T v="small">KasiProtect does not send police or ambulances. In danger, call emergency services directly.</T>
          <CallButtons />
        </Card>
      </Screen>
    );
  }

  const undoLeft = current ? Math.max(0, Math.ceil((UNDO_MS - (now - Date.parse(current.createdAt))) / 1000)) : 0;
  const canUndo = current && current.stage === 'received' && undoLeft > 0;

  return (
    <Screen onRefresh={refresh}>
      <T v="small" style={{ fontSize: 14 }}>Active · R{protect.price}/month · {protect.contacts.length} emergency contact{protect.contacts.length === 1 ? '' : 's'}</T>

      <Card tint={current ? C.redTint : undefined}>
        {current ? (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <T v="h2" accessibilityRole="header">Alert in progress</T>
              <Pill text={current.stage === 'acknowledged' ? 'Acknowledged' : 'Received'} tone={current.stage === 'acknowledged' ? 'ok' : 'bad'} />
            </View>
            <Timeline alert={current} sentAt={current.createdAt} />
            <View style={{ backgroundColor: C.bg, borderRadius: 12, padding: S.md }}>
              <T v="small" style={{ color: C.ink }}>
                {names((current.messages || []).filter((m) => /alert from/.test(m.text)).map((m) => m.to.replace(/\s*\(.*\)$/, '')))} {current.location ? `got your location (${current.location.lat ? 'GPS' : current.area}). ` : 'were alerted. '}
                Kasi360 has <T v="smallBold">not</T> sent police or an ambulance.
              </T>
            </View>
            {canUndo && <Btn v="ghost" title={`Sent by mistake? Cancel alert (${undoLeft}s)`} busy={busy}
              onPress={() => run(() => api.cancelAlert(current.id), (r) => `Alert cancelled. ${names(r.told)} ${r.told.length > 1 ? 'were' : 'was'} told it was a mistake.`)} />}
            <Btn v="ghost" title="I'm safe, close this alert" busy={busy}
              onPress={() => run(() => api.closeAlert(current.id), (r) => `Alert closed. ${names(r.told)} ${r.told.length > 1 ? 'were' : 'was'} told you're safe.`)} />
          </>
        ) : (
          <>
            <HelpButton onSend={send} disabled={!protect.contacts.length || busy} />
            <T v="small" style={{ textAlign: 'center', fontSize: 14 }}>
              {protect.contacts.length
                ? `Hold for 1.5 seconds. ${protect.contacts.length} contact${protect.contacts.length === 1 ? '' : 's'} get an alert${protect.share ? ' with your location' : ''}.`
                : 'Add an emergency contact below first.'}
            </T>
          </>
        )}
        <View style={{ backgroundColor: current ? C.bg : C.redTint, borderRadius: 12, padding: S.md, gap: S.md }}>
          <T v="small" style={{ color: C.ink }}>In danger right now? Call emergency services directly. KasiProtect alerts your contacts and community responders; it does not send police or ambulances.</T>
          <CallButtons />
        </View>
      </Card>

      <Card>
        <T v="h2" accessibilityRole="header">Emergency contacts</T>
        {protect.contacts.length === 0 && <T v="small">No contacts yet. Add up to 5 people you trust.</T>}
        {protect.contacts.map((c, i) => (
          <View key={`${c.name}${i}`}>
            {i > 0 && <Divider />}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md, paddingTop: i > 0 ? S.md : 0 }}>
              <View style={{ flex: 1 }}><T>{c.name}</T><T v="small">{c.phone}</T></View>
              <Btn small v="ghost" title="Remove" confirm="Tap to remove" a11y={`Remove ${c.name}`} onPress={() => run(() => api.removeContact(i), 'Contact removed')} />
            </View>
          </View>
        ))}
        {protect.contacts.length < 5 && (
          <View style={{ gap: S.md, marginTop: S.sm }}>
            <Field label="Name" value={cname} onChangeText={setCname} placeholder="e.g. Thabo (brother)" maxLength={40} />
            <Field label="Phone" value={cphone} onChangeText={setCphone} placeholder="082 555 0123" keyboardType="phone-pad" maxLength={16} error={cerr} />
            <Btn v="ghost" title="Add contact" busy={busy} onPress={async () => {
              setCerr(null);
              try { setProtect({ ...protect, ...(await api.addContact({ name: cname, phone: cphone })) }); setCname(''); setCphone(''); toast('Contact added'); } catch (e) { setCerr(e.message); }
            }} />
          </View>
        )}
      </Card>

      <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}><T v="h3">Share my location</T><T v="small">Only sent with an alert</T></View>
        <Switch value={protect.share} onValueChange={(v) => run(() => api.setShare(v))} trackColor={{ true: C.indigo, false: C.line }} thumbColor="#fff"
          accessibilityLabel="Share my location with alerts" />
      </Card>

      <Card>
        <T v="h2" accessibilityRole="header">My alerts</T>
        {protect.history.length === 0 && <T v="small">No alerts. Stay safe.</T>}
        {protect.history.map((a) => (
          <View key={a.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <View style={{ flex: 1 }}>
              <T>{dateLabel(a.createdAt)}</T>
              <T v="small">{a.stage === 'cancelled' ? 'Cancelled, sent by mistake' : a.ackBy ? `Acknowledged by ${a.ackBy}` : a.stage === 'closed' ? 'Closed before acknowledgement' : 'Waiting for acknowledgement'}</T>
            </View>
            <Pill text={['closed', 'cancelled'].includes(a.stage) ? 'Closed' : 'Open'} tone={['closed', 'cancelled'].includes(a.stage) ? 'ok' : 'bad'} />
          </View>
        ))}
        <Btn small v="ghost" title="Cancel subscription" confirm="Tap again to cancel KasiProtect" style={{ alignSelf: 'flex-start' }}
          onPress={() => run(api.unsubscribe, 'KasiProtect cancelled')} />
      </Card>
    </Screen>
  );
}

const s = StyleSheet.create({
  halo: { position: 'absolute', width: SIZE + 28, height: SIZE + 28, borderRadius: (SIZE + 28) / 2, backgroundColor: C.redTint },
  help: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', gap: 2,
    shadowColor: '#b3301b', shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, marginTop: 1 },
});
