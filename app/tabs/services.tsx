import * as Location from "expo-location";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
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
  goldGlowStrong: "rgba(201,168,76,0.18)",
  textPrimary: "#F0EDE6",
  textSecondary: "#6E6B62",
  textMuted: "#3A3835",
  error: "#E05C5C",
};

// ─── Enums ────────────────────────────────────────────────────────────────────
export enum ServiceType {
  Base_Service   = "Base_Service",
  Medium_Service = "Medium_Service",
  High_Service   = "High_Service",
}

export enum ServiceSchedule {
  Soon_As_Possible   = "Soon_As_Possible",
  Schedule_For_Later = "Schedule_For_Later",
}

const BASE_URL = "http://192.168.1.5:8080/service";

// ─── Section Label ────────────────────────────────────────────────────────────
function SectionLabel({ step, label, sub }: { step: string; label: string; sub?: string }) {
  return (
    <View style={sl.wrap}>
      <View style={sl.stepBadge}>
        <Text style={sl.stepText}>{step}</Text>
      </View>
      <View>
        <Text style={sl.label}>{label}</Text>
        {sub && <Text style={sl.sub}>{sub}</Text>}
      </View>
    </View>
  );
}
const sl = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 14, marginTop: 8 },
  stepBadge: {
    width: 28, height: 28, borderRadius: 14,
    borderWidth: 1, borderColor: C.goldDim,
    backgroundColor: C.goldGlow,
    alignItems: "center", justifyContent: "center",
  },
  stepText: { fontSize: 12, fontWeight: "800", color: C.gold },
  label: { fontSize: 15, fontWeight: "800", color: C.textPrimary, letterSpacing: 0.3 },
  sub: { fontSize: 11, color: C.textSecondary, marginTop: 2, letterSpacing: 0.2 },
});

// ─── Schedule Option ──────────────────────────────────────────────────────────
function ScheduleOption({
  icon, title, sub, selected, onPress, delay,
}: {
  icon: string; title: string; sub: string;
  selected: boolean; onPress: () => void; delay?: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const tx = useRef(new Animated.Value(16)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 380, delay: delay ?? 0, useNativeDriver: true }),
      Animated.timing(tx, { toValue: 0, duration: 380, delay: delay ?? 0, useNativeDriver: true }),
    ]).start();
  }, []);

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.97, duration: 70, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <Animated.View style={{ opacity, transform: [{ translateY: tx }, { scale }] }}>
      <Pressable
        onPress={handlePress}
        style={[so.wrap, selected && so.wrapActive]}
      >
        {selected && <View style={so.topLine} />}
        <View style={so.iconWrap}>
          <Text style={so.icon}>{icon}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[so.title, selected && so.titleActive]}>{title}</Text>
          <Text style={so.sub}>{sub}</Text>
        </View>
        <View style={[so.radio, selected && so.radioActive]}>
          {selected && <View style={so.radioDot} />}
        </View>
      </Pressable>
    </Animated.View>
  );
}
const so = StyleSheet.create({
  wrap: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: C.surface, borderRadius: 16,
    borderWidth: 1, borderColor: C.border,
    padding: 16, marginBottom: 10, overflow: "hidden",
    position: "relative",
  },
  wrapActive: {
    borderColor: C.goldDim, backgroundColor: C.goldGlow,
  },
  topLine: {
    position: "absolute", top: 0, left: 0, right: 0,
    height: 1, backgroundColor: C.gold, opacity: 0.6,
  },
  iconWrap: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.border,
    alignItems: "center", justifyContent: "center",
  },
  icon: { fontSize: 20 },
  title: { fontSize: 14, fontWeight: "700", color: C.textSecondary, letterSpacing: 0.2 },
  titleActive: { color: C.textPrimary },
  sub: { fontSize: 12, color: C.textMuted, marginTop: 2, letterSpacing: 0.2 },
  radio: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: C.border,
    alignItems: "center", justifyContent: "center",
  },
  radioActive: { borderColor: C.gold },
  radioDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.gold },
});

// ─── Service Tier Card ────────────────────────────────────────────────────────
const SERVICE_TIERS: {
  type: ServiceType; icon: string; title: string; desc: string; tag: string;
}[] = [
  {
    type: ServiceType.Base_Service,
    icon: "🔧", title: "Base Service",
    desc: "Oil change, filter check, basic inspection",
    tag: "Essential",
  },
  {
    type: ServiceType.Medium_Service,
    icon: "⚙️", title: "Medium Service",
    desc: "Full tune-up, brake check, fluid top-up",
    tag: "Popular",
  },
  {
    type: ServiceType.High_Service,
    icon: "🏎️", title: "High Service",
    desc: "Comprehensive overhaul, diagnostics, parts",
    tag: "Premium",
  },
];

function TierCard({
  tier, selected, onPress, delay,
}: {
  tier: typeof SERVICE_TIERS[0];
  selected: boolean; onPress: () => void; delay?: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const tx = useRef(new Animated.Value(16)).current;
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 380, delay: delay ?? 0, useNativeDriver: true }),
      Animated.timing(tx, { toValue: 0, duration: 380, delay: delay ?? 0, useNativeDriver: true }),
    ]).start();
  }, []);

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.97, duration: 70, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <Animated.View style={{ opacity, transform: [{ translateY: tx }, { scale }] }}>
      <Pressable onPress={handlePress} style={[tc.wrap, selected && tc.wrapActive]}>
        {selected && <View style={tc.topLine} />}
        {/* Left accent */}
        <View style={[tc.leftAccent, selected && tc.leftAccentActive]} />
        <View style={tc.body}>
          <View style={tc.row}>
            <View style={[tc.iconWrap, selected && tc.iconWrapActive]}>
              <Text style={tc.icon}>{tier.icon}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[tc.title, selected && tc.titleActive]}>{tier.title}</Text>
              <Text style={tc.desc}>{tier.desc}</Text>
            </View>
            <View style={[tc.tag, selected && tc.tagActive]}>
              <Text style={[tc.tagText, selected && tc.tagTextActive]}>{tier.tag}</Text>
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}
const tc = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    backgroundColor: C.surface, borderRadius: 16,
    borderWidth: 1, borderColor: C.border,
    marginBottom: 10, overflow: "hidden",
  },
  wrapActive: { borderColor: C.goldDim, backgroundColor: C.goldGlow },
  topLine: {
    position: "absolute", top: 0, left: 0, right: 0,
    height: 1, backgroundColor: C.gold, opacity: 0.6, zIndex: 1,
  },
  leftAccent: { width: 3, backgroundColor: C.border },
  leftAccentActive: { backgroundColor: C.gold },
  body: { flex: 1, padding: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconWrap: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: C.surfaceHigh, borderWidth: 1, borderColor: C.border,
    alignItems: "center", justifyContent: "center",
  },
  iconWrapActive: { borderColor: C.goldDim, backgroundColor: "rgba(201,168,76,0.08)" },
  icon: { fontSize: 20 },
  title: { fontSize: 14, fontWeight: "800", color: C.textSecondary, letterSpacing: 0.2 },
  titleActive: { color: C.textPrimary },
  desc: { fontSize: 11, color: C.textMuted, marginTop: 3, letterSpacing: 0.2, lineHeight: 16 },
  tag: {
    borderWidth: 1, borderColor: C.border,
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4,
    backgroundColor: C.surfaceHigh,
  },
  tagActive: { borderColor: C.goldDim, backgroundColor: C.goldGlow },
  tagText: { fontSize: 10, fontWeight: "700", color: C.textMuted, letterSpacing: 0.5 },
  tagTextActive: { color: C.gold },
});

// ─── Continue Button ──────────────────────────────────────────────────────────
function ContinueButton({ onPress, loading }: { onPress: () => void; loading: boolean }) {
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
      <Animated.View style={[cb.wrap, { transform: [{ scale }] }]}>
        <View style={cb.shine} />
        <Text style={cb.text}>{loading ? "FETCHING LOCATION…" : "CONTINUE  →"}</Text>
      </Animated.View>
    </Pressable>
  );
}
const cb = StyleSheet.create({
  wrap: {
    backgroundColor: C.gold, borderRadius: 16,
    paddingVertical: 18, alignItems: "center",
    position: "relative", overflow: "hidden",
    shadowColor: C.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.32, shadowRadius: 14, elevation: 10,
    marginTop: 8, marginBottom: 24,
  },
  shine: {
    position: "absolute", top: 0, left: 0, right: 0,
    height: "50%", backgroundColor: "rgba(255,255,255,0.08)",
  },
  text: { color: "#0A0A0C", fontSize: 14, fontWeight: "800", letterSpacing: 2.5 },
});

// ─── Main ─────────────────────────────────────────────────────────────────────
export default function Service() {
  const insets = useSafeAreaInsets();
  const { mechanicId } = useLocalSearchParams();
  const isGlobal = !mechanicId || mechanicId === "0";

  const [enumService, setEnumService] = useState<ServiceType | null>(null);
  const [serviceSchedule, setServiceSchedule] = useState<ServiceSchedule | null>(null);
  const [issue, setIssue] = useState("");
  const [loading, setLoading] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);

  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-10)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.timing(headerY, { toValue: 0, duration: 450, useNativeDriver: true }),
    ]).start();
  }, []);

  const getLocation = async () => {
    if (!enumService) { Alert.alert("Missing", "Please select a service type."); return; }
    if (!serviceSchedule) { Alert.alert("Missing", "Please select a schedule."); return; }
    if (!issue.trim()) { Alert.alert("Missing", "Please describe your issue."); return; }

    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") { Alert.alert("Permission denied"); setLoading(false); return; }

      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude, longitude } = loc.coords;
      const addressResponse = await Location.reverseGeocodeAsync({ latitude, longitude });

      const a = addressResponse[0];
      const fullAddress = [a.name, a.street, a.streetNumber, a.district, a.city, a.region]
        .filter(Boolean).join(", ");

      router.push({
        pathname: "/confirmService",
        params: {
          order: JSON.stringify({
            enumService,
            serviceSchedule,
            issue,
            adress: fullAddress,
            mechanicId: isGlobal ? 0 : Number(mechanicId),
          }),
        },
      });
    } catch {
      Alert.alert("Error", "Could not get your location. Please try again.");
    } finally {
      setLoading(false);
    }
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
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backIcon}>←</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.headerSub}>YOURSMECH</Text>
          <Text style={s.headerTitle}>Book a Service</Text>
        </View>
        {!isGlobal && (
          <View style={s.mechBadge}>
            <View style={s.mechDot} />
            <Text style={s.mechText}>Mechanic #{mechanicId}</Text>
          </View>
        )}
      </Animated.View>

      <View style={s.divider} />

      {/* ── CONTENT ── */}
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── STEP 1: SCHEDULE ── */}
        <SectionLabel step="1" label="When do you need it?" sub="Choose your preferred time" />
        <ScheduleOption
          icon="⚡"
          title="Soon As Possible"
          sub="Mechanic dispatched immediately"
          selected={serviceSchedule === ServiceSchedule.Soon_As_Possible}
          onPress={() => setServiceSchedule(ServiceSchedule.Soon_As_Possible)}
          delay={60}
        />
        <ScheduleOption
          icon="📅"
          title="Schedule For Later"
          sub="Pick a time that suits you"
          selected={serviceSchedule === ServiceSchedule.Schedule_For_Later}
          onPress={() => setServiceSchedule(ServiceSchedule.Schedule_For_Later)}
          delay={120}
        />

        <View style={s.spacer} />

        {/* ── STEP 2: SERVICE TYPE ── */}
        <SectionLabel step="2" label="Select Service Tier" sub="Choose the level of service required" />
        {SERVICE_TIERS.map((tier, i) => (
          <TierCard
            key={tier.type}
            tier={tier}
            selected={enumService === tier.type}
            onPress={() => setEnumService(tier.type)}
            delay={80 + i * 70}
          />
        ))}

        <View style={s.spacer} />

        {/* ── STEP 3: ISSUE ── */}
        <SectionLabel step="3" label="Describe the Issue" sub="The more detail, the better" />
        <Animated.View style={[s.inputWrap, inputFocused && s.inputWrapFocused]}>
          {inputFocused && <View style={s.inputTopLine} />}
          <TextInput
            value={issue}
            onChangeText={setIssue}
            placeholder="e.g. Engine makes rattling noise on startup…"
            placeholderTextColor={C.textMuted}
            style={s.input}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
          />
          <Text style={s.charCount}>{issue.length} / 500</Text>
        </Animated.View>

        <View style={s.spacer} />

        {/* ── SUMMARY STRIP ── */}
        {(enumService || serviceSchedule) && (
          <View style={s.summary}>
            <Text style={s.summaryTitle}>✦  Summary</Text>
            <View style={s.summaryDivider} />
            {serviceSchedule && (
              <SummaryRow
                label="Schedule"
                value={serviceSchedule === ServiceSchedule.Soon_As_Possible ? "⚡ ASAP" : "📅 Later"}
              />
            )}
            {enumService && (
              <SummaryRow label="Service" value={enumService.replace(/_/g, " ")} />
            )}
            {!isGlobal && (
              <SummaryRow label="Mechanic" value={`#${mechanicId}`} />
            )}
          </View>
        )}

        {/* ── CTA ── */}
        <ContinueButton onPress={getLocation} loading={loading} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={sr.wrap}>
      <Text style={sr.label}>{label}</Text>
      <Text style={sr.value}>{value}</Text>
    </View>
  );
}
const sr = StyleSheet.create({
  wrap: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8 },
  label: { fontSize: 12, color: C.textSecondary, letterSpacing: 0.3 },
  value: { fontSize: 12, fontWeight: "700", color: C.textPrimary, letterSpacing: 0.3 },
});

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
  mechBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderWidth: 1, borderColor: C.goldDim,
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
    backgroundColor: C.goldGlow,
  },
  mechDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.gold },
  mechText: { fontSize: 11, color: C.gold, fontWeight: "700", letterSpacing: 0.5 },
  divider: { height: 1, backgroundColor: C.border },
  scroll: { paddingHorizontal: 20, paddingTop: 24 },
  spacer: { height: 20 },

  inputWrap: {
    backgroundColor: C.surface,
    borderRadius: 16, borderWidth: 1,
    borderColor: C.border, overflow: "hidden",
  },
  inputWrapFocused: { borderColor: C.goldDim },
  inputTopLine: {
    height: 1, backgroundColor: C.gold, opacity: 0.7,
  },
  input: {
    color: C.textPrimary,
    fontSize: 14,
    padding: 16,
    minHeight: 110,
    letterSpacing: 0.2,
    lineHeight: 22,
  },
  charCount: {
    textAlign: "right",
    fontSize: 10,
    color: C.textMuted,
    paddingHorizontal: 16,
    paddingBottom: 10,
    letterSpacing: 0.3,
  },

  summary: {
    backgroundColor: C.surface,
    borderRadius: 16, borderWidth: 1,
    borderColor: C.goldDim,
    padding: 16,
    marginBottom: 8,
    overflow: "hidden",
  },
  summaryTitle: { fontSize: 12, fontWeight: "800", color: C.gold, letterSpacing: 1.5 },
  summaryDivider: { height: 1, backgroundColor: C.border, marginVertical: 10 },
});