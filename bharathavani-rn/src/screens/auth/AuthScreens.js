// ─────────────────────────────────────────────
//  BharatAgni – Premium Auth Screens
// ─────────────────────────────────────────────

import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Alert, StatusBar, KeyboardAvoidingView,
  Platform, ScrollView, Vibration, TextInput, Image,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Typography, Spacing, Shadows } from '../../theme';
import { BharatLogo, GradientButton, StyledInput } from '../../components';
import { useAuth } from '../../hooks/useAuth';

// =============================================
//  SPLASH SCREEN
// =============================================

export function SplashScreen({ navigation }) {
  const logoScale  = useRef(new Animated.Value(0.5)).current;
  const logoOpacity= useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const btnOpacity   = useRef(new Animated.Value(0)).current;

  const { user } = useAuth();

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale,   { toValue: 1,   friction: 6, useNativeDriver: true }),
        Animated.timing(logoOpacity, { toValue: 1, duration: 600, useNativeDriver: true }),
      ]),
      Animated.timing(titleOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(btnOpacity,   { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();

    const timer = setTimeout(() => {
      if (user) {
        if (user.role === 'partner') {
          navigation.replace(user.isRegistered ? 'PartnerTabs' : 'PartnerRegistration');
        } else if (user.role === 'police') {
          navigation.replace(user.isRegistered ? 'PoliceTabs' : 'PoliceRegistration');
        } else {
          navigation.replace('CustomerTabs');
        }
      } else {
        navigation.replace('Login');
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [user]);

  return (
    <LinearGradient colors={['#CC4A00', '#FF6000', '#FF9800']} style={styles.splashContainer}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <Animated.View style={{ transform: [{ scale: logoScale }], opacity: logoOpacity }}>
        <BharatLogo size={100} />
      </Animated.View>

      <View style={styles.highway}>
        {[0, 1, 2].map(i => (
          <HighwayDash key={i} delay={i * 500} />
        ))}
      </View>

      <Animated.Text style={[styles.splashTitle, { opacity: titleOpacity }]}>
        BharatAgni
      </Animated.Text>
      <Animated.Text style={[styles.splashTag, { opacity: titleOpacity }]}>
        India's National Highway Safety,{'\n'}Emergency & Travel Support Super App
      </Animated.Text>

      {!user && (
        <Animated.View style={{ opacity: btnOpacity, width: '85%', marginTop: 24 }}>
          <TouchableOpacity
            style={styles.splashBtn}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.splashBtnText}>Get Started →</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </LinearGradient>
  );
}

function HighwayDash({ delay }) {
  const pos = useRef(new Animated.Value(-40)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.timing(pos, { toValue: 420, duration: 1500, delay, useNativeDriver: true })
    );
    anim.start();
    return () => anim.stop();
  }, []);
  return (
    <Animated.View style={[styles.dash, { transform: [{ translateX: pos }] }]} />
  );
}

// =============================================
//  LOGIN / SIGNUP SCREEN
// =============================================

export function LoginScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const {
    loginWithPassword,
    signUp,
    requestPasswordReset,
    loginAsDemo,
    resendVerificationOTP,
  } = useAuth();

  function handleDemoLogin() {
    Alert.alert(
      "Demo Mode Authentication",
      "Select a role to log in immediately:",
      [
        { text: "Customer / Partner...", onPress: () => handleDemoRoleGroupSelection() },
        { text: "Police Officer 👮", onPress: () => enterDemo('police') },
        { text: "Cancel", style: "cancel" }
      ]
    );
  }

  function handleDemoRoleGroupSelection() {
    Alert.alert(
      "Select Role",
      "Select Citizen or Partner:",
      [
        { text: "Log In as Customer", onPress: () => enterDemo('customer') },
        { text: "Log In as Partner...", onPress: () => handlePartnerDemoSelection() },
        { text: "Cancel", style: "cancel" }
      ]
    );
  }

  function handlePartnerDemoSelection() {
    Alert.alert(
      "Select Partner Category",
      "Select a responder profile type for your demo session:",
      [
        { text: "Garage 🔧", onPress: () => enterDemo('partner', 'garage') },
        { text: "Mobile Hospital 🏥", onPress: () => enterDemo('partner', 'hospital') },
        { text: "Restaurant 🍔", onPress: () => enterDemo('partner', 'restaurant') },
        { text: "Hotel 🏨", onPress: () => enterDemo('partner', 'hotel') },
      ]
    );
  }

  async function enterDemo(selectedRole, selectedPartnerType = 'garage') {
    setLoading(true);
    try {
      const demoUser = await loginAsDemo(selectedRole, selectedPartnerType);
      if (selectedRole === 'partner') {
        navigation.replace(demoUser.isRegistered ? 'PartnerTabs' : 'PartnerRegistration');
      } else if (selectedRole === 'police') {
        navigation.replace(demoUser.isRegistered ? 'PoliceTabs' : 'PoliceRegistration');
      } else {
        navigation.replace('CustomerTabs');
      }
    } catch (e) {
      Alert.alert("Error", "Bypass failed.");
    } finally {
      setLoading(false);
    }
  }

  // State
  const [mode, setMode]       = useState('signin'); // 'signin' | 'signup' | 'forgot'
  const [name, setName]       = useState('');
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole]       = useState('customer');
  const [loading, setLoading] = useState(false);
  const [partnerType, setPartnerType] = useState('garage'); // 'garage' | 'hospital' | 'restaurant' | 'hotel'

  async function handleSignIn() {
    const emailTrim = email.trim();
    const passTrim = password.trim();
    if (!emailTrim || !passTrim) {
      Alert.alert('Missing Info', 'Please enter both email and password.');
      return;
    }
    setLoading(true);
    try {
      const activeUser = await loginWithPassword(emailTrim, passTrim, role);
      if (role === 'partner') {
        navigation.replace(activeUser.isRegistered ? 'PartnerTabs' : 'PartnerRegistration');
      } else if (role === 'police') {
        navigation.replace(activeUser.isRegistered ? 'PoliceTabs' : 'PoliceRegistration');
      } else {
        navigation.replace('CustomerTabs');
      }
    } catch (e) {
      if (e.message?.includes('Email not confirmed') || e.message?.includes('confirmation')) {
        Alert.alert(
          'Email Unconfirmed',
          'Your email is registered but not verified yet. Would you like to resend the OTP code or use Demo Mode?',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Resend OTP Code',
              onPress: async () => {
                setLoading(true);
                try {
                  await resendVerificationOTP(emailTrim);
                  Alert.alert('OTP Sent', 'A fresh verification OTP has been sent to your email.');
                  navigation.navigate('OTPVerification', { 
                    email: emailTrim, 
                    password: passTrim, 
                    role, 
                    type: 'signup',
                    partnerType: role === 'partner' ? partnerType : null
                  });
                } catch (err) {
                  Alert.alert('Error', err.message || 'Failed to resend OTP.');
                } finally {
                  setLoading(false);
                }
              }
            },
            { 
              text: 'Enter Demo Mode', 
              onPress: async () => {
                setLoading(true);
                try {
                  const demoUser = await loginAsDemo(role, partnerType);
                  if (role === 'partner') {
                    navigation.replace(demoUser.isRegistered ? 'PartnerTabs' : 'PartnerRegistration');
                  } else if (role === 'police') {
                    navigation.replace(demoUser.isRegistered ? 'PoliceTabs' : 'PoliceRegistration');
                  } else {
                    navigation.replace('CustomerTabs');
                  }
                } catch (err) {
                  Alert.alert('Bypass Error', 'Could not start demo session.');
                } finally {
                  setLoading(false);
                }
              }
            }
          ]
        );
      } else {
        Alert.alert('Sign In Error', e.message || 'Invalid email or password.');
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleSignUp() {
    const emailTrim = email.trim();
    const passTrim = password.trim();
    const nameTrim = name.trim();
    if (!nameTrim || !emailTrim || !passTrim) {
      Alert.alert('Missing Info', 'Please fill in all fields (Name, Email, Password).');
      return;
    }
    if (passTrim.length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await signUp(emailTrim, passTrim, nameTrim, role, role === 'partner' ? partnerType : null);
      Vibration.vibrate(100);
      navigation.navigate('OTPVerification', { 
        email: emailTrim, 
        password: passTrim, 
        role, 
        type: 'signup',
        partnerType: role === 'partner' ? partnerType : null
      });
    } catch (e) {
      Alert.alert('Sign Up Error', e.message || 'Failed to sign up.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot() {
    const emailTrim = email.trim();
    if (!emailTrim || !emailTrim.includes('@')) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await requestPasswordReset(emailTrim);
      Vibration.vibrate(100);
      navigation.navigate('OTPVerification', { email: emailTrim, role, type: 'forgot' });
    } catch (e) {
      Alert.alert('Reset Request Failed', e.message || 'Failed to request reset code.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <LinearGradient colors={['#CC4A00', '#FF6000', '#FF9800']} style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          bounces={false}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }}
        >
          {/* Hero Branding */}
          <View style={styles.heroBlock}>
            <BharatLogo size={70} />
            <Text style={styles.heroTitle}>BharatAgni</Text>
            <Text style={styles.heroSub}>
              {mode === 'signin' && 'Sign in to continue your journey'}
              {mode === 'signup' && 'Create your account to get started'}
              {mode === 'forgot' && 'Reset your password to stay safe'}
            </Text>
          </View>

          {/* Premium Floating White Card */}
          <View style={[styles.authCard, Shadows.card]}>
            {/* Full Name (Sign Up only) */}
            {mode === 'signup' && (
              <StyledInput
                label="Full Name"
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                autoCapitalize="words"
                style={{ height: 50 }}
              />
            )}

            {/* Email Address */}
            <StyledInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              placeholder="user@example.com"
              autoCapitalize="none"
              style={{ height: 50 }}
            />

            {/* Password Field (Only for Sign In and Sign Up modes) */}
            {(mode === 'signin' || mode === 'signup') && (
              <View style={{ marginBottom: Spacing.md }}>
                <Text style={styles.formLabel}>Password</Text>
                <View style={{ justifyContent: 'center' }}>
                  <TextInput
                    style={[styles.formInput, { paddingRight: 60, height: 50 }]}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    placeholder="••••••••"
                    autoCapitalize="none"
                    placeholderTextColor={Colors.muted}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={{ position: 'absolute', right: 14, height: '100%', justifyContent: 'center' }}
                  >
                    <Text style={{ fontFamily: Typography.bodyBold, fontSize: 12, color: Colors.saffron }}>
                      {showPassword ? 'HIDE' : 'SHOW'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Role picker (Only for Sign In and Sign Up modes) */}
            {(mode === 'signin' || mode === 'signup') && (
              <View style={{ marginBottom: 12 }}>
                <Text style={styles.roleLabel}>Your Role</Text>
                <View style={styles.roleGrid}>
                  {[
                    { key: 'customer', icon: '🙋', label: 'Customer' },
                    { key: 'partner',  icon: require('../../assets/garage_icon.png'), label: 'Partner'  },
                    { key: 'police',   icon: '👮', label: 'Police'  },
                  ].map(r => (
                    <TouchableOpacity
                      key={r.key}
                      onPress={() => setRole(r.key)}
                      style={[styles.roleCard, role === r.key && styles.roleCardSel]}
                    >
                      {typeof r.icon === 'number' || (r.icon && r.icon.uri) ? (
                        <Image source={r.icon} style={{ width: 28, height: 28, marginBottom: 4 }} resizeMode="contain" />
                      ) : (
                        <Text style={{ fontSize: 24, marginBottom: 4 }}>{r.icon}</Text>
                      )}
                      <Text style={[styles.roleLbl, role === r.key && { color: Colors.saffron }]}>
                        {r.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Partner type selection (Only for Signup mode + Partner role) */}
            {mode === 'signup' && role === 'partner' && (
              <View style={{ marginBottom: 16 }}>
                <Text style={styles.roleLabel}>Service Category</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                  {[
                    { key: 'garage',         icon: require('../../assets/garage_icon.png'), label: 'Garage' },
                    { key: 'hospital',       icon: require('../../assets/hospital_icon.png'), label: 'Mobile Hospital' },
                    { key: 'restaurant',     icon: require('../../assets/restaurant_icon.png'), label: 'Restaurant' },
                    { key: 'hotel',          icon: require('../../assets/hotel_icon.png'), label: 'Hotel' },
                    { key: 'mobile_fuel_ev', icon: '⛽⚡', label: 'Fuel/EV Station' },
                    { key: 'ambulance',      icon: '🚑', label: 'Ambulance' },
                    { key: 'pharmacy',       icon: '💊', label: 'Pharmacy' },
                    { key: 'mobile_toilets', icon: '🚾', label: 'Mobile Toilets' },
                  ].map(t => (
                    <TouchableOpacity
                      key={t.key}
                      onPress={() => setPartnerType(t.key)}
                      style={[
                        styles.roleCard,
                        { minWidth: '45%', flex: 0 },
                        partnerType === t.key && styles.roleCardSel
                      ]}
                    >
                      {typeof t.icon === 'number' || (t.icon && t.icon.uri) ? (
                        <Image source={t.icon} style={{ width: 26, height: 26, marginBottom: 4 }} resizeMode="contain" />
                      ) : (
                        <Text style={{ fontSize: 22, marginBottom: 4 }}>{t.icon}</Text>
                      )}
                      <Text style={[styles.roleLbl, partnerType === t.key && { color: Colors.saffron }]}>
                        {t.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {/* Action Buttons */}
            {mode === 'signin' && (
              <GradientButton
                title="Sign In ✓"
                onPress={handleSignIn}
                loading={loading}
                style={{ marginTop: 16, height: 50 }}
              />
            )}

            {mode === 'signup' && (
              <GradientButton
                title="Request OTP Verification"
                onPress={handleSignUp}
                loading={loading}
                style={{ marginTop: 16, height: 50 }}
              />
            )}

            {mode === 'forgot' && (
              <GradientButton
                title="Send Verification Code"
                onPress={handleForgot}
                loading={loading}
                style={{ marginTop: 16, height: 50 }}
              />
            )}

            {/* Toggle links */}
            <View style={{ marginTop: 20, alignItems: 'center', gap: 14 }}>
              {mode === 'signin' && (
                <>
                  <TouchableOpacity onPress={() => { setMode('signup'); setPassword(''); }}>
                    <Text style={styles.toggleLink}>
                      Don't have an account? <Text style={{ color: Colors.saffron, fontWeight: 'bold' }}>Sign Up</Text>
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setMode('forgot')}>
                    <Text style={[styles.toggleLink, { color: Colors.saffron, fontSize: 13 }]}>
                      Forgot Password?
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {mode === 'signup' && (
                <TouchableOpacity onPress={() => { setMode('signin'); setPassword(''); }}>
                  <Text style={styles.toggleLink}>
                    Already have an account? <Text style={{ color: Colors.saffron, fontWeight: 'bold' }}>Sign In</Text>
                  </Text>
                </TouchableOpacity>
              )}

              {mode === 'forgot' && (
                <TouchableOpacity onPress={() => { setMode('signin'); setPassword(''); }}>
                  <Text style={[styles.toggleLink, { color: Colors.saffron, fontWeight: 'bold' }]}>
                    ← Back to Sign In
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Quick Demo Bypass */}
            <TouchableOpacity
              onPress={handleDemoLogin}
              style={{
                marginTop: 18,
                paddingVertical: 12,
                alignItems: 'center',
                borderWidth: 1.5,
                borderColor: '#FF9500',
                borderRadius: 12,
                backgroundColor: 'rgba(255,149,0,0.06)'
              }}
            >
              <Text style={{ fontFamily: Typography.bodyBold, fontSize: 13, color: '#CC4A00', fontWeight: 'bold' }}>
                ⚡ Bypass OTP / Enter Demo Mode
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

// =============================================
//  OTP VERIFICATION SCREEN
// =============================================

export function OTPVerificationScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { email, password, role, type, partnerType } = route?.params || {}; 
  const { verifySignUpOTP, verifyResetPasswordOTP, resendVerificationOTP, loginWithPassword, loginAsDemo } = useAuth();

  async function handleBypassOTP() {
    setLoading(true);
    try {
      if (password) {
        try {
          const activeUser = await loginWithPassword(email, password, role);
          if (role === 'partner') {
            navigation.replace(activeUser.isRegistered ? 'PartnerTabs' : 'PartnerRegistration');
          } else if (role === 'police') {
            navigation.replace(activeUser.isRegistered ? 'PoliceTabs' : 'PoliceRegistration');
          } else {
            navigation.replace('CustomerTabs');
          }
        } catch (authError) {
          console.warn("Supabase auth bypass failed, logging in as local demo user:", authError);
          const demoUser = await loginAsDemo(role || 'customer', partnerType || 'garage');
          Alert.alert("Authentication Bypass", "Logging you in via Demo Mode due to SMTP server limits.");
          if (role === 'partner') {
            navigation.replace(demoUser.isRegistered ? 'PartnerTabs' : 'PartnerRegistration');
          } else if (role === 'police') {
            navigation.replace(demoUser.isRegistered ? 'PoliceTabs' : 'PoliceRegistration');
          } else {
            navigation.replace('CustomerTabs');
          }
        }
      } else {
        const demoUser = await loginAsDemo(role || 'customer', partnerType || 'garage');
        if (role === 'partner') {
          navigation.replace(demoUser.isRegistered ? 'PartnerTabs' : 'PartnerRegistration');
        } else if (role === 'police') {
          navigation.replace(demoUser.isRegistered ? 'PoliceTabs' : 'PoliceRegistration');
        } else {
          navigation.replace('CustomerTabs');
        }
      }
    } catch (e) {
      Alert.alert("Bypass Failed", e.message || "Failed to bypass OTP.");
    } finally {
      setLoading(false);
    }
  }

  const [otp, setOtp]         = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(59);
  const otpRefs = useRef([]);

  // Countdown timer logic
  useEffect(() => {
    if (resendTimer === 0) return;
    const interval = setInterval(() => {
      setResendTimer(prev => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  function maskEmail(emailStr) {
    if (!emailStr || !emailStr.includes('@')) return emailStr;
    const [user, domain] = emailStr.split('@');
    if (user.length <= 2) return `${user[0]}***@${domain}`;
    return `${user[0]}***${user[user.length - 1]}@${domain}`;
  }

  async function handleVerifyOTP(codeParam = null) {
    const code = codeParam || otp.join('');
    if (code.length < 6) { Alert.alert('Enter all 6 digits'); return; }
    setLoading(true);
    try {
      if (type === 'signup') {
        await verifySignUpOTP(email, code, role);
        // AppNavigator automatically renders PartnerTabs or CustomerTabs once the global user state is set in verifySignUpOTP.
        // Calling navigation.replace here would cause a crash because the unauthenticated navigator is already unmounting.
      } else if (type === 'forgot') {
        await verifyResetPasswordOTP(email, code);
        navigation.replace('ResetPassword');
      }
    } catch (e) {
      Alert.alert('Verification Error', e.message || 'Invalid or expired OTP code.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResendCode() {
    setLoading(true);
    try {
      await resendVerificationOTP(email);
      setResendTimer(59);
      setOtp(['', '', '', '', '', '']);
      Vibration.vibrate(100);
      Alert.alert('Success', 'A fresh 6-digit verification code has been sent!');
    } catch (e) {
      Alert.alert('Resend Failed', e.message || 'Failed to resend code.');
    } finally {
      setLoading(false);
    }
  }

  // Enhanced auto-focus shifting & 6-digit clipboard paste support
  function handleOtpInput(val, idx) {
    if (val.length > 1) {
      const digits = val.replace(/[^0-9]/g, '').slice(0, 6);
      if (digits.length === 6) {
        const newOtp = digits.split('');
        setOtp(newOtp);
        otpRefs.current[5]?.focus();
        handleVerifyOTP(digits);
        return;
      }
    }
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
    if (idx === 5 && val) handleVerifyOTP(next.join(''));
  }

  // Backspace routing logic
  function handleKeyPress(e, idx) {
    if (e.nativeEvent.key === 'Backspace') {
      if (otp[idx] === '' && idx > 0) {
        otpRefs.current[idx - 1]?.focus();
        const next = [...otp];
        next[idx - 1] = '';
        setOtp(next);
      }
    }
  }

  return (
    <LinearGradient colors={['#CC4A00', '#FF6000', '#FF9800']} style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          bounces={false}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }}
        >
          {/* Header Branding */}
          <View style={styles.heroBlock}>
            <BharatLogo size={70} />
            <Text style={styles.heroTitle}>Verify Your Identity</Text>
            <Text style={styles.heroSub}>Confirm ownership of your email address</Text>
          </View>

          {/* Verification Card */}
          <View style={[styles.authCard, Shadows.card]}>
            <Text style={styles.otpHint}>
              We've sent a 6-digit code to{'\n'}
              <Text style={{ fontWeight: 'bold', color: Colors.dark }}>{maskEmail(email)}</Text>
            </Text>

            {/* OTP Field Box Matrix */}
            <View style={styles.otpRow}>
              {otp.map((val, i) => (
                <TextInput
                  key={i}
                  ref={el => { otpRefs.current[i] = el; }}
                  style={styles.otpBox}
                  value={val}
                  onChangeText={v => handleOtpInput(v, i)}
                  onKeyPress={e => handleKeyPress(e, i)}
                  keyboardType="numeric" // Forces numeric keypads on iOS & Android
                  maxLength={6} // Supports pasting whole code into any box
                  selectTextOnFocus
                  textAlign="center"
                />
              ))}
            </View>

            {/* Countdown timer & Resend buttons */}
            <View style={styles.timerContainer}>
              <Text style={styles.timerLabel}>
                {resendTimer > 0 
                  ? `Resend code in 00:${resendTimer.toString().padStart(2, '0')}` 
                  : "Didn't receive the code?"}
              </Text>
              <TouchableOpacity
                disabled={resendTimer > 0}
                onPress={handleResendCode}
                style={[styles.resendBtn, resendTimer > 0 && { opacity: 0.4 }]}
              >
                <Text style={styles.resendText}>Resend Code</Text>
              </TouchableOpacity>
            </View>

            {/* Main Action Button */}
            <GradientButton
              title="Verify OTP & Complete Signup"
              onPress={() => handleVerifyOTP()}
              loading={loading}
              style={{ marginTop: 24, height: 50 }}
            />

            {type === 'signup' && (
              <TouchableOpacity
                onPress={handleBypassOTP}
                style={{ marginTop: 14, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: '#FF9500', borderRadius: 10 }}
              >
                <Text style={{ fontFamily: Typography.bodyBold, fontSize: 13, color: '#FF9500' }}>
                  ⚡ Bypass OTP (Demo Mode)
                </Text>
              </TouchableOpacity>
            )}

            {type === 'forgot' && (
              <TouchableOpacity
                onPress={() => navigation.replace('ResetPassword')}
                style={{ marginTop: 14, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: '#FF9500', borderRadius: 10 }}
              >
                <Text style={{ fontFamily: Typography.bodyBold, fontSize: 13, color: '#FF9500' }}>
                  ⚡ Bypass to Reset Password (Demo)
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() => navigation.navigate('Login')}
              style={{ marginTop: 24, alignItems: 'center' }}
            >
              <Text style={{ fontFamily: Typography.bodyBold, fontSize: 13, color: Colors.saffron }}>
                ← Back to Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

// =============================================
//  RESET PASSWORD SCREEN
// =============================================

export function ResetPasswordScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { updateUserPassword } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleResetPassword() {
    const passTrim = newPassword.trim();
    if (passTrim.length < 6) {
      Alert.alert('Weak Password', 'New password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      await updateUserPassword(passTrim);
      Alert.alert('Success', 'Password reset successfully! Please sign in.', [
        { text: 'OK', onPress: () => navigation.replace('Login') }
      ]);
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to reset password.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <LinearGradient colors={['#CC4A00', '#FF6000', '#FF9800']} style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          bounces={false}
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 }}
        >
          {/* Header */}
          <View style={styles.heroBlock}>
            <BharatLogo size={70} />
            <Text style={styles.heroTitle}>Reset Password</Text>
            <Text style={styles.heroSub}>Update your login credentials securely</Text>
          </View>

          {/* Reset Card */}
          <View style={[styles.authCard, Shadows.card]}>
            <Text style={[styles.otpHint, { marginBottom: 20 }]}>
              Verification complete! Please enter your new password below.
            </Text>

            <View style={{ marginBottom: Spacing.md }}>
              <Text style={styles.formLabel}>New Password</Text>
              <View style={{ justifyContent: 'center' }}>
                <TextInput
                  style={[styles.formInput, { paddingRight: 60, height: 50 }]}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  secureTextEntry={!showPassword}
                  placeholder="••••••••"
                  autoCapitalize="none"
                  placeholderTextColor={Colors.muted}
                  autoFocus
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: 14, height: '100%', justifyContent: 'center' }}
                >
                  <Text style={{ fontFamily: Typography.bodyBold, fontSize: 12, color: Colors.saffron }}>
                    {showPassword ? 'HIDE' : 'SHOW'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <GradientButton
              title="Reset Password ✓"
              onPress={handleResetPassword}
              loading={loading}
              style={{ marginTop: 24, height: 50 }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

// =============================================
//  STYLES
// =============================================

const styles = StyleSheet.create({
  splashContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  highway:    { width: '100%', height: 44, backgroundColor: 'rgba(0,0,0,0.22)',
                borderRadius: 10, overflow: 'hidden', position: 'relative' },
  dash:       { position: 'absolute', top: 20, width: 28, height: 4, backgroundColor: 'rgba(255,220,100,0.8)', borderRadius: 2 },
  splashTitle:{ fontFamily: Typography.display, fontSize: 28, color: Colors.white, fontWeight: '900', letterSpacing: 0.5, textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset:{width:0,height:2}, textShadowRadius:4 },
  splashTag:  { fontFamily: Typography.body, fontSize: 13, color: 'rgba(255,255,255,0.85)', textAlign: 'center', lineHeight: 20 },
  splashBtn:  { backgroundColor: Colors.white, borderRadius: 50, paddingVertical: 15, alignItems: 'center', ...Shadows.saffron },
  splashBtnText: { fontFamily: Typography.display, fontSize: 17, color: Colors.saffron, fontWeight: '900' },

  heroBlock:  { alignItems: 'center', paddingBottom: 24, gap: 8 },
  heroTitle:  { fontFamily: Typography.display, fontSize: 24, color: Colors.white, fontWeight: '900', textAlign: 'center' },
  heroSub:    { fontFamily: Typography.body, fontSize: 13, color: 'rgba(255,255,255,0.82)', textAlign: 'center' },

  authCard:   {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 24,
    padding: 24,
    width: '100%',
  },

  formLabel:  { fontFamily: Typography.bodyBold, fontSize: 11, color: Colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 5 },
  formInput:  {
    borderWidth: 2, borderColor: Colors.border, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    fontFamily: Typography.body, color: Colors.dark, backgroundColor: Colors.offWhite,
  },

  roleLabel:  { fontFamily: Typography.bodyBold, fontSize: 11, color: Colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 8 },
  roleGrid:   { flexDirection: 'row', gap: 10, marginBottom: 4 },
  roleCard:   { flex: 1, borderWidth: 2.5, borderColor: Colors.border, borderRadius: 14, padding: 14, alignItems: 'center', backgroundColor: Colors.offWhite },
  roleCardSel:{ borderColor: Colors.saffron, backgroundColor: 'rgba(255,96,0,0.06)', ...Shadows.card },
  roleLbl:    { fontFamily: Typography.bodyBold, fontSize: 13, color: Colors.dark },

  otpHint:    { fontFamily: Typography.body, fontSize: 13, color: Colors.muted, textAlign: 'center', marginBottom: 20, lineHeight: 20 },
  otpRow:     { flexDirection: 'row', gap: 7, justifyContent: 'center', marginBottom: 24 },
  otpBox:     {
    width: 44, height: 52, borderWidth: 2.5, borderColor: Colors.border,
    borderRadius: 12, fontSize: 20, fontWeight: '800',
    fontFamily: Typography.display, backgroundColor: Colors.offWhite, color: Colors.dark,
  },

  timerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, paddingHorizontal: 4 },
  timerLabel:     { fontFamily: Typography.body, fontSize: 12, color: Colors.muted },
  resendBtn:      { paddingVertical: 4 },
  resendText:     { fontFamily: Typography.bodyBold, fontSize: 12, color: Colors.saffron },

  toggleLink: {
    fontFamily: Typography.body,
    fontSize: 14,
    color: Colors.muted,
    textAlign: 'center',
  },
});
