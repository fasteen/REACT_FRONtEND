import AsyncStorage from "@react-native-async-storage/async-storage";
import axios, { AxiosError } from "axios";
import * as Location from "expo-location";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View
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
  goldGlowStrong: "rgba(201,168,76,0.18)",
  textPrimary: "#F0EDE6",
  textSecondary: "#6E6B62",
  textMuted: "#3A3835",
  success: "#3EBD7A",
  successGlow: "rgba(62,189,122,0.15)",
};

// ─── Types ────────────────────────────────────────────────────────────────────
type Mechanic = {
  id: number;
  name: string;
  location: string;
  address?: string;
  phoneNumber?: string;
  shopName: string;
  serviceType: string;
  photo: string;
  latitude: number;
  longitude: number;
  distance?: number;
};

const BASE_URL = "http://192.168.1.5:8080/auth";


// ─── Distance helper (outside component, no TypeScript errors) ────────────────
const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// ─── Format distance for display ─────────────────────────────────────────────
const formatDistance = (km: number): string => {
  if (km < 1) return `${(km * 1000).toFixed(0)} m away`;
  return `${km.toFixed(1)} km away`;
};

// ─── Section Header ───────────────────────────────────────────────────────────
function SectionHeader({ label, sub }: { label: string; sub?: string }) {
  return (
    <View style={sh.wrap}>
      <View style={sh.accent} />
      <View>
        <Text style={sh.label}>{label}</Text>
        {sub && <Text style={sh.sub}>{sub}</Text>}
      </View>
    </View>
  );
}
const sh = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  accent: { width: 3, height: 36, borderRadius: 2, backgroundColor: C.gold },
  label: { fontSize: 17, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.4 },
  sub: { fontSize: 12, color: C.textSecondary, marginTop: 2, letterSpacing: 0.2 },
});

// ─── AI Banner ────────────────────────────────────────────────────────────────
function AIBanner() {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.18, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Pressable onPress={() => router.push("/aiChat")} style={ai.wrap}>
      <View style={ai.topBorder} />
      <View style={ai.inner}>
        <View style={ai.orbWrap}>
          <Animated.View style={[ai.orbPulse, { transform: [{ scale: pulse }] }]} />
          <View style={ai.orbRing}>
            <View style={ai.orbCore}>
              <Text style={ai.orbGlyph}>✦</Text>
            </View>
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={ai.title}>AI Mechanic Assistant</Text>
          <Text style={ai.sub}>Tap to describe your vehicle problem…</Text>
        </View>
        <View style={ai.arrowWrap}>
          <Text style={ai.arrow}>→</Text>
        </View>
      </View>
      <View style={ai.tags}>
        {["Engine", "Brakes", "Electrical", "AC"].map(t => (
          <View key={t} style={ai.tag}>
            <Text style={ai.tagText}>{t}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

const ai = StyleSheet.create({
  wrap: {
    backgroundColor: C.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.goldDim,
    overflow: "hidden",
    marginBottom: 24,
  },
  topBorder: { height: 1, backgroundColor: C.gold, opacity: 0.5 },
  inner: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    gap: 16,
    backgroundColor: C.goldGlow,
  },
  orbWrap: { width: 54, height: 54, alignItems: "center", justifyContent: "center" },
  orbPulse: {
    position: "absolute",
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: C.goldGlow,
  },
  orbRing: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.goldDim,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(201,168,76,0.06)",
  },
  orbCore: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  orbGlyph: { fontSize: 14, color: C.gold },
  title: { fontSize: 15, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.3 },
  sub: { fontSize: 12, color: C.textSecondary, marginTop: 3, letterSpacing: 0.2 },
  arrowWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.surfaceHigh,
  },
  arrow: { color: C.gold, fontSize: 16 },
  tags: { flexDirection: "row", paddingHorizontal: 20, paddingBottom: 16, gap: 8 },
  tag: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: C.surfaceHigh,
  },
  tagText: { fontSize: 11, color: C.textSecondary, letterSpacing: 0.5, fontWeight: "600" },
});

// ─── Mechanic Card ────────────────────────────────────────────────────────────
function MechanicCard({ shop, index }: { shop: Mechanic; index: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 80, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 400, delay: index * 80, useNativeDriver: true }),
    ]).start();
  }, []);

  const imageUrl = shop.photo;

  return (
    <Animated.View style={[mc.wrap, { opacity, transform: [{ translateY }] }]}>
      {/* Left accent — gold if very close, dimmer if far */}
      <View style={[mc.leftAccent, shop.distance != null && shop.distance < 2 && { backgroundColor: C.gold }]} />

      <View style={mc.body}>
        {/* Top row */}
        <View style={mc.topRow}>
          <Image
            source={{ uri: shop.photo }}
            style={mc.avatar}
            resizeMode="cover"
            onError={e => console.log("IMAGE ERROR:", e.nativeEvent)}
          />
          <View style={{ flex: 1 }}>
            <Text style={mc.name}>{shop.name}</Text>
            <Text style={mc.shopName}>{shop.shopName}</Text>
          </View>
          <View style={mc.badge}>
            <View style={mc.badgeDot} />
            <Text style={mc.badgeText}>Available</Text>
          </View>
        </View>

        {/* Divider */}
        <View style={mc.divider} />

        {/* Info row */}
        <View style={mc.infoRow}>
          <InfoChip icon="📞" label={shop.phoneNumber ?? "N/A"} />
          <InfoChip icon="🔧" label={shop.serviceType} />
        </View>

        {/* ── DISTANCE BADGE ── */}
        {shop.distance != null && (
          <View style={mc.distanceRow}>
            <Text style={mc.distanceIcon}>📍</Text>
            <Text style={mc.distanceText}>{formatDistance(shop.distance)}</Text>
            {/* Nearest badge */}
            {index === 0 && (
              <View style={mc.nearestBadge}>
                <Text style={mc.nearestText}>NEAREST</Text>
              </View>
            )}
          </View>
        )}

        {/* CTA */}
        <Pressable
          style={({ pressed }) => [mc.cta, pressed && { opacity: 0.82 }]}
          onPress={() =>
            router.push({ pathname: "/tabs/services", params: { mechanicId: shop.id } })
          }
        >
          <View style={mc.ctaShine} />
          <Text style={mc.ctaText}>REQUEST SERVICE</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

function InfoChip({ icon, label }: { icon: string; label: string }) {
  return (
    <View style={ic.wrap}>
      <Text style={ic.icon}>{icon}</Text>
      <Text style={ic.label} numberOfLines={1}>{label}</Text>
    </View>
  );
}
const ic = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 5, flex: 1 },
  icon: { fontSize: 12 },
  label: { fontSize: 12, color: C.textSecondary, letterSpacing: 0.2, flex: 1 },
});

const mc = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
    overflow: "hidden",
  },
  leftAccent: { width: 3, backgroundColor: C.goldDim },
  body: { flex: 1, padding: 16 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: C.surfaceHigh,
    borderWidth: 1,
    borderColor: C.goldDim,
  },
  name: { fontSize: 15, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.2 },
  shopName: { fontSize: 12, color: C.textSecondary, marginTop: 2, letterSpacing: 0.2 },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderWidth: 1,
    borderColor: "rgba(62,189,122,0.3)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: C.successGlow,
  },
  badgeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.success },
  badgeText: { fontSize: 10, color: C.success, fontWeight: "700", letterSpacing: 0.5 },
  divider: { height: 1, backgroundColor: C.border, marginBottom: 12 },
  infoRow: { flexDirection: "row", gap: 12, marginBottom: 10 },

  // ── Distance row ──
  distanceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 14,
  },
  distanceIcon: { fontSize: 11 },
  distanceText: {
    fontSize: 12,
    color: C.gold,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  nearestBadge: {
    backgroundColor: C.goldGlowStrong,
    borderWidth: 1,
    borderColor: C.goldDim,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 4,
  },
  nearestText: {
    fontSize: 9,
    color: C.gold,
    fontWeight: "800",
    letterSpacing: 1,
  },

  cta: {
    backgroundColor: C.gold,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
    shadowColor: C.gold,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 6,
  },
  ctaShine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "50%",
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  ctaText: { color: "#0A0A0C", fontSize: 12, fontWeight: "800", letterSpacing: 2 },
});

// ─── Empty State ──────────────────────────────────────────────────────────────
function EmptyMechanics() {
  return (
    <View style={em.wrap}>
      <Text style={em.icon}>🔧</Text>
      <Text style={em.text}>No mechanics found nearby</Text>
      <Text style={em.sub}>Pull to refresh or try again later</Text>
    </View>
  );
}
const em = StyleSheet.create({
  wrap: { alignItems: "center", paddingVertical: 32 },
  icon: { fontSize: 36, marginBottom: 12 },
  text: { fontSize: 15, color: C.textSecondary, fontWeight: "700" },
  sub: { fontSize: 12, color: C.textMuted, marginTop: 6, letterSpacing: 0.3 },
});

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Home() {
  const insets = useSafeAreaInsets();
  const [mechanics, setMechanics] = useState<Mechanic[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-10)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(100, [
      Animated.parallel([
        Animated.timing(headerOpacity, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(headerY, { toValue: 0, duration: 450, useNativeDriver: true }),
      ]),
      Animated.timing(contentOpacity, { toValue: 1, duration: 450, useNativeDriver: true }),
    ]).start();
    loadShops();
  }, []);

  const getAuthHeader = async () => {
    const token = await AsyncStorage.getItem("token");
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  const getUserLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission denied");
      return null;
    }
    const location = await Location.getCurrentPositionAsync({});
    return {
      lat: location.coords.latitude,
      lon: location.coords.longitude,
    };
  };

  const loadShops = async () => {
    setRefreshing(true);
    try {
      const config = await getAuthHeader();
      const response = await axios.get(`${BASE_URL}/getmechdetails`, config);

      // Debug: check what backend returns
      console.log("FIRST MECHANIC RAW:", JSON.stringify(response.data[0]));

      const userLoc = await getUserLocation();
      if (!userLoc) return;

      const sorted = (response.data as Mechanic[])
        .map((m) => {
          if (m.latitude == null || m.longitude == null) {
            console.log("Skipping (no lat/lng):", m.name);
            return null;
          }
          const distance = getDistance(userLoc.lat, userLoc.lon, m.latitude, m.longitude);
          if (isNaN(distance)) {
            console.log("Invalid distance:", m.name);
            return null;
          }
          return { ...m, distance };
        })
        .filter((m): m is Mechanic & { distance: number } => m !== null)
        .sort((a, b) => a.distance - b.distance);

      setMechanics(sorted);
      console.log(`Loaded ${sorted.length} mechanics, sorted by distance`);

    } catch (error) {
      const err = error as AxiosError;
      Alert.alert("Error", err.response ? String(err.response.data) : "Failed to load mechanics");
    } finally {
      setRefreshing(false);
    }
  };

  const clearAll = async () => {
    await AsyncStorage.clear();
    Alert.alert("Signed out", "Please login again.");
    router.replace("/");
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.bg }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* ── HEADER ── */}
      <Animated.View
        style={[
          s.header,
          { paddingTop: insets.top + 12 },
          { opacity: headerOpacity, transform: [{ translateY: headerY }] },
        ]}
      >
        <View>
          <Text style={s.headerGreeting}>Good day 👋</Text>
          <Text style={s.headerTitle}>YOURSMECH</Text>
        </View>
        <View style={s.headerActions}>
          <Pressable onPress={loadShops} style={s.iconBtn}>
            <Text style={s.iconBtnText}>↻</Text>
          </Pressable>
          <Pressable onPress={clearAll} style={s.iconBtn}>
            <Text style={s.iconBtnText}>⏏</Text>
          </Pressable>
        </View>
      </Animated.View>

      <View style={s.divider} />

      {/* ── CONTENT ── */}
      <Animated.ScrollView
        style={{ opacity: contentOpacity }}
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats bar */}
        <View style={s.statsRow}>
          <StatChip value={mechanics.length.toString()} label="Nearby" />
          <View style={s.statsDivider} />
          <StatChip value="24/7" label="Support" />
          <View style={s.statsDivider} />
          <StatChip value="AI" label="Powered" gold />
        </View>

        {/* AI Banner */}
        <SectionHeader label="AI Assistant" sub="Describe your problem, get instant help" />
        <AIBanner />

        {/* Mechanics */}
        <SectionHeader
          label="Nearby Services"
          sub={
            mechanics.length > 0
              ? `${mechanics.length} mechanics • sorted by distance`
              : "Finding mechanics…"
          }
        />

        {mechanics.length === 0 ? (
          <EmptyMechanics />
        ) : (
          mechanics.map((shop, index) => (
            <MechanicCard key={shop.id} shop={shop} index={index} />
          ))
        )}
      </Animated.ScrollView>
    </KeyboardAvoidingView>
  );
}

function StatChip({ value, label, gold }: { value: string; label: string; gold?: boolean }) {
  return (
    <View style={sc.wrap}>
      <Text style={[sc.value, gold && { color: C.gold }]}>{value}</Text>
      <Text style={sc.label}>{label}</Text>
    </View>
  );
}
const sc = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", paddingVertical: 14 },
  value: { fontSize: 18, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.5 },
  label: { fontSize: 10, color: C.textMuted, letterSpacing: 1.5, marginTop: 3, fontWeight: "600" },
});

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: C.bg,
  },
  headerGreeting: { fontSize: 13, color: C.textSecondary, letterSpacing: 0.3, marginBottom: 2 },
  headerTitle: { fontSize: 20, fontWeight: "800", color: C.textPrimary, letterSpacing: 4 },
  headerActions: { flexDirection: "row", gap: 8 },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  iconBtnText: { color: C.gold, fontSize: 16 },
  divider: { height: 1, backgroundColor: C.border },
  scroll: { paddingHorizontal: 20, paddingTop: 24 },
  statsRow: {
    flexDirection: "row",
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 32,
    overflow: "hidden",
  },
  statsDivider: { width: 1, backgroundColor: C.border },
});