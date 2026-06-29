import AsyncStorage from "@react-native-async-storage/async-storage";
import axios, { AxiosError } from "axios";
import { router } from "expo-router";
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

// ─── Palette (matches AIChat screen) ─────────────────────────────────────────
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
};

const BASE_URL = "http://192.168.1.5:8080/auth";

// ─── Animated Field ───────────────────────────────────────────────────────────
function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secure,
  delay = 0,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder: string;
  secure?: boolean;
  delay?: number;
}) {
  const [focused, setFocused] = useState(false);
  const border = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(16)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 400, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    Animated.timing(border, {
      toValue: focused ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [focused]);

  const borderColor = border.interpolate({
    inputRange: [0, 1],
    outputRange: [C.border, C.gold],
  });

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }], marginBottom: 16 }}>
      <Text style={f.label}>{label}</Text>
      <Animated.View style={[f.wrap, { borderColor }]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={C.textMuted}
          secureTextEntry={secure}
          autoCapitalize="none"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={f.input}
        />
        {focused && <View style={f.glow} />}
      </Animated.View>
    </Animated.View>
  );
}

const f = StyleSheet.create({
  label: {
    fontSize: 11,
    letterSpacing: 2,
    color: C.textSecondary,
    marginBottom: 8,
    fontWeight: "600",
  },
  wrap: {
    borderWidth: 1,
    borderRadius: 14,
    backgroundColor: C.surfaceHigh,
    overflow: "hidden",
    position: "relative",
  },
  input: {
    color: C.textPrimary,
    fontSize: 15,
    paddingHorizontal: 18,
    paddingVertical: 16,
    letterSpacing: 0.2,
  },
  glow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: C.gold,
    opacity: 0.7,
  },
});

// ─── Primary Button ───────────────────────────────────────────────────────────
function GoldButton({ title, onPress }: { title: string; onPress: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;

  const handle = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.96, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <Pressable onPress={handle}>
      <Animated.View style={[btn.wrap, { transform: [{ scale }] }]}>
        <View style={btn.shine} />
        <Text style={btn.text}>{title}</Text>
      </Animated.View>
    </Pressable>
  );
}

const btn = StyleSheet.create({
  wrap: {
    backgroundColor: C.gold,
    borderRadius: 14,
    paddingVertical: 17,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    overflow: "hidden",
    shadowColor: C.gold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 10,
  },
  shine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "50%",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  text: {
    color: "#0A0A0C",
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 2,
  },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function Home() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLogin, setIsLogin] = useState(false);
  const [loading, setLoading] = useState(false);

  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoY = useRef(new Animated.Value(-20)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const cardY = useRef(new Animated.Value(24)).current;
  const tabAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const checkLogin = async () => {
      const token = await AsyncStorage.getItem("token");
      if (token) router.replace("/tabs/home");
    };
    checkLogin();

    Animated.stagger(120, [
      Animated.parallel([
        Animated.timing(logoOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(logoY, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(cardOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(cardY, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  // Animate tab indicator
  useEffect(() => {
    Animated.timing(tabAnim, {
      toValue: isLogin ? 1 : 0,
      duration: 260,
      useNativeDriver: false,
    }).start();
  }, [isLogin]);

  const tabIndicatorLeft = tabAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["2%", "50%"],
  });

  const submit = async () => {
    if (loading) return;
    setLoading(true);
    try {
      isLogin ? await loginUser() : await registerUser();
    } finally {
      setLoading(false);
    }
  };

  const loginUser = async () => {
    if (!email || !password) {
      Alert.alert("Missing fields", "Please enter your email and password.");
      return;
    }
    try {
      const res = await axios.post(`${BASE_URL}/login`, { email, password });
      if (res.status === 200) {
        await AsyncStorage.setItem("token", res.data.token);
        router.replace("/tabs/home");
      }
    } catch (error) {
      const err = error as AxiosError;
      Alert.alert("Login failed", err.response ? String(err.response.data) : "Server error, please try again.");
    }
    setEmail("");
    setPassword("");
  };

  const registerUser = async () => {
    if (!name || !email || !password) {
      Alert.alert("Missing fields", "Please fill in all fields.");
      return;
    }
    try {
      await axios.post(`${BASE_URL}/register-user`, { name, email, password });
      Alert.alert("Success", "Account created. You can now sign in.");
      setIsLogin(true);
    } catch {
      Alert.alert("Registration failed", "Please try again.");
    }
    setName("");
    setEmail("");
    setPassword("");
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.bg }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <ScrollView
        contentContainerStyle={[s.scroll, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── LOGO ── */}
        <Animated.View style={[s.logoWrap, { opacity: logoOpacity, transform: [{ translateY: logoY }] }]}>
          <View style={s.orbRing}>
            <View style={s.orbCore}>
              <Text style={s.orbGlyph}>✦</Text>
            </View>
          </View>
          <Text style={s.wordmark}>YOURSMECH</Text>
          <Text style={s.tagline}>Your personal AI-powered workspace</Text>
        </Animated.View>

        {/* ── CARD ── */}
        <Animated.View style={[s.card, { opacity: cardOpacity, transform: [{ translateY: cardY }] }]}>
          {/* Tab toggle */}
          <View style={s.tabBar}>
            <Animated.View style={[s.tabIndicator, { left: tabIndicatorLeft }]} />
            <Pressable style={s.tab} onPress={() => setIsLogin(false)}>
              <Text style={[s.tabText, !isLogin && s.tabTextActive]}>REGISTER</Text>
            </Pressable>
            <Pressable style={s.tab} onPress={() => setIsLogin(true)}>
              <Text style={[s.tabText, isLogin && s.tabTextActive]}>SIGN IN</Text>
            </Pressable>
          </View>

          <View style={s.fields}>
            {!isLogin && (
              <Field label="FULL NAME" value={name} onChangeText={setName} placeholder="John Doe" delay={0} />
            )}
            <Field label="EMAIL ADDRESS" value={email} onChangeText={setEmail} placeholder="you@example.com" delay={60} />
            <Field label="PASSWORD" value={password} onChangeText={setPassword} placeholder="••••••••" secure delay={120} />
          </View>

          <GoldButton title={loading ? "PLEASE WAIT…" : isLogin ? "SIGN IN" : "CREATE ACCOUNT"} onPress={submit} />

          {isLogin && (
            <Pressable style={s.forgotWrap}>
              <Text style={s.forgot}>Forgot password?</Text>
            </Pressable>
          )}
        </Animated.View>

        {/* ── FOOTER ── */}
        <Text style={s.footer}>
          By continuing you agree to our{" "}
          <Text style={s.footerLink}>Terms</Text>
          {" & "}
          <Text style={s.footerLink}>Privacy Policy</Text>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    backgroundColor: C.bg,
  },

  // Logo
  logoWrap: { alignItems: "center", marginBottom: 36 },
  orbRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: C.goldDim,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.goldGlow,
    marginBottom: 18,
    shadowColor: C.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  orbCore: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    borderColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(201,168,76,0.07)",
  },
  orbGlyph: { fontSize: 22, color: C.gold },
  wordmark: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 5,
    color: C.textPrimary,
    marginBottom: 6,
  },
  tagline: { fontSize: 13, color: C.textSecondary, letterSpacing: 0.3 },

  // Card
  card: {
    backgroundColor: C.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: C.border,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 12,
  },

  // Tabs
  tabBar: {
    flexDirection: "row",
    backgroundColor: C.surfaceHigh,
    borderRadius: 12,
    padding: 4,
    marginBottom: 28,
    position: "relative",
    overflow: "hidden",
  },
  tabIndicator: {
    position: "absolute",
    top: 4,
    width: "48%",
    bottom: 4,
    backgroundColor: C.goldGlow,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.goldDim,
  },
  tab: { flex: 1, paddingVertical: 11, alignItems: "center" },
  tabText: { fontSize: 11, fontWeight: "700", letterSpacing: 2, color: C.textMuted },
  tabTextActive: { color: C.gold },

  fields: { marginBottom: 8 },

  forgotWrap: { alignItems: "center", marginTop: 16 },
  forgot: { fontSize: 13, color: C.textSecondary, letterSpacing: 0.3 },

  // Footer
  footer: {
    textAlign: "center",
    marginTop: 24,
    fontSize: 12,
    color: C.textMuted,
    lineHeight: 18,
    letterSpacing: 0.2,
  },
  footerLink: { color: C.goldDim },
});