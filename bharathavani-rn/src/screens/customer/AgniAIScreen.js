// ─────────────────────────────────────────────
//  BharatAgni – Agni AI Assistant Screen (Claude AI Highway companion)
// ─────────────────────────────────────────────

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, FlatList,
  Animated, KeyboardAvoidingView, Platform, ScrollView,
  ActivityIndicator, TextInput, StatusBar, Alert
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
  const [isListening, setIsListening] = useState(false);
  const [listeningText, setListeningText] = useState('Listening...');
  const voicePulse = useRef(new Animated.Value(1)).current;
  const historyRef = useRef([]);

  // Voice Pulse Animation
  useEffect(() => {
    let anim = null;
    if (isListening) {
      anim = Animated.loop(
        Animated.sequence([
          Animated.timing(voicePulse, { toValue: 1.4, duration: 600, useNativeDriver: true }),
          Animated.timing(voicePulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      anim.start();
    } else {
      voicePulse.setValue(1);
    }
    return () => anim && anim.stop();
  }, [isListening]);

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

  const handleVoiceInput = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }

    setIsListening(true);
    setListeningText('Listening...');

    // Simulate voice recognition progress
    setTimeout(() => {
      setListeningText('Processing speech...');
      setTimeout(() => {
        setIsListening(false);
        const speechOptions = [
          'Where is the nearest mechanic?',
          'What is the first aid for a tyre puncture?',
          'Tell me about highway traffic on NH-44',
          'Where can I find EV charging stations nearby?'
        ];
        const randomSpeech = speechOptions[Math.floor(Math.random() * speechOptions.length)];
        send(randomSpeech);
      }, 1200);
    }, 2000);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, paddingTop: insets.top, backgroundColor: Colors.offWhite }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <LinearGradient colors={Colors.gradSaffron} style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={{ color: '#fff', fontSize: 18, fontWeight: 'bold' }}>←</Text>
        </TouchableOpacity>
        <View style={styles.avatar}><Text style={{ fontSize: 26 }}>🔥</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Agni AI</Text>
          <Text style={styles.subTitle}>Claude AI Highway Companion</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Home')} style={styles.homeBtn}>
          <Text style={{ color: '#fff', fontSize: 13, fontWeight: '900' }}>🏠 HOME</Text>
        </TouchableOpacity>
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

      {/* Voice Listening Overlay */}
      {isListening && (
        <View style={styles.voiceOverlay}>
          <Animated.View style={[styles.voiceWave, { transform: [{ scale: voicePulse }] }]} />
          <View style={styles.micCircle}>
            <Text style={{ fontSize: 28, color: '#FFF' }}>🎙️</Text>
          </View>
          <Text style={styles.voiceOverlayText}>{listeningText}</Text>
          <TouchableOpacity style={styles.voiceCancelBtn} onPress={() => setIsListening(false)}>
            <Text style={styles.voiceCancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Chat input footer */}
      <View style={[styles.chatBar, { paddingBottom: insets.bottom + 8 }]}>
        <TouchableOpacity style={styles.micBtn} onPress={handleVoiceInput}>
          <Text style={{ fontSize: 18 }}>🎙️</Text>
        </TouchableOpacity>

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
  homeBtn: { backgroundColor: 'rgba(0,0,0,0.15)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  chipsScroll: { flexGrow: 0 },
  qChip: { backgroundColor: 'rgba(255,96,0,0.08)', borderWidth: 1.5, borderColor: 'rgba(255,96,0,0.2)', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  qChipText: { fontSize: 11, color: Colors.saffronDark, fontFamily: Typography.bodyBold },
  bubble: { maxWidth: '86%', padding: 10, borderRadius: 14 },
  aiBubble: { backgroundColor: Colors.white, borderBottomLeftRadius: 3, alignSelf: 'flex-start', ...Shadows.card },
  userBubble: { alignSelf: 'flex-end', borderBottomRightRadius: 3 },
  bubbleText: { fontFamily: Typography.body, fontSize: 13, color: Colors.dark, lineHeight: 19 },
  typingRow: { paddingHorizontal: 12, paddingBottom: 6 },
  chatBar: { flexDirection: 'row', gap: 8, padding: Spacing.md, borderTopWidth: 2, borderColor: Colors.border, backgroundColor: Colors.white, alignItems: 'flex-end' },
  micBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: Colors.offWhite, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', marginBottom: 1 },
  chatInput: { flex: 1, borderWidth: 2, borderColor: 'rgba(255,96,0,0.18)', borderRadius: 50, paddingHorizontal: 14, paddingVertical: 9, fontSize: 13, fontFamily: Typography.body, color: Colors.dark, backgroundColor: Colors.offWhite, maxHeight: 100 },
  sendBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  
  // Voice overlay styles
  voiceOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  voiceWave: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255,96,0,0.3)',
  },
  micCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.saffron,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.saffron,
  },
  voiceOverlayText: {
    fontFamily: Typography.bodyBold,
    fontSize: 16,
    color: '#FFF',
    marginTop: 24,
    textAlign: 'center',
  },
  voiceCancelBtn: {
    marginTop: 32,
    borderWidth: 1.5,
    borderColor: '#FFF',
    borderRadius: 20,
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  voiceCancelText: {
    fontFamily: Typography.body,
    fontSize: 13,
    color: '#FFF',
  },
});
