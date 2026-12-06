import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, F, R, S, TAP } from '../lib/theme';
import Icon from './Icon';

export function T({ v = 'body', style, children, ...p }) {
  return <Text style={[ts[v], style]} {...p}>{children}</Text>;
}

const ts = StyleSheet.create({
  h1: { fontFamily: F.display, fontSize: 28, color: C.ink, letterSpacing: -0.5 },
  h2: { fontFamily: F.display, fontSize: 20, color: C.ink, letterSpacing: -0.3 },
  h3: { fontFamily: F.displaySemi, fontSize: 16, color: C.ink },
  body: { fontFamily: F.body, fontSize: 15, color: C.ink, lineHeight: 21 },
  bodyBold: { fontFamily: F.semi, fontSize: 15, color: C.ink },
  small: { fontFamily: F.body, fontSize: 13, color: C.mute, lineHeight: 18 },
  smallBold: { fontFamily: F.semi, fontSize: 13, color: C.ink },
  num: { fontFamily: F.bold, fontSize: 15, color: C.ink, fontVariant: ['tabular-nums'] },
  label: { fontFamily: F.semi, fontSize: 14, color: C.ink },
});

export function Screen({ children, onRefresh, padded = true, scroll = true, header }) {
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();
  const doRefresh = onRefresh && (async () => { setRefreshing(true); try { await onRefresh(); } finally { setRefreshing(false); } });
  if (!scroll) return <View style={{ flex: 1, backgroundColor: C.bg }}>{header}{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {header}
      <ScrollView
        contentContainerStyle={[padded && { padding: S.lg, paddingBottom: S.xxl + insets.bottom }, { gap: S.lg }]}
        refreshControl={doRefresh ? <RefreshControl refreshing={refreshing} onRefresh={doRefresh} tintColor={C.indigo} /> : undefined}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Card({ children, style, tint }) {
  return <View style={[st.card, tint && { backgroundColor: tint, borderColor: 'transparent' }, style]}>{children}</View>;
}

const BTN = {
  primary: { bg: C.indigo, fg: '#fff', border: C.indigo },
  sun: { bg: C.sun, fg: C.ink, border: C.sun },
  ghost: { bg: C.bg, fg: C.ink, border: C.line },
  red: { bg: C.red, fg: '#fff', border: C.red },
};

/**
 * Button. `confirm` turns it into a two-tap action: the first tap arms it and
 * shows the confirm text for 4 seconds; the second tap runs onPress.
 */
export function Btn({ title, onPress, v = 'primary', small, full, icon, confirm, disabled, busy, style, a11y }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const look = armed ? BTN.red : BTN[v];
  const press = () => {
    if (confirm && !armed) {
      setArmed(true);
      timer.current = setTimeout(() => setArmed(false), 4000);
      return;
    }
    clearTimeout(timer.current);
    setArmed(false);
    onPress?.();
  };
  return (
    <Pressable
      onPress={press}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityLabel={a11y || (armed ? confirm : title)}
      accessibilityState={{ disabled: !!(disabled || busy) }}
      style={({ pressed }) => [
        st.btn,
        { backgroundColor: look.bg, borderColor: look.border },
        small && st.btnSmall,
        full && { alignSelf: 'stretch' },
        (disabled || busy) && { opacity: 0.45 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {busy ? <ActivityIndicator color={look.fg} /> : (
        <>
          {icon && <Icon name={icon} size={small ? 16 : 18} color={look.fg} />}
          <Text style={[st.btnText, { color: look.fg }, small && { fontSize: 14 }]}>{armed ? confirm : title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Pill({ text, tone = 'neutral', style }) {
  const tones = {
    neutral: [C.surface2, C.mute], ok: [C.greenTint, C.green], warn: [C.sunTint, C.sunInk],
    bad: [C.redTint, C.redInk], ind: [C.indigoTint, C.indigo],
  };
  const [bg, fg] = tones[tone];
  return <View style={[st.pill, { backgroundColor: bg }, style]}><Text style={[st.pillText, { color: fg }]}>{text}</Text></View>;
}

export function Stepper({ qty, onAdd, onRemove, label }) {
  if (!qty) return <Btn small title="Add" onPress={onAdd} a11y={`Add ${label}`} />;
  return (
    <View style={st.step}>
      <Pressable onPress={onRemove} style={st.stepBtn} accessibilityRole="button" accessibilityLabel={`One less ${label}`}><Text style={st.stepSign}>−</Text></Pressable>
      <Text style={st.stepQty} accessibilityLabel={`${qty} in cart`}>{qty}</Text>
      <Pressable onPress={onAdd} style={st.stepBtn} accessibilityRole="button" accessibilityLabel={`One more ${label}`}><Text style={st.stepSign}>+</Text></Pressable>
    </View>
  );
}

export function Seg({ options, value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', gap: S.sm }} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on}
            style={[st.seg, on && { backgroundColor: C.indigoTint, borderColor: C.indigo, borderWidth: 2 }]}>
            <Text style={[ts.label, on && { color: C.indigo }]}>{o.label}</Text>
            {o.sub ? <Text style={[ts.small, { fontSize: 12 }, on && { color: C.indigo }]}>{o.sub}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, error, style, ...p }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={ts.label}>{label}</Text>
      <TextInput
        placeholderTextColor={C.mute}
        style={[st.input, error && { borderColor: C.red }, style]}
        accessibilityLabel={label}
        {...p}
      />
      {error ? <Text style={[ts.small, { color: C.redInk }]}>{error}</Text> : null}
    </View>
  );
}

export function Section({ title, right }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: S.sm }}>
      <T v="h2" accessibilityRole="header">{title}</T>
      {right}
    </View>
  );
}

export function Empty({ text, action }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: S.xl, gap: S.md }}>
      <T v="small" style={{ textAlign: 'center' }}>{text}</T>
      {action}
    </View>
  );
}

export function Toast({ msg }) {
  const insets = useSafeAreaInsets();
  if (!msg) return null;
  return (
    <View pointerEvents="none" style={[st.toast, { bottom: 90 + insets.bottom }]} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <Text style={st.toastText}>{msg}</Text>
    </View>
  );
}

export function Offline({ onRetry }) {
  return (
    <Pressable onPress={onRetry} style={st.offline} accessibilityRole="button">
      <Text style={[ts.smallBold, { color: C.redInk }]}>Can't reach Kasi360. Tap to try again.</Text>
    </Pressable>
  );
}

export function Loading() {
  return <View style={{ padding: S.xxl, alignItems: 'center' }}><ActivityIndicator color={C.indigo} size="large" /></View>;
}

export function Divider() {
  return <View style={{ height: 1, backgroundColor: C.line }} />;
}

export const st = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: R.lg + 2, borderWidth: 1, borderColor: C.line, padding: S.lg, gap: S.md },
  btn: { minHeight: TAP, paddingHorizontal: S.lg, borderRadius: R.md, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.sm },
  btnSmall: { minHeight: 40, paddingHorizontal: S.md, borderRadius: R.sm },
  btnText: { fontFamily: F.semi, fontSize: 15 },
  pill: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: R.pill },
  pillText: { fontFamily: F.semi, fontSize: 12 },
  step: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: R.sm, backgroundColor: C.bg },
  stepBtn: { width: TAP, height: TAP, alignItems: 'center', justifyContent: 'center' },
  stepSign: { fontFamily: F.bold, fontSize: 20, color: C.ink },
  stepQty: { fontFamily: F.bold, fontSize: 15, minWidth: 22, textAlign: 'center', color: C.ink },
  seg: { flex: 1, minHeight: 56, borderWidth: 1, borderColor: C.line, borderRadius: R.md, alignItems: 'center', justifyContent: 'center', padding: 6, backgroundColor: C.bg },
  input: { minHeight: 48, borderWidth: 1, borderColor: C.line, borderRadius: R.md, paddingHorizontal: S.md, fontFamily: F.body, fontSize: 16, color: C.ink, backgroundColor: C.bg },
  toast: { position: 'absolute', left: S.lg, right: S.lg, alignItems: 'center' },
  toastText: { backgroundColor: C.ink, color: '#fff', fontFamily: F.semi, fontSize: 14, paddingHorizontal: S.lg, paddingVertical: S.md, borderRadius: R.md, overflow: 'hidden', maxWidth: 420, textAlign: 'center' },
  offline: { backgroundColor: C.redTint, padding: S.md, alignItems: 'center' },
});
