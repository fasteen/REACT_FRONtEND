import { router } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Types ────────────────────────────────────────────────────────────────────
type Role = "user" | "ai";
interface Message {
  id: string;
  role: Role;
  text: string;
}

// ─── Palette ──────────────────────────────────────────────────────────────────
const C = {
  bg: "#0A0A0C",
  surface: "#111115",
  surfaceHigh: "#18181E",
  border: "#232329",
  gold: "#C9A84C",
  goldDim: "#8A6B2A",
  goldGlow: "rgba(201,168,76,0.12)",
  userBubble: "#1B1608",
  aiBubble: "#141418",
  textPrimary: "#F0EDE6",
  textSecondary: "#6E6B62",
  textMuted: "#3A3835",
  white: "#FFFFFF",
};

// ─── Typing Indicator ─────────────────────────────────────────────────────────
function TypingDots() {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];

  useEffect(() => {
    const animations = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(dot, { toValue: 1, duration: 340, useNativeDriver: true }),
          Animated.timing(dot, { toValue: 0, duration: 340, useNativeDriver: true }),
          Animated.delay((2 - i) * 160),
        ])
      )
    );
    animations.forEach(a => a.start());
    return () => animations.forEach(a => a.stop());
  }, []);

  return (
    <View style={td.row}>
      {dots.map((dot, i) => (
        <Animated.View
          key={i}
          style={[td.dot, { opacity: dot, transform: [{ translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }]}
        />
      ))}
    </View>
  );
}

const td = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 5, paddingVertical: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.gold },
});

// ─── Message Bubble ───────────────────────────────────────────────────────────
function Bubble({ item, index }: { item: Message; index: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;
  const isUser = item.role === "user";

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 320, delay: 40, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 320, delay: 40, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {!isUser && (
        <View style={bs.aiLabel}>
          <View style={bs.orb} />
          <Text style={bs.aiLabelText}>ARIA</Text>
        </View>
      )}
      <View style={[bs.bubble, isUser ? bs.userBubble : bs.aiBubble]}>
        {isUser && <View style={bs.userAccent} />}
        <Text style={[bs.text, isUser ? bs.userText : bs.aiText]}>{item.text}</Text>
      </View>
    </Animated.View>
  );
}

const bs = StyleSheet.create({
  bubble: {
    marginHorizontal: 16,
    marginVertical: 5,
    padding: 14,
    borderRadius: 16,
    maxWidth: "78%",
    position: "relative",
    overflow: "hidden",
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: C.userBubble,
    borderWidth: 1,
    borderColor: C.goldDim,
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    alignSelf: "flex-start",
    backgroundColor: C.aiBubble,
    borderWidth: 1,
    borderColor: C.border,
    borderBottomLeftRadius: 4,
  },
  userAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: C.gold,
    opacity: 0.6,
  },
  text: { fontSize: 15, lineHeight: 22, letterSpacing: 0.1 },
  userText: { color: C.textPrimary },
  aiText: { color: "#D4D1CA" },
  aiLabel: {
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 20,
    marginTop: 10,
    marginBottom: 4,
    gap: 6,
  },
  orb: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.gold,
  },
  aiLabelText: {
    fontSize: 10,
    letterSpacing: 2.5,
    color: C.gold,
    fontWeight: "700",
  },
});

// ─── Send Button ──────────────────────────────────────────────────────────────
function SendButton({ onPress, active }: { onPress: () => void; active: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.88, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1, duration: 120, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <Pressable onPress={handlePress} disabled={!active}>
      <Animated.View style={[sb.btn, active ? sb.active : sb.inactive, { transform: [{ scale }] }]}>
        <Text style={[sb.arrow, active ? sb.arrowActive : sb.arrowInactive]}>↑</Text>
      </Animated.View>
    </Pressable>
  );
}

const sb = StyleSheet.create({
  btn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  active: {
    backgroundColor: C.gold,
    borderColor: C.gold,
    shadowColor: C.gold,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 8,
  },
  inactive: {
    backgroundColor: "transparent",
    borderColor: C.border,
  },
  arrow: { fontSize: 20, fontWeight: "bold", marginTop: -1 },
  arrowActive: { color: "#0A0A0C" },
  arrowInactive: { color: C.textMuted },
});

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function AIChat() {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);
  const headerOpacity = useRef(new Animated.Value(0)).current;
  const headerY = useRef(new Animated.Value(-8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(headerY, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  }, []);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const text = input.trim();
    const userMsg: Message = { id: Date.now().toString(), role: "user", text };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);
    scrollToBottom();

    try {
      const res = await fetch("https://yoursmech-production.up.railway.app/mech/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      const data = await res.json();
      const aiId = (Date.now() + 1).toString();
      let aiText = "";

      setLoading(false);
      setMessages(prev => [...prev, { id: aiId, role: "ai", text: "" }]);

      for (const char of data.response) {
        aiText += char;
        setMessages(prev =>
          prev.map(m => (m.id === aiId ? { ...m, text: aiText } : m))
        );
        scrollToBottom();
        await new Promise(r => setTimeout(r, 15));
      }
    } catch (e) {
      console.log("error detail", (e as Error).message, e);
      setLoading(false);
      const errId = (Date.now() + 2).toString();
      setMessages(prev => [
        ...prev,
        { id: errId, role: "ai", text: "Connection failed. Please try again." },
      ]);
    }
  };

  return (
    <View style={[s.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* HEADER */}
      <Animated.View style={[s.header, { opacity: headerOpacity, transform: [{ translateY: headerY }] }]}>
        <Pressable onPress={() => router.back()} style={s.backBtn}>
          <Text style={s.backIcon}>←</Text>
        </Pressable>

        <View style={s.headerCenter}>
          <View style={s.headerOrbWrap}>
            <View style={s.headerOrbInner} />
          </View>
          <View>
            <Text style={s.headerTitle}>ARIA</Text>
            <Text style={s.headerSub}>AI Assistant · Online</Text>
          </View>
        </View>

        <View style={s.headerRight}>
          <View style={s.statusDot} />
        </View>
      </Animated.View>

      {/* DIVIDER */}
      <View style={s.divider} />

      {/* MESSAGES */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={item => item.id}
          renderItem={({ item, index }) => <Bubble item={item} index={index} />}
          contentContainerStyle={s.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState />}
          ListFooterComponent={
            loading ? (
              <View style={s.typingWrap}>
                <View style={s.typingBubble}>
                  <TypingDots />
                </View>
              </View>
            ) : null
          }
          onContentSizeChange={scrollToBottom}
        />

        {/* INPUT BAR */}
        <View style={[s.inputBar, { paddingBottom: insets.bottom + 8 }]}>
          <View style={s.inputWrap}>
            <TextInput
              ref={inputRef}
              value={input}
              onChangeText={setInput}
              placeholder="Ask anything…"
              placeholderTextColor={C.textMuted}
              style={s.input}
              multiline
              maxLength={2000}
              onSubmitEditing={sendMessage}
              returnKeyType="send"
              blurOnSubmit
            />
            <SendButton onPress={sendMessage} active={!!input.trim() && !loading} />
          </View>
          <Text style={s.disclaimer}>Powered by ARIA · End-to-end encrypted</Text>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────
function EmptyState() {
  const opacity = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: 700, delay: 300, useNativeDriver: true }).start();
  }, []);

  const chips = ["Explain quantum computing", "Write a poem", "Plan my week", "Debug my code"];

  return (
    <Animated.View style={[es.wrap, { opacity }]}>
      <View style={es.glyph}>
        <View style={es.glyphInner}>
          <Text style={es.glyphText}>✦</Text>
        </View>
      </View>
      <Text style={es.heading}>How can I help?</Text>
      <Text style={es.sub}>Ask me anything. I'm here to assist.</Text>
      <View style={es.chips}>
        {chips.map(chip => (
          <View key={chip} style={es.chip}>
            <Text style={es.chipText}>{chip}</Text>
          </View>
        ))}
      </View>
    </Animated.View>
  );
}

const es = StyleSheet.create({
  wrap: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, paddingTop: 60 },
  glyph: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: C.goldDim,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    backgroundColor: C.goldGlow,
  },
  glyphInner: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: C.gold,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(201,168,76,0.06)",
  },
  glyphText: { fontSize: 20, color: C.gold },
  heading: { fontSize: 22, fontWeight: "700", color: C.textPrimary, letterSpacing: 0.3, marginBottom: 8 },
  sub: { fontSize: 14, color: C.textSecondary, textAlign: "center", lineHeight: 20, marginBottom: 28 },
  chips: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: C.surfaceHigh,
  },
  chipText: { fontSize: 12, color: C.textSecondary, letterSpacing: 0.2 },
});

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: C.bg,
  },

  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.surfaceHigh,
  },

  backIcon: { color: C.textPrimary, fontSize: 18, marginTop: -1 },

  headerCenter: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    marginLeft: 12,
    gap: 10,
  },

  headerOrbWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.goldDim,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.goldGlow,
  },

  headerOrbInner: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.gold,
    opacity: 0.9,
  },

  headerTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: C.textPrimary,
    letterSpacing: 3,
  },

  headerSub: { fontSize: 11, color: C.textSecondary, letterSpacing: 0.3, marginTop: 1 },

  headerRight: { alignItems: "center", justifyContent: "center", width: 38 },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#3EBD7A",
    shadowColor: "#3EBD7A",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },

  divider: { height: 1, backgroundColor: C.border },

  list: { flexGrow: 1, paddingTop: 12, paddingBottom: 8 },

  typingWrap: { paddingHorizontal: 16, paddingVertical: 6 },

  typingBubble: {
    alignSelf: "flex-start",
    backgroundColor: C.aiBubble,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    borderBottomLeftRadius: 4,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },

  inputBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: C.bg,
    borderTopWidth: 1,
    borderColor: C.border,
  },

  inputWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    backgroundColor: C.surfaceHigh,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 24,
    paddingLeft: 18,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },

  input: {
    flex: 1,
    fontSize: 15,
    color: C.textPrimary,
    letterSpacing: 0.1,
    maxHeight: 120,
    paddingTop: 6,
    paddingBottom: 6,
  },

  disclaimer: {
    textAlign: "center",
    fontSize: 10,
    color: C.textMuted,
    letterSpacing: 0.4,
    marginTop: 8,
    marginBottom: 4,
  },
});