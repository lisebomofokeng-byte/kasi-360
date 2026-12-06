import { Redirect, Stack } from 'expo-router';
import { useApp } from '../../lib/store';
import { C, F } from '../../lib/theme';

export default function AdminLayout() {
  const { adminKey } = useApp();
  if (!adminKey) return <Redirect href="/account" />;
  return (
    <Stack screenOptions={{
      headerStyle: { backgroundColor: C.ink }, headerTintColor: '#fff',
      headerTitleStyle: { fontFamily: F.displaySemi, fontSize: 17 }, contentStyle: { backgroundColor: C.bg },
    }}>
      <Stack.Screen name="index" options={{ title: 'Kasi360 Admin' }} />
      <Stack.Screen name="shops" options={{ title: 'Shops' }} />
      <Stack.Screen name="orders" options={{ title: 'Orders and refunds' }} />
      <Stack.Screen name="alerts" options={{ title: 'Safety alerts' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
    </Stack>
  );
}
