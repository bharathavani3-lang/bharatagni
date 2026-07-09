// ─────────────────────────────────────────────
//  BharatAgni – Agni AI Assistant Screen (Claude AI Highway companion)
// ─────────────────────────────────────────────

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  Animated, KeyboardAvoidingView, Platform, ScrollView,
  ActivityIndicator, TextInput, StatusBar
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows } from '../../theme';
import { askAgni, QUICK_PROMPTS } from '../../services/agni';

export default function AgniAIScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);

  const [messages, setMessages] = useState([{
    id: '0', role: 'ai',
    text: '🙏 Namaste ji! I am Agni AI, your BharatAgni highway companion.\n\nHow can I help you today?',
  }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const historyRef = useRef([]);

  const send = useCallback(async (text) => {
    const msg = text.trim();
    if (!msg || loading) return;
    setInput('');
    const uid = Date.now().toString();
    setMessages(prev => [...prev, { id: uid, role: 'user', text: msg }]);
    historyRef.current.push({ role: 'user', content: msg });
    setLoading(true);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const reply = await askAgni(msg, historyRef.current.slice(-10), { highway: 'NH-44' });
      historyRef.current.push({ role: 'assistant', content: reply });
      setMessages(prev => [...prev, { id: uid + 'r', role: 'ai', text: reply }]);
    } catch {
      setMessages(prev => [...prev, { id: uid + 'e', role: 'ai', text: '⚠️ I am temporarily offline, ji. Try again in a brief moment!' }]);
    } finally {
      setLoading(false);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
    }
  }, [loading]);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" />

      <LinearGradient colors={Colors.gradSaffron} style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold' }}>←</Text>
        </TouchableOpacity>
        <View style={styles.avatar}><Text style={{ fontSize: 26 }}>🔥</Text></View>
        <View>
          <Text style={styles.title}>Agni AI</Text>
          <Text style={styles.subTitle}>Claude AI Highway Companion</Text>
        </View>
      </LinearGradient>

      {/* Quick Prompt Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={{ gap: 7, paddingHorizontal: 14, paddingVertical: 8 }}>
        {QUICK_PROMPTS.map(q => (
          <TouchableOpacity key={q.label} style={styles.qChip} onPress={() => send(q.text)}>
            <Text style={styles.qChipText}>{q.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Message List */}
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={m => m.id}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 12, gap: 9 }}
        renderItem={({ item }) => (
          <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.aiBubble]}>
            <LinearGradient
              colors={item.role === 'user' ? Colors.gradSaffron : [Colors.white, Colors.white]}
              style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.aiBubble]}
            >
              <Text style={[styles.bubbleText, item.role === 'user' && { color: Colors.white }]}>
                {item.text}
              </Text>
            </LinearGradient>
          </View>
        )}
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
      />

      {loading && (
        <View style={styles.typingRow}>
          <View style={styles.aiBubble}>
            <ActivityIndicator size="small" color={Colors.saffron} />
          </View>
        </View>
      )}

      {/* Chat input footer */}
      <View style={[styles.chatBar, { paddingBottom: insets.bottom + 8 }]}>
        <TextInput
          style={styles.chatInput}
          value={input}
          onChangeText={setInput}
          placeholder="Ask Agni anything…"
          placeholderTextColor={Colors.muted}
          onSubmitEditing={() => send(input)}
          returnKeyType="send"
          multiline
        />
        <TouchableOpacity onPress={() => send(input)}>
          <LinearGradient colors={Colors.gradSaffron} style={styles.sendBtn}>
            <Text style={{ color: Colors.white, fontSize: 16 }}>→</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: Spacing.lg },
  backBtn: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 8, width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,255,255,0.3)' },
  title: { fontFamily: Typography.displayBold, fontSize: 16, color: Colors.white, fontWeight: '800' },
  subTitle: { fontFamily: Typography.body, fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  chipsScroll: { flexGrow: 0 },
  qChip: { backgroundColor: 'rgba(255,96,0,0.08)', borderWidth: 1.5, borderColor: 'rgba(255,96,0,0.2)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  qChipText: { fontSize: 11, color: Colors.saffronDark, fontFamily: Typography.bodyBold },
  bubble: { maxWidth: '86%', padding: 10, borderRadius: 14 },
  aiBubble: { backgroundColor: Colors.white, borderBottomLeftRadius: 3, alignSelf: 'flex-start', ...Shadows.card },
  userBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 3 },
  bubbleText: { fontFamily: Typography.body, fontSize: 13, color: Colors.dark, lineHeight: 19 },
  typingRow: { paddingHorizontal: 12, paddingBottom: 6 },
  chatBar: { flexDirection: 'row', gap: 8, padding: Spacing.md, borderTopWidth: 2, borderColor: Colors.border, backgroundColor: Colors.white, alignItems: 'flex-end' },
  chatInput: { flex: 1, borderWidth: 2, borderColor: 'rgba(255,96,0,0.18)', borderRadius: 50, paddingHorizontal: 14, paddingVertical: 9, fontSize: 13, fontFamily: Typography.body, color: Colors.dark, backgroundColor: Colors.offWhite, maxHeight: 100 },
  sendBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
