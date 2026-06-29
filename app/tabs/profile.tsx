import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = {
  bg: "#0A0A0C",
  surface: "#111115",
  surfaceHigh: "#18181E",
  border: "#232329",
  gold: "#C9A84C",
  goldDim: "#8A6B2A",
  goldGlow: "rgba(201,168,76,0.10)",
  textPrimary: "#F0EDE6",
  textSecondary: "#6E6B62",
  textMuted: "#3A3835",
  error: "#E05C5C",
  errorGlow: "rgba(224,92,92,0.10)",
  success: "#3EBD7A",
};

type User = { name: string; email: string; role: string };

const BASE_URL = "http://192.168.1.5:8080/auth";
// ─── Avatar ───────────────────────────────────────────────────────────────────
function Avatar({ name }: { name: string }) {
  const pulse = useRef(new Animated.Value(1)).current;
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? "")
    .join("");

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.1, duration: 1800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <View style={av.wrap}>
      <Animated.View style={[av.ring, { transform: [{ scale: pulse }] }]} />
      <View style={av.outer}>
        <View style={av.inner}>
          <Text style={av.initials}>{initials || "?"}</Text>
        </View>
      </View>
    </View>
  );
}
const av = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center", marginBottom: 16 },
  ring: {
    position: "absolute",
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: C.goldGlow,
  },
  outer: {
    width: 88, height: 88, borderRadius: 44,
    borderWidth: 2, borderColor: C.goldDim,
    alignItems: "center", justifyContent: "center",
    backgroundColor: C.surface,
    shadowColor: C.gold, shadowOpacity: 0.2, shadowRadius: 12, elevation: 6,
  },
  inner: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: C.goldGlow,
    borderWidth: 1, borderColor: C.gold,
    alignItems: "center", justifyContent: "center",
  },
  initials: { fontSize: 26, fontWeight: "800", color: C.gold, letterSpacing: 1 },
});

// ─── Info Row ─────────────────────────────────────────────────────────────────
function InfoRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={ir.wrap}>
      <View style={ir.iconWrap}>
        <Text style={ir.icon}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={ir.label}>{label}</Text>
        <Text style={ir.value}>{value}</Text>
      </View>
    </View>
  );
}
const ir = StyleSheet.create({
  wrap: {
    flexDirection: "row", alignItems: "center", gap: 14,
    paddingVertical: 14, borderBottomWidth: 1, borderColor: C.border,
  },
  iconWrap: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.border,
    alignItems: "center", justifyContent: "center",
  },
  icon: { fontSize: 17 },
  label: { fontSize: 10, color: C.textMuted, letterSpacing: 1.8, fontWeight: "700", marginBottom: 3 },
  value: { fontSize: 15, color: C.textPrimary, letterSpacing: 0.2 },
});

// ─── Menu Item ────────────────────────────────────────────────────────────────
function MenuItem({
  icon, label, sub, onPress, danger, delay,
}: {
  icon: string; label: string; sub?: string;
  onPress: () => void; danger?: boolean; delay?: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const tx = useRef(new Animated.Value(14)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 360, delay: delay ?? 0, useNativeDriver: true }),
      Animated.timing(tx, { toValue: 0, duration: 360, delay: delay ?? 0, useNativeDriver: true }),
    ]).start();
  }, []);

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.97, duration: 70, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  const color = danger ? C.error : C.textPrimary;
  const bg = danger ? C.errorGlow : C.goldGlow;
  const border = danger ? "rgba(224,92,92,0.25)" : C.goldDim;

  return (
    <Animated.View style={{ opacity, transform: [{ translateY: tx }, { scale }] }}>
      <Pressable onPress={handlePress} style={mi.wrap}>
        <View style={[mi.iconWrap, { backgroundColor: bg, borderColor: border }]}>
          <Text style={mi.icon}>{icon}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[mi.label, { color }]}>{label}</Text>
          {sub && <Text style={mi.sub}>{sub}</Text>}
        </View>
        <Text style={mi.arrow}>›</Text>
      </Pressable>
    </Animated.View>
  );
}
const mi = StyleSheet.create({
  wrap: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: C.surface, borderRadius: 16,
    borderWidth: 1, borderColor: C.border,
    padding: 14, marginBottom: 10,
  },
  iconWrap: {
    width: 42, height: 42, borderRadius: 21,
    borderWidth: 1, alignItems: "center", justifyContent: "center",
  },
  icon: { fontSize: 18 },
  label: { fontSize: 14, fontWeight: "700", letterSpacing: 0.2 },
  sub: { fontSize: 11, color: C.textMuted, marginTop: 2, letterSpacing: 0.2 },
  arrow: { fontSize: 20, color: C.textMuted },
});

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function Skeleton() {
  const anim = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View style={{ opacity: anim, alignItems: "center", gap: 16, paddingTop: 20 }}>
      <View style={sk.circle} />
      <View style={sk.line} />
      <View style={[sk.line, { width: 160 }]} />
      <View style={[sk.block]} />
    </Animated.View>
  );
}
const sk = StyleSheet.create({
  circle: { width: 88, height: 88, borderRadius: 44, backgroundColor: C.surfaceHigh },
  line: { height: 16, width: 200, borderRadius: 8, backgroundColor: C.surfaceHigh },
  block: { height: 120, width: "100%", borderRadius: 16, backgroundColor: C.surfaceHigh },
});

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Profile() {
  const insets = useSafeAreaInsets();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-10)).current;
  const heroOpacity = useRef(new Animated.Value(0)).current;
  const heroY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.stagger(100, [
      Animated.parallel([
        Animated.timing(headerOpacity, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(headerY, { toValue: 0, duration: 420, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(heroOpacity, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(heroY, { toValue: 0, duration: 420, useNativeDriver: true }),
      ]),
    ]).start();
    loadProfile();
  }, []);

  const getAuthHeader = async () => {
    const token = await AsyncStorage.getItem("token");
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  const loadProfile = async () => {
    try {
      const config = await getAuthHeader();
      const res = await axios.get(`${BASE_URL}/profile`, config);
      setUser(res.data);
    } catch {
      Alert.alert("Error", "Failed to load profile");
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem("token");
          router.replace("/");
        },
      },
    ]);
  };

  const roleBadgeLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1).toLowerCase()
    : "";

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* ── HEADER ── */}
      <Animated.View
        style={[s.header, { paddingTop: insets.top + 12 }, { opacity: headerOpacity, transform: [{ translateY: headerY }] }]}
      >
        <View>
          <Text style={s.headerSub}>YOURSMECH</Text>
          <Text style={s.headerTitle}>My Profile</Text>
        </View>
        <Pressable onPress={loadProfile} style={s.refreshBtn}>
          <Text style={s.refreshIcon}>↻</Text>
        </Pressable>
      </Animated.View>

      <View style={s.divider} />

      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <Skeleton />
        ) : user ? (
          <>
            {/* ── HERO CARD ── */}
            <Animated.View style={[s.heroCard, { opacity: heroOpacity, transform: [{ translateY: heroY }] }]}>
              <View style={s.heroTopStrip} />
              <View style={s.heroBody}>
                <Avatar name={user.name} />
                <Text style={s.heroName}>{user.name}</Text>
                <Text style={s.heroEmail}>{user.email}</Text>
                <View style={s.roleBadge}>
                  <View style={s.roleDot} />
                  <Text style={s.roleText}>{roleBadgeLabel}</Text>
                </View>
              </View>
            </Animated.View>

            {/* ── INFO CARD ── */}
            <View style={s.card}>
              <InfoRow icon="👤" label="FULL NAME" value={user.name} />
              <InfoRow icon="✉️" label="EMAIL ADDRESS" value={user.email} />
              <View style={[ir.wrap, { borderBottomWidth: 0 }]}>
                <View style={[ir.iconWrap]}>
                  <Text style={ir.icon}>🛡️</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={ir.label}>ACCOUNT ROLE</Text>
                  <Text style={ir.value}>{roleBadgeLabel}</Text>
                </View>
              </View>
            </View>

            <View style={s.spacer} />

            {/* ── MENU ── */}
            <Text style={s.menuSection}>ACCOUNT</Text>
            <MenuItem icon="🔔" label="Notifications" sub="Manage alerts & updates" onPress={() => {}} delay={0} />
            <MenuItem icon="🔒" label="Change Password" sub="Update your credentials" onPress={() => {}} delay={60} />
            <MenuItem icon="📋" label="My Orders" sub="View booking history" onPress={() => router.push("/tabs/orders")} delay={120} />

            <View style={s.spacer} />

            <Text style={s.menuSection}>SUPPORT</Text>
            <MenuItem icon="💬" label="Help & Support" sub="Get assistance anytime" onPress={() => {}} delay={0} />
            <MenuItem icon="⭐" label="Rate the App" sub="Share your feedback" onPress={() => {}} delay={60} />
            <MenuItem icon="📄" label="Privacy Policy" sub="How we use your data" onPress={() => {}} delay={120} />

            <View style={s.spacer} />

            {/* ── LOGOUT ── */}
            <MenuItem icon="⏏" label="Sign Out" sub="You'll need to log in again" onPress={logout} danger delay={0} />

            {/* ── VERSION ── */}
            <Text style={s.version}>YOURSMECH · v1.0.0</Text>
          </>
        ) : (
          <View style={s.emptyWrap}>
            <Text style={s.emptyIcon}>👤</Text>
            <Text style={s.emptyText}>No profile data found</Text>
            <Pressable onPress={loadProfile} style={s.retryBtn}>
              <Text style={s.retryText}>Retry</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  header: {
    flexDirection: "row", alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 16, backgroundColor: C.bg,
  },
  headerSub: { fontSize: 11, color: C.textMuted, letterSpacing: 2.5, fontWeight: "700", marginBottom: 2 },
  headerTitle: { fontSize: 24, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.4 },
  refreshBtn: {
    width: 38, height: 38, borderRadius: 19,
    borderWidth: 1, borderColor: C.border,
    backgroundColor: C.surfaceHigh,
    alignItems: "center", justifyContent: "center",
  },
  refreshIcon: { color: C.gold, fontSize: 18 },
  divider: { height: 1, backgroundColor: C.border },
  scroll: { paddingHorizontal: 20, paddingTop: 24 },
  spacer: { height: 20 },

  // Hero card
  heroCard: {
    backgroundColor: C.surface,
    borderRadius: 20, borderWidth: 1, borderColor: C.goldDim,
    overflow: "hidden", marginBottom: 16,
  },
  heroTopStrip: { height: 1, backgroundColor: C.gold, opacity: 0.5 },
  heroBody: { alignItems: "center", paddingVertical: 28, paddingHorizontal: 20 },
  heroName: { fontSize: 22, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.4, marginBottom: 4 },
  heroEmail: { fontSize: 13, color: C.textSecondary, letterSpacing: 0.3, marginBottom: 14 },
  roleBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderWidth: 1, borderColor: C.goldDim,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 6,
    backgroundColor: C.goldGlow,
  },
  roleDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.gold },
  roleText: { fontSize: 11, color: C.gold, fontWeight: "800", letterSpacing: 1.5 },

  // Info card
  card: {
    backgroundColor: C.surface, borderRadius: 18,
    borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 16, paddingTop: 4, paddingBottom: 4,
  },

  // Menu sections
  menuSection: { fontSize: 10, color: C.textMuted, letterSpacing: 2.5, fontWeight: "700", marginBottom: 10 },

  // Version
  version: { textAlign: "center", fontSize: 11, color: C.textMuted, letterSpacing: 1.5, marginTop: 24 },

  // Empty / error
  emptyWrap: { alignItems: "center", paddingTop: 60, gap: 12 },
  emptyIcon: { fontSize: 40 },
  emptyText: { fontSize: 15, color: C.textSecondary, fontWeight: "700" },
  retryBtn: {
    borderWidth: 1, borderColor: C.goldDim,
    borderRadius: 20, paddingHorizontal: 24, paddingVertical: 10,
    backgroundColor: C.goldGlow, marginTop: 8,
  },
  retryText: { color: C.gold, fontSize: 13, fontWeight: "700", letterSpacing: 0.5 },
});