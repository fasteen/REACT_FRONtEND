import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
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
  textPrimary: "#F0EDE6",
  textSecondary: "#6E6B62",
  textMuted: "#3A3835",
  error: "#E05C5C",
  success: "#3EBD7A",
  successGlow: "rgba(62,189,122,0.12)",
};

type ServiceConfirm = {
  name: string;
  number: string;
  issue: string;
  enumService: string;
  serviceSchedule: string;
  localDateTime: string;
  adress: string;
  mechanicId: number;
};

const BASE_URL = "http://192.168.1.5:8080/service";

// ─── Animated Input Field ─────────────────────────────────────────────────────
function Field({
  label, value, onChangeText, placeholder, keyboardType, delay = 0,
}: {
  label: string; value: string; onChangeText: (t: string) => void;
  placeholder: string; keyboardType?: "default" | "phone-pad"; delay?: number;
}) {
  const [focused, setFocused] = useState(false);
  const border = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 380, delay, useNativeDriver: true }),
      Animated.timing(ty, { toValue: 0, duration: 380, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    Animated.timing(border, { toValue: focused ? 1 : 0, duration: 200, useNativeDriver: false }).start();
  }, [focused]);

  const borderColor = border.interpolate({ inputRange: [0, 1], outputRange: [C.border, C.gold] });

  return (
    <Animated.View style={{ opacity, transform: [{ translateY: ty }], marginBottom: 14 }}>
      <Text style={f.label}>{label}</Text>
      <Animated.View style={[f.wrap, { borderColor }]}>
        {focused && <View style={f.topGlow} />}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={C.textMuted}
          keyboardType={keyboardType ?? "default"}
          autoCapitalize="words"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={f.input}
        />
      </Animated.View>
    </Animated.View>
  );
}
const f = StyleSheet.create({
  label: { fontSize: 11, letterSpacing: 2, color: C.textSecondary, marginBottom: 8, fontWeight: "600" },
  wrap: { borderWidth: 1, borderRadius: 14, backgroundColor: C.surfaceHigh, overflow: "hidden" },
  topGlow: { height: 1, backgroundColor: C.gold, opacity: 0.7 },
  input: { color: C.textPrimary, fontSize: 15, paddingHorizontal: 18, paddingVertical: 16, letterSpacing: 0.2 },
});

// ─── Order Detail Row ─────────────────────────────────────────────────────────
function DetailRow({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={dr.wrap}>
      <View style={dr.iconWrap}>
        <Text style={dr.icon}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={dr.label}>{label}</Text>
        <Text style={dr.value} numberOfLines={2}>{value}</Text>
      </View>
    </View>
  );
}
const dr = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 14 },
  iconWrap: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.border,
    alignItems: "center", justifyContent: "center", marginTop: 2,
  },
  icon: { fontSize: 15 },
  label: { fontSize: 10, color: C.textMuted, letterSpacing: 1.5, fontWeight: "700", marginBottom: 3 },
  value: { fontSize: 14, color: C.textPrimary, letterSpacing: 0.2, lineHeight: 20 },
});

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
  wrap: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  accent: { width: 3, height: 34, borderRadius: 2, backgroundColor: C.gold },
  label: { fontSize: 15, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.3 },
  sub: { fontSize: 11, color: C.textSecondary, marginTop: 2 },
});

// ─── Submit Button ────────────────────────────────────────────────────────────
function SubmitButton({ onPress, loading }: { onPress: () => void; loading: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  const handle = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
    onPress();
  };
  return (
    <Pressable onPress={handle} disabled={loading}>
      <Animated.View style={[sb.wrap, { transform: [{ scale }] }]}>
        <View style={sb.shine} />
        <Text style={sb.text}>{loading ? "PLACING ORDER…" : "CONFIRM ORDER  ✓"}</Text>
      </Animated.View>
    </Pressable>
  );
}
const sb = StyleSheet.create({
  wrap: {
    backgroundColor: C.gold, borderRadius: 16,
    paddingVertical: 18, alignItems: "center",
    position: "relative", overflow: "hidden",
    shadowColor: C.gold, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.32, shadowRadius: 14, elevation: 10, marginBottom: 12,
  },
  shine: {
    position: "absolute", top: 0, left: 0, right: 0,
    height: "50%", backgroundColor: "rgba(255,255,255,0.08)",
  },
  text: { color: "#0A0A0C", fontSize: 14, fontWeight: "800", letterSpacing: 2 },
});

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function ConfirmService() {
  const insets = useSafeAreaInsets();
  const { order } = useLocalSearchParams();
  const orderData: ServiceConfirm | null = order ? JSON.parse(order as string) : null;

  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [loading, setLoading] = useState(false);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-10)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.stagger(100, [
      Animated.parallel([
        Animated.timing(headerOpacity, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(headerY, { toValue: 0, duration: 420, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(cardOpacity, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(cardY, { toValue: 0, duration: 420, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const getAuthHeader = async () => {
    const token = await AsyncStorage.getItem("token");
    return { headers: { Authorization: `Bearer ${token}` } };
  };

  const submit = async () => {
    if (!name.trim()) { Alert.alert("Missing", "Please enter your name."); return; }
    if (!number.trim()) { Alert.alert("Missing", "Please enter your phone number."); return; }

    setLoading(true);
    const data = {
      userName: name,
      userPhone: number,
      enumService: orderData?.enumService,
      serviceSchedule: orderData?.serviceSchedule,
      issue: orderData?.issue,
      currentLocation: orderData?.adress,
      mechanicId: Number(orderData?.mechanicId),
      localDateTime: new Date().toISOString(),
    };

    try {
      const config = await getAuthHeader();
      await axios.post(`${BASE_URL}/serviceorder`, data, config);
      Alert.alert("✓ Order Placed", "Your service request has been submitted.");
      router.replace("/tabs/home");
    } catch (err: any) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        Alert.alert("Session Expired", "Please login again.");
        await AsyncStorage.clear();
        router.replace("/");
        return;
      }
      Alert.alert("Error", JSON.stringify(err.response?.data ?? "Something went wrong"));
    } finally {
      setLoading(false);
    }
  };

  // ── service tier tag color
  const tierColor =
    orderData?.enumService === "High_Service" ? C.gold :
    orderData?.enumService === "Medium_Service" ? "#60A5FA" : C.success;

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
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backIcon}>←</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.headerSub}>YOURSMECH</Text>
          <Text style={s.headerTitle}>Confirm Order</Text>
        </View>
        {/* Step indicator */}
        <View style={s.stepWrap}>
          <View style={[s.stepDot, s.stepDotDone]} />
          <View style={s.stepLine} />
          <View style={[s.stepDot, s.stepDotActive]} />
        </View>
      </Animated.View>

      <View style={s.divider} />

      {/* ── CONTENT ── */}
      <Animated.ScrollView
        style={{ opacity: cardOpacity }}
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── ORDER SUMMARY CARD ── */}
        {orderData && (
          <View style={s.summaryCard}>
            {/* Gold top strip */}
            <View style={s.summaryTopStrip} />

            <View style={s.summaryHeader}>
              <Text style={s.summaryTitle}>✦  Order Summary</Text>
              {/* Service tier badge */}
              <View style={[s.tierBadge, { borderColor: tierColor + "55", backgroundColor: tierColor + "18" }]}>
                <Text style={[s.tierText, { color: tierColor }]}>
                  {orderData.enumService?.replace(/_/g, " ")}
                </Text>
              </View>
            </View>

            <View style={s.summaryDivider} />

            <DetailRow
              icon="🔧"
              label="SERVICE TYPE"
              value={orderData.enumService?.replace(/_/g, " ") ?? "—"}
            />
            <DetailRow
              icon="📅"
              label="SCHEDULE"
              value={orderData.serviceSchedule?.replace(/_/g, " ") ?? "—"}
            />
            <DetailRow
              icon="📝"
              label="ISSUE DESCRIPTION"
              value={orderData.issue || "No description provided"}
            />
            <DetailRow
              icon="📍"
              label="PICKUP LOCATION"
              value={orderData.adress || "—"}
            />
            {orderData.mechanicId > 0 && (
              <DetailRow
                icon="👨‍🔧"
                label="ASSIGNED MECHANIC"
                value={`Mechanic #${orderData.mechanicId}`}
              />
            )}
          </View>
        )}

        <View style={s.spacer} />

        {/* ── CONTACT DETAILS ── */}
        <SectionHeader label="Your Contact Details" sub="So the mechanic can reach you" />

        <Field
          label="FULL NAME"
          value={name}
          onChangeText={setName}
          placeholder="John Doe"
          delay={0}
        />
        <Field
          label="PHONE NUMBER"
          value={number}
          onChangeText={setNumber}
          placeholder="+91 98765 43210"
          keyboardType="phone-pad"
          delay={80}
        />

        <View style={s.spacer} />

        {/* ── DISCLAIMER ── */}
        <View style={s.disclaimer}>
          <Text style={s.disclaimerIcon}>🔒</Text>
          <Text style={s.disclaimerText}>
            Your details are encrypted and only shared with your assigned mechanic.
          </Text>
        </View>

        <View style={s.spacer} />

        {/* ── CTA ── */}
        <SubmitButton onPress={submit} loading={loading} />

        {/* ── GO BACK ── */}
        <Pressable
          onPress={() => router.push("/tabs/services")}
          style={s.ghostBtn}
        >
          <Text style={s.ghostBtnText}>← Go Back</Text>
        </Pressable>
      </Animated.ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 20,
    paddingBottom: 16,
    backgroundColor: C.bg,
    gap: 14,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    borderWidth: 1, borderColor: C.border,
    backgroundColor: C.surfaceHigh,
    alignItems: "center", justifyContent: "center",
  },
  backIcon: { color: C.textPrimary, fontSize: 18, marginTop: -1 },
  headerSub: { fontSize: 11, color: C.textMuted, letterSpacing: 2.5, fontWeight: "700", marginBottom: 2 },
  headerTitle: { fontSize: 22, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.3 },

  // Step indicator (2 dots + line)
  stepWrap: { flexDirection: "row", alignItems: "center", gap: 6, paddingBottom: 4 },
  stepDot: { width: 10, height: 10, borderRadius: 5 },
  stepDotDone: { backgroundColor: C.goldDim },
  stepDotActive: { backgroundColor: C.gold, shadowColor: C.gold, shadowOpacity: 0.7, shadowRadius: 5 },
  stepLine: { width: 20, height: 2, backgroundColor: C.goldDim, borderRadius: 1 },

  divider: { height: 1, backgroundColor: C.border },
  scroll: { paddingHorizontal: 20, paddingTop: 24 },
  spacer: { height: 20 },

  // Summary card
  summaryCard: {
    backgroundColor: C.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.goldDim,
    overflow: "hidden",
  },
  summaryTopStrip: { height: 1, backgroundColor: C.gold, opacity: 0.5 },
  summaryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
    paddingBottom: 0,
  },
  summaryTitle: { fontSize: 12, fontWeight: "800", color: C.gold, letterSpacing: 1.5 },
  tierBadge: {
    borderWidth: 1, borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 4,
  },
  tierText: { fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  summaryDivider: { height: 1, backgroundColor: C.border, marginHorizontal: 16, marginVertical: 14 },

  // Disclaimer
  disclaimer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: C.surfaceHigh,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
  },
  disclaimerIcon: { fontSize: 14, marginTop: 1 },
  disclaimerText: { flex: 1, fontSize: 12, color: C.textMuted, lineHeight: 18, letterSpacing: 0.2 },

  // Ghost button
  ghostBtn: {
    alignItems: "center",
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    backgroundColor: C.surfaceHigh,
  },
  ghostBtnText: { fontSize: 13, color: C.textSecondary, letterSpacing: 0.5, fontWeight: "600" },
});