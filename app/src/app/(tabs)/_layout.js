import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../components/Icon';
import { useApp } from '../../lib/store';
import { C, F } from '../../lib/theme';

export default function TabLayout() {
  const { cart, orders, protect } = useApp();
  const insets = useSafeAreaInsets();
  const active = orders.filter((o) => o.status < 3).length;
  const alertOn = !!protect?.current;
  const icon = (name) => ({ color }) => <Icon name={name} color={color} size={22} />;
  const badge = { backgroundColor: C.sun, color: C.ink, fontFamily: F.bold, fontSize: 11 };
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.indigo },
        headerTintColor: '#fff',
        headerTitleStyle: { fontFamily: F.displaySemi, fontSize: 18 },
        headerShadowVisible: false,
        tabBarActiveTintColor: C.indigo,
        tabBarInactiveTintColor: C.mute,
        tabBarActiveBackgroundColor: C.indigoTint,
        tabBarLabelStyle: { fontFamily: F.semi, fontSize: 12 },
        tabBarStyle: { height: 64 + insets.bottom, paddingBottom: insets.bottom + 6, paddingTop: 6, paddingHorizontal: 6, borderTopColor: C.line },
        tabBarItemStyle: { borderRadius: 12, marginHorizontal: 2 },
        tabBarBadgeStyle: badge,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Shop', headerShown: false, tabBarIcon: icon('home') }} />
      <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: icon('orders'), tabBarBadge: active || undefined }} />
      <Tabs.Screen name="cart" options={{ title: 'Cart', tabBarIcon: icon('cart'), tabBarBadge: cart.count || undefined }} />
      <Tabs.Screen
        name="safety"
        options={{
          title: 'Safety',
          headerTitle: 'KasiProtect',
          tabBarIcon: icon('safety'),
          tabBarBadge: alertOn ? '!' : undefined,
          tabBarBadgeStyle: alertOn ? { ...badge, backgroundColor: C.red, color: '#fff' } : badge,
          tabBarAccessibilityLabel: alertOn ? 'Safety, alert in progress' : 'Safety',
        }}
      />
      <Tabs.Screen name="account" options={{ title: 'Account', tabBarIcon: icon('account') }} />
    </Tabs>
  );
}
