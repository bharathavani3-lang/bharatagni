// ─────────────────────────────────────────────
//  Bharathavani – Shared Components
// ─────────────────────────────────────────────

import React, { useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  Animated, ActivityIndicator, TextInput, Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { Colors, Typography, Spacing, Radius, Shadows } from '../theme';

// ── BharatLogo ────────────────────────────────
// Inline SVG-equivalent using RN views

export function BharatLogo({ size = 48 }) {
  return (
    <Image
      source={require('../assets/logo.jpg')}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.18,
        backgroundColor: Colors.white,
      }}
      resizeMode="contain"
    />
  );
}

// ── GradientButton ────────────────────────────

export function GradientButton({ title, onPress, colors, style, textStyle, loading, disabled }) {
  const gradColors = colors || Colors.gradSaffron;
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled || loading} activeOpacity={0.85} style={style}>
      <LinearGradient
        colors={disabled ? ['#CCC', '#BBB'] : gradColors}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={[styles.gradBtn, Shadows.saffron]}
      >
        {loading
          ? <ActivityIndicator color="#fff" size="small" />
          : <Text style={[styles.gradBtnText, textStyle]}>{title}</Text>
        }
      </LinearGradient>
    </TouchableOpacity>
  );
}

// ── AppHeader ─────────────────────────────────

export function AppHeader({ title, onBack, gradColors, rightComponent }) {
  return (
    <LinearGradient
      colors={gradColors || Colors.gradSaffron}
      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
      style={styles.header}
    >
      {onBack && (
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
      )}
      <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
      {rightComponent}
    </LinearGradient>
  );
}

// ── ServiceCard ───────────────────────────────

export function ServiceCard({ icon, label, onPress }) {
  const scale = useRef(new Animated.Value(1)).current;
  const press = () => {
    Animated.sequence([
      Animated.timing(scale, { toValue: 0.93, duration: 80, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1,    duration: 100, useNativeDriver: true }),
    ]).start();
    onPress?.();
  };
  const isImageIcon = typeof icon === 'number' || (icon && icon.uri);
  return (
    <Animated.View style={{ transform: [{ scale }], flex: 1 }}>
      <TouchableOpacity style={styles.svcCard} onPress={press} activeOpacity={1}>
        {isImageIcon ? (
          <View style={{ width: 48, height: 48, borderRadius: 12, overflow: 'hidden', borderWidth: 1.5, borderColor: '#000000', marginBottom: 6, backgroundColor: '#FFFBE0' }}>
            <Image source={icon} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          </View>
        ) : (
          <Text style={styles.svcIcon}>{icon}</Text>
        )}
        <Text style={styles.svcLabel}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ── PartnerCard ───────────────────────────────

const defaultGarageIcon = require('../assets/garage_icon.png');

export function PartnerCard({ name, meta, rating, eta, cost, avatarColor, avatarIcon = defaultGarageIcon, onBook }) {
  const isImageIcon = typeof avatarIcon === 'number' || (avatarIcon && avatarIcon.uri);
  return (
    <View style={[styles.pcard, Shadows.card]}>
      <View style={[styles.avatar, { backgroundColor: avatarColor || '#FFFBE0', overflow: 'hidden', borderWidth: 1.5, borderColor: '#000000' }]}>
        {isImageIcon ? (
          <Image source={avatarIcon} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        ) : (
          <Text style={{ fontSize: 22 }}>{avatarIcon}</Text>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.pName}>{name}</Text>
        <Text style={styles.pMeta}>{meta}</Text>
        <Text style={styles.pStars}>{'★'.repeat(Math.round(rating || 4))}{'☆'.repeat(5 - Math.round(rating || 4))} ({rating?.toFixed(1) || '4.2'})</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 4 }}>
        <View style={styles.etaTag}><Text style={styles.etaText}>⏱ {eta} min</Text></View>
        <Text style={styles.costText}>{cost > 0 ? `₹${cost}+` : 'Free'}</Text>
        <TouchableOpacity onPress={onBook}>
          <LinearGradient colors={Colors.gradSaffron} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.bookBtn}>
            <Text style={styles.bookBtnText}>Book</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ── SOSButton ─────────────────────────────────

export function SOSButton({ onPress }) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.12, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1,    duration: 700, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, []);

  return (
    <TouchableOpacity onPress={onPress} style={styles.sosWrap}>
      <Animated.View style={[styles.sosPulse, { transform: [{ scale: pulse }] }]} />
      <LinearGradient colors={Colors.gradRed} style={styles.sosBtn}>
        <Text style={styles.sosTxt}>SOS</Text>
      </LinearGradient>
    </TouchableOpacity>
  );
}

// ── StyledInput ───────────────────────────────

export function StyledInput({ label, ...props }) {
  return (
    <View style={{ marginBottom: Spacing.md }}>
      {label && <Text style={styles.inputLabel}>{label}</Text>}
      <TextInput style={styles.input} placeholderTextColor={Colors.muted} {...props} />
    </View>
  );
}

// ── Toast ─────────────────────────────────────

export function Toast({ message, visible }) {
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(opacity, {
      toValue: visible ? 1 : 0, duration: 250, useNativeDriver: true,
    }).start();
  }, [visible]);

  return (
    <Animated.View style={[styles.toast, { opacity }]} pointerEvents="none">
      <LinearGradient colors={Colors.gradSaffron} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.toastInner}>
        <Text style={styles.toastText}>{message}</Text>
      </LinearGradient>
    </Animated.View>
  );
}

// ── Styles ────────────────────────────────────

const styles = StyleSheet.create({
  gradBtn: {
    paddingVertical: 14, paddingHorizontal: Spacing.xl,
    borderRadius: Radius.full, alignItems: 'center', justifyContent: 'center',
  },
  gradBtnText: {
    fontFamily: Typography.display, fontSize: Typography.sizes.lg,
    color: Colors.white, letterSpacing: 0.3,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    paddingHorizontal: Spacing.lg, paddingVertical: 14,
  },
  backBtn: {
    backgroundColor: 'rgba(255,255,255,0.22)', borderRadius: Radius.md,
    width: 34, height: 34, alignItems: 'center', justifyContent: 'center',
  },
  backIcon:    { color: Colors.white, fontSize: 18, fontWeight: '700' },
  headerTitle: { flex: 1, fontFamily: Typography.display, fontSize: 17, color: Colors.white, fontWeight: '800' },

  svcCard: {
    backgroundColor: Colors.white, borderRadius: 14, padding: 14,
    alignItems: 'center', borderWidth: 2, borderColor: Colors.border,
    ...Shadows.card,
  },
  svcIcon:  { fontSize: 28, marginBottom: 6 },
  svcLabel: { fontFamily: Typography.bodyBold, fontSize: 11, color: Colors.dark, textAlign: 'center', lineHeight: 15 },

  pcard: {
    flexDirection: 'row', alignItems: 'center', gap: 11,
    backgroundColor: Colors.white, borderRadius: 14, padding: 13,
    marginHorizontal: Spacing.lg, marginBottom: Spacing.sm,
    borderWidth: 2, borderColor: Colors.border,
  },
  avatar:   { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  pName:    { fontFamily: Typography.bodyBold, fontSize: 14, color: Colors.dark },
  pMeta:    { fontFamily: Typography.body, fontSize: 11, color: Colors.muted, marginTop: 2 },
  pStars:   { fontSize: 11, color: Colors.amber, marginTop: 3 },
  etaTag:   { backgroundColor: Colors.cream2, borderRadius: Radius.full, paddingHorizontal: 8, paddingVertical: 3, borderWidth: 1, borderColor: Colors.border },
  etaText:  { fontFamily: Typography.bodyBold, fontSize: 10.5, color: Colors.saffronDark },
  costText: { fontFamily: Typography.bodyBold, fontSize: 11.5, color: Colors.green },
  bookBtn:  { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 9 },
  bookBtnText: { fontFamily: Typography.bodyBold, fontSize: 12, color: Colors.white },

  sosWrap:   { position: 'absolute', bottom: 80, right: 16, zIndex: 20 },
  sosPulse:  { position: 'absolute', width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(229,57,53,0.25)', top: -4, left: -4 },
  sosBtn:    { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: Colors.white, ...Shadows.red },
  sosTxt:    { fontFamily: Typography.display, fontSize: 10.5, color: Colors.white, letterSpacing: 0.5 },

  inputLabel: { fontFamily: Typography.bodyBold, fontSize: 11, color: Colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 5 },
  input: {
    borderWidth: 2, borderColor: Colors.border, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    fontFamily: Typography.body, color: Colors.dark, backgroundColor: Colors.offWhite,
  },

  toast:      { position: 'absolute', bottom: 24, left: 20, right: 20, zIndex: 999 },
  toastInner: { borderRadius: 25, padding: 11, alignItems: 'center', ...Shadows.saffron },
  toastText:  { fontFamily: Typography.bodyBold, fontSize: 13, color: Colors.white },
});
