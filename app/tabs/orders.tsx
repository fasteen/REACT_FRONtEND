import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  Pressable,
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
};

// ─── Status config ────────────────────────────────────────────────────────────
type OrderStatus = "REQUESTED" | "ASSIGNED" | "ON_THE_WAY" | "COMPLETED" | "REJECTED";

const STATUS: Record<
  OrderStatus,
  { label: string; color: string; bg: string; icon: string; step: number }
> = {
  REQUESTED:  { label: "Requested",   color: "#C9A84C", bg: "rgba(201,168,76,0.12)",  icon: "📋", step: 1 },
  ASSIGNED:   { label: "Assigned",    color: "#60A5FA", bg: "rgba(96,165,250,0.12)",   icon: "👨‍🔧", step: 2 },
  ON_THE_WAY: { label: "On the Way",  color: "#A78BFA", bg: "rgba(167,139,250,0.12)",  icon: "🚗", step: 3 },
  COMPLETED:  { label: "Completed",   color: "#3EBD7A", bg: "rgba(62,189,122,0.12)",   icon: "✅", step: 4 },
  REJECTED:   { label: "Rejected",    color: "#E05C5C", bg: "rgba(224,92,92,0.12)",    icon: "✕",  step: 0 },
};

const STEPS: OrderStatus[] = ["REQUESTED", "ASSIGNED", "ON_THE_WAY", "COMPLETED"];

// ─── Types ────────────────────────────────────────────────────────────────────
type Service = {
  id: number;
  userName: string;
  userPhone: string;
  enumService: string;
  serviceSchedule: string;
  currentLocation: string;
  orderStatus: OrderStatus;
};

const BASE_URL = "http://192.168.1.5:8080/service";

// ─── Progress Tracker ─────────────────────────────────────────────────────────
function ProgressTracker({ status }: { status: OrderStatus }) {
  if (status === "REJECTED") return null;
  const cfg = STATUS[status];

  return (
    <View style={pt.wrap}>
      {STEPS.map((step, i) => {
        const s = STATUS[step];
        const active = s.step <= cfg.step;
        const current = step === status;
        const isLast = i === STEPS.length - 1;

        return (
          <View key={step} style={pt.stepRow}>
            <View style={pt.col}>
              <View
                style={[
                  pt.dot,
                  active && { backgroundColor: s.color, borderColor: s.color },
                  current && pt.dotCurrent,
                ]}
              >
                {current && <View style={[pt.dotInner, { backgroundColor: s.color }]} />}
              </View>
              {!isLast && (
                <View style={[pt.line, active && i < cfg.step - 1 && { backgroundColor: C.gold }]} />
              )}
            </View>
            <Text style={[pt.stepLabel, active && { color: s.color }]}>{s.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const pt = StyleSheet.create({
  wrap: { marginTop: 16, marginBottom: 4, paddingHorizontal: 4 },
  stepRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: 36 },
  col: { alignItems: "center", width: 16 },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: C.border,
    backgroundColor: C.surfaceHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  dotCurrent: { shadowColor: C.gold, shadowOpacity: 0.6, shadowRadius: 6, elevation: 4 },
  dotInner: { width: 6, height: 6, borderRadius: 3 },
  line: { width: 2, flex: 1, backgroundColor: C.border, marginVertical: 2, minHeight: 18 },
  stepLabel: { fontSize: 12, color: C.textMuted, fontWeight: "600", letterSpacing: 0.3, paddingTop: 1 },
});

// ─── Info Row ─────────────────────────────────────────────────────────────────
function InfoRow({ icon, value }: { icon: string; value: string }) {
  return (
    <View style={ir.wrap}>
      <Text style={ir.icon}>{icon}</Text>
      <Text style={ir.value} numberOfLines={2}>{value}</Text>
    </View>
  );
}
const ir = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  icon: { fontSize: 13, width: 22, textAlign: "center" },
  value: { fontSize: 13, color: C.textSecondary, flex: 1, letterSpacing: 0.2 },
});

// ─── Order Card ───────────────────────────────────────────────────────────────
function OrderCard({ service, index }: { service: Service; index: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 90, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 400, delay: index * 90, useNativeDriver: true }),
    ]).start();
  }, []);

  const cfg = STATUS[service.orderStatus] ?? STATUS.REQUESTED;

  return (
    <Animated.View style={[oc.wrap, { opacity, transform: [{ translateY }] }]}>
      {/* Left accent */}
      <View style={[oc.accent, { backgroundColor: cfg.color }]} />

      <View style={oc.body}>
        {/* Header */}
        <Pressable style={oc.header} onPress={() => setExpanded(e => !e)}>
          <View style={[oc.statusBadge, { backgroundColor: cfg.bg, borderColor: cfg.color + "55" }]}>
            <Text style={oc.statusIcon}>{cfg.icon}</Text>
            <Text style={[oc.statusText, { color: cfg.color }]}>{cfg.label.toUpperCase()}</Text>
          </View>

          <View style={oc.headerRight}>
            <Text style={oc.orderId}>#{service.id.toString().padStart(4, "0")}</Text>
            <Text style={[oc.chevron, { color: C.textMuted }]}>{expanded ? "▲" : "▽"}</Text>
          </View>
        </Pressable>

        {/* Service type pill */}
        <View style={oc.serviceRow}>
          <View style={oc.servicePill}>
            <Text style={oc.serviceText}>🔧  {service.enumService}</Text>
          </View>
        </View>

        {expanded && (
          <>
            <View style={oc.divider} />

            <InfoRow icon="👤" value={service.userName} />
            <InfoRow icon="📞" value={service.userPhone} />
            <InfoRow icon="📅" value={service.serviceSchedule} />
            <InfoRow icon="📍" value={service.currentLocation} />

            <View style={oc.divider} />

            <ProgressTracker status={service.orderStatus} />

            {service.orderStatus === "REJECTED" && (
              <View style={oc.rejectedBanner}>
                <Text style={oc.rejectedText}>✕  This order was rejected</Text>
              </View>
            )}
          </>
        )}
      </View>
    </Animated.View>
  );
}

const oc = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
    overflow: "hidden",
  },
  accent: { width: 3 },
  body: { flex: 1, padding: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusIcon: { fontSize: 13 },
  statusText: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  orderId: { fontSize: 12, color: C.textMuted, letterSpacing: 1, fontWeight: "700" },
  chevron: { fontSize: 10 },
  serviceRow: { marginBottom: 4 },
  servicePill: {
    alignSelf: "flex-start",
    backgroundColor: C.surfaceHigh,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: C.border,
  },
  serviceText: { fontSize: 12, color: C.textSecondary, letterSpacing: 0.3 },
  divider: { height: 1, backgroundColor: C.border, marginVertical: 12 },
  rejectedBanner: {
    backgroundColor: "rgba(224,92,92,0.08)",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(224,92,92,0.25)",
    padding: 12,
    marginTop: 8,
    alignItems: "center",
  },
  rejectedText: { color: "#E05C5C", fontSize: 13, fontWeight: "700", letterSpacing: 0.4 },
});

// ─── Skeleton Loader ──────────────────────────────────────────────────────────
function SkeletonCard() {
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
    <Animated.View style={[sk.wrap, { opacity: anim }]}>
      <View style={sk.accent} />
      <View style={sk.body}>
        <View style={sk.row}>
          <View style={sk.badge} />
          <View style={sk.id} />
        </View>
        <View style={sk.line} />
        <View style={[sk.line, { width: "60%" }]} />
        <View style={[sk.line, { width: "75%" }]} />
      </View>
    </Animated.View>
  );
}
const sk = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
    overflow: "hidden",
  },
  accent: { width: 3, backgroundColor: C.goldDim },
  body: { flex: 1, padding: 16, gap: 10 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  badge: { height: 28, width: 110, backgroundColor: C.surfaceHigh, borderRadius: 20 },
  id: { height: 16, width: 50, backgroundColor: C.surfaceHigh, borderRadius: 6 },
  line: { height: 13, backgroundColor: C.surfaceHigh, borderRadius: 6, width: "100%" },
});

// ─── Empty State ──────────────────────────────────────────────────────────────
function EmptyOrders() {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: 600, delay: 200, useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={[eo.wrap, { opacity }]}>
      <View style={eo.iconWrap}>
        <Text style={eo.icon}>📦</Text>
      </View>
      <Text style={eo.heading}>No orders yet</Text>
      <Text style={eo.sub}>Your service requests will appear here</Text>
    </Animated.View>
  );
}
const eo = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 60 },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: C.goldDim,
    backgroundColor: C.goldGlow,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  icon: { fontSize: 30 },
  heading: { fontSize: 17, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.3 },
  sub: { fontSize: 13, color: C.textSecondary, marginTop: 8, letterSpacing: 0.2 },
});

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Orders() {
  const insets = useSafeAreaInsets();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-10)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.timing(headerY, { toValue: 0, duration: 450, useNativeDriver: true }),
    ]).start();

    loadService();
    const interval = setInterval(loadService, 5000);
    return () => clearInterval(interval);
  }, []);

  const getAuthHeader = async () => {
    const token = await AsyncStorage.getItem("token");
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  const loadService = async () => {
    try {
      const config = await getAuthHeader();
      const res = await axios.get(`${BASE_URL}/my-orders`, config);
      setServices(Array.isArray(res.data) ? res.data : []);
    } catch {
      Alert.alert("Error", "Failed to fetch your orders");
    } finally {
      setLoading(false);
    }
  };

  // Summary counts
  const counts = {
    total: services.length,
    active: services.filter(s => ["REQUESTED", "ASSIGNED", "ON_THE_WAY"].includes(s.orderStatus)).length,
    done: services.filter(s => s.orderStatus === "COMPLETED").length,
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.bg }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* ── HEADER ── */}
      <Animated.View
        style={[s.header, { paddingTop: insets.top + 12 }, { opacity: headerOpacity, transform: [{ translateY: headerY }] }]}
      >
        <View>
          <Text style={s.headerSub}>YOURSMECH</Text>
          <Text style={s.headerTitle}>My Orders</Text>
        </View>
        <Pressable onPress={loadService} style={s.refreshBtn}>
          <Text style={s.refreshIcon}>↻</Text>
        </Pressable>
      </Animated.View>

      <View style={s.divider} />

      {/* ── STATS ── */}
      {!loading && services.length > 0 && (
        <View style={s.statsRow}>
          <StatBox value={counts.total.toString()}  label="TOTAL"  />
          <View style={s.statsDivider} />
          <StatBox value={counts.active.toString()} label="ACTIVE" gold />
          <View style={s.statsDivider} />
          <StatBox value={counts.done.toString()}   label="DONE"   green />
        </View>
      )}

      {/* ── LIST ── */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : services.length === 0 ? (
          <EmptyOrders />
        ) : (
          services.map((svc, i) => (
            <OrderCard key={svc.id} service={svc} index={i} />
          ))
        )}
      </ScrollView>

      {/* ── LIVE INDICATOR ── */}
      {!loading && (
        <View style={[s.liveBar, { paddingBottom: insets.bottom > 0 ? 0 : 8 }]}>
          <LiveDot />
          <Text style={s.liveText}>Auto-refreshing every 5s</Text>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function LiveDot() {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.6, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return (
    <View style={{ width: 16, height: 16, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: "rgba(62,189,122,0.3)", transform: [{ scale: pulse }], position: "absolute" }} />
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#3EBD7A" }} />
    </View>
  );
}

function StatBox({ value, label, gold, green }: { value: string; label: string; gold?: boolean; green?: boolean }) {
  const color = gold ? C.gold : green ? "#3EBD7A" : C.textPrimary;
  return (
    <View style={stb.wrap}>
      <Text style={[stb.value, { color }]}>{value}</Text>
      <Text style={stb.label}>{label}</Text>
    </View>
  );
}
const stb = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", paddingVertical: 14 },
  value: { fontSize: 20, fontWeight: "800", letterSpacing: 0.5 },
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
  headerSub: { fontSize: 11, color: C.textMuted, letterSpacing: 2.5, fontWeight: "700", marginBottom: 2 },
  headerTitle: { fontSize: 24, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.4 },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceHigh,
    alignItems: "center",
    justifyContent: "center",
  },
  refreshIcon: { color: C.gold, fontSize: 18 },
  divider: { height: 1, backgroundColor: C.border },
  statsRow: {
    flexDirection: "row",
    backgroundColor: C.surface,
    borderBottomWidth: 1,
    borderColor: C.border,
  },
  statsDivider: { width: 1, backgroundColor: C.border },
  scroll: { padding: 20, flexGrow: 1 },
  liveBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surface,
  },
  liveText: { fontSize: 11, color: C.textMuted, letterSpacing: 0.5 },
});