import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";
import { Platform, StyleSheet, Text, View } from "react-native";

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = {
  bg: "#0A0A0C",
  surface: "#111115",
  border: "#232329",
  gold: "#C9A84C",
  goldDim: "#8A6B2A",
  goldGlow: "rgba(201,168,76,0.14)",
  textPrimary: "#F0EDE6",
  textMuted: "#3A3835",
};

// ─── Tab Icon ─────────────────────────────────────────────────────────────────
type IconName = keyof typeof Ionicons.glyphMap;

const TAB_CONFIG: Record<string, { icon: IconName; label: string }> = {
  home:     { icon: "home",      label: "Home"     },
  orders:   { icon: "clipboard", label: "Orders"   },
  services: { icon: "construct", label: "Services" },
  profile:  { icon: "person",    label: "Profile"  },
};

function TabIcon({
  routeName,
  focused,
}: {
  routeName: string;
  focused: boolean;
}) {
  const cfg = TAB_CONFIG[routeName] ?? { icon: "ellipse", label: routeName };

  return (
    <View style={[ti.wrap, focused && ti.wrapActive]}>
      {focused && <View style={ti.glow} />}
      <Ionicons
        name={focused ? cfg.icon : (`${cfg.icon}-outline` as IconName)}
        size={22}
        color={focused ? C.gold : C.textMuted}
      />
      <Text style={[ti.label, focused && ti.labelActive]}>{cfg.label}</Text>
      {focused && <View style={ti.dot} />}
    </View>
  );
}

const ti = StyleSheet.create({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 10,
    paddingBottom: 6,
    paddingHorizontal: 16,
    borderRadius: 16,
    gap: 4,
    position: "relative",
    minWidth: 64,
  },
  wrapActive: {
    backgroundColor: C.goldGlow,
    borderWidth: 1,
    borderColor: C.goldDim,
  },
  glow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: C.gold,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    opacity: 0.8,
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.8,
    fontWeight: "600",
    color: C.textMuted,
  },
  labelActive: {
    color: C.gold,
    fontWeight: "700",
  },
  dot: {
    position: "absolute",
    bottom: 4,
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: C.gold,
  },
});

// ─── Layout ───────────────────────────────────────────────────────────────────
export default function Layout() {
  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.tabItem,
        tabBarIcon: ({ focused }) => (
          <TabIcon routeName={route.name} focused={focused} />
        ),
      })}
    >
      <Tabs.Screen name="home"     options={{ title: "Home"    }} />
      <Tabs.Screen name="orders"   options={{ title: "Orders"  }} />
      <Tabs.Screen
        name="services"
        options={{
          title: "Services",
          href: {
            pathname: "/tabs/services",
            params: { mechanicId: 0 },
          },
        }}
      />
      <Tabs.Screen name="profile"  options={{ title: "Profile" }} />
    </Tabs>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: C.surface,
    borderTopWidth: 1,
    borderTopColor: C.border,
    height: Platform.OS === "ios" ? 88 : 70,
    paddingTop: 8,
    paddingBottom: Platform.OS === "ios" ? 24 : 10,
    paddingHorizontal: 8,
    flexDirection: "row",
    alignItems: "center",
    // Shadow above the bar
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 20,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});