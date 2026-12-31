// ─────────────────────────────────────────────
//  BharatAgni – useAuth Hook (Real Supabase Auth Only)
// ─────────────────────────────────────────────

import { useState, useEffect, createContext, useContext } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';

const AuthContext = createContext(null);
const OFFLINE_USER_KEY = '@ba_offline_user';

export function isNetworkFailure(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    msg.includes('network request failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('timed out') ||
    msg.includes('timeout') ||
    msg.includes('enotfound') ||
    msg.includes('could not resolve') ||
    msg.includes('no internet') ||
    msg.includes('network error') ||
    err?.name === 'AbortError'
  );
}

async function saveCachedUser(u) {
  try {
    if (u) await AsyncStorage.setItem(OFFLINE_USER_KEY, JSON.stringify(u));
    else await AsyncStorage.removeItem(OFFLINE_USER_KEY);
  } catch {}
}

async function loadCachedUser() {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function withTimeout(promise, timeoutMs = 12000, errorMsg = 'Connection timed out. Please check your internet connection and try again.') {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(errorMsg)), timeoutMs)),
  ]);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    checkUser();

    let subscriptionObj = null;
    try {
      const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (!isMounted) return;
        try {
          if (session?.user) {
            await fetchUserData(session.user);
          } else if (event === 'SIGNED_OUT') {
            setUser(null);
          }
          // Ignore null INITIAL_SESSION so cached / offline users aren't kicked back to Login
        } catch (err) {
          console.warn('onAuthStateChange error:', err);
        } finally {
          if (isMounted) setLoading(false);
        }
      });
      subscriptionObj = data?.subscription;
    } catch (e) {
      console.warn('onAuthStateChange subscription error:', e);
      if (isMounted) setLoading(false);
    }

    const safeguardTimer = setTimeout(() => {
      if (isMounted) setLoading(false);
    }, 5000);

    return () => {
      isMounted = false;
      if (subscriptionObj) subscriptionObj.unsubscribe();
      clearTimeout(safeguardTimer);
    };
  }, []);

  async function checkUser() {
    try {
      const { data, error } = await withTimeout(
        supabase.auth.getSession(),
        4000,
        'Session check timed out.'
      );
      if (error) console.warn('Auth session error:', error);
      if (data?.session?.user) {
        await fetchUserData(data.session.user);
      } else {
        const cached = await loadCachedUser();
        if (cached) {
          setUser(cached);
        } else {
          // If device has NO internet on launch, open straight into Offline Mode
          let online = true;
          try {
            const ctrl = new AbortController();
            const t = setTimeout(() => ctrl.abort(), 3000);
            const res = await fetch('https://sstkhglvwhcioryyyxnx.supabase.co/auth/v1/health', {
              method: 'GET',
              headers: { apikey: 'sb_publishable_fFRKDi9cTLaTscbrmZbWcA_piTx0HAd' },
              signal: ctrl.signal,
            });
            clearTimeout(t);
            online = res.ok;
          } catch {
            online = false;
          }
          if (!online) {
            await enterOfflineMode({ name: 'Traveler', role: 'customer' });
          } else {
            setUser(null);
          }
        }
      }
    } catch (e) {
      console.warn('checkUser offline fallback:', e?.message);
      const cached = await loadCachedUser();
      if (cached) setUser(cached);
      else await enterOfflineMode({ name: 'Traveler', role: 'customer' });
    } finally {
      setLoading(false);
    }
  }

  async function fetchUserData(sbUser, selectedRole = null) {
    const { data } = await withTimeout(
      supabase
        .from('users')
        .select('*')
        .eq('id', sbUser.id)
        .maybeSingle(),
      8000,
      'Could not load your profile. Please check your internet connection.'
    );

    const meta = sbUser.user_metadata || {};
    const defaultRole = data?.current_role || meta.role || 'customer';
    const roleToUse = selectedRole || defaultRole;

    let userData = {
      uid: sbUser.id,
      email: sbUser.email || '',
      displayName: meta.full_name || data?.profile?.name || sbUser.email?.split('@')[0] || '',
      name: data?.profile?.name || meta.full_name || '',
      phone: data?.phone || meta.phone || sbUser.phone || '',
      role: roleToUse,
      verificationStatus: data?.id_verification?.status || 'Pending',
      partner_type: data?.profile?.partner_type || meta.partner_type || null,
      partnerType: data?.profile?.partner_type || meta.partner_type || null,
      createdAt: data?.created_at || sbUser.created_at || null,
    };

    if (data) {
      if (selectedRole && data.current_role !== selectedRole) {
        await supabase.from('users').update({ current_role: selectedRole }).eq('id', sbUser.id);
      }
      const profile = data.profile && typeof data.profile === 'object' ? data.profile : {};
      userData = {
        ...userData,
        ...profile,
        uid: sbUser.id,
        email: sbUser.email || profile.email || '',
        phone: data.phone || profile.mobileNumber || meta.phone || sbUser.phone || '',
        role: roleToUse,
        verificationStatus: data.id_verification?.status || 'Pending',
        partner_type: profile.partner_type || meta.partner_type || null,
        partnerType: profile.partner_type || meta.partner_type || null,
        isRegistered: roleToUse === 'partner' ? Boolean(profile.isRegistered || profile.businessName) : true,
      };
    } else {
      const initialProfile = {
        name: userData.displayName,
        email: userData.email,
        phone: userData.phone,
        partner_type: meta.partner_type || null,
        partnerType: meta.partner_type || null,
        isRegistered: false,
        emergencyContacts: [],
      };
      await withTimeout(
        supabase.from('users').upsert({
          id: sbUser.id,
          phone: userData.phone,
          current_role: roleToUse,
          id_verification: { status: 'Pending' },
          profile: initialProfile,
        }),
        8000,
        'Could not create your profile record.'
      );
      userData.isRegistered = roleToUse === 'partner' ? false : true;
    }

    setUser(userData);
    await saveCachedUser(userData);
    return userData;
  }

  async function enterOfflineMode({ name = '', phone = '', email = '', role = 'customer', partnerType = null } = {}) {
    const existing = await loadCachedUser();
    const resolvedRole = role || existing?.role || 'customer';
    const offlineUser = {
      uid: existing?.uid || `offline_${Date.now()}`,
      email: (email || existing?.email || '').trim(),
      displayName: (name || existing?.displayName || existing?.name || 'Traveler').trim(),
      name: (name || existing?.name || existing?.displayName || 'Traveler').trim(),
      phone: (phone || existing?.phone || '').trim(),
      role: resolvedRole,
      partner_type: partnerType || existing?.partner_type || null,
      partnerType: partnerType || existing?.partnerType || null,
      verificationStatus: existing?.verificationStatus || 'Pending',
      isRegistered: resolvedRole === 'partner' ? Boolean(existing?.isRegistered || existing?.businessName) : true,
      isOfflineMode: true,
      pendingSync: Boolean(email || name || phone),
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
    setUser(offlineUser);
    await saveCachedUser(offlineUser);
    return offlineUser;
  }

  async function sendOTP(email) {
    const { error } = await withTimeout(
      supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true },
      })
    );
    if (error) throw error;
  }

  async function verifyOTP(email, token, role) {
    const { data, error } = await withTimeout(
      supabase.auth.verifyOtp({ email, token, type: 'email' })
    );
    if (error) throw error;
    if (!data?.user) throw new Error('Verification failed: No user returned.');
    return fetchUserData(data.user, role);
  }

  async function signUp(email, password, name, phone, role, partnerType = null) {
    try {
      const { data, error } = await withTimeout(
        supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              phone: phone || '',
              role,
              partner_type: partnerType,
            },
          },
        }),
        8000,
        'Network request failed'
      );
      if (error) throw error;
      if (data?.user && (!data.user.identities || data.user.identities.length === 0)) {
        throw new Error('This email is already registered. Please sign in instead.');
      }
      if (data?.session?.user) {
        await fetchUserData(data.session.user, role);
        return { ...data.user, _hasSession: true };
      }
      return data.user;
    } catch (err) {
      if (isNetworkFailure(err)) {
        const offlineUser = await enterOfflineMode({ name, phone, email, role, partnerType });
        return { ...offlineUser, _offlineFallback: true };
      }
      throw err;
    }
  }

  async function verifySignUpOTP(email, token, role) {
    const { data, error } = await withTimeout(
      supabase.auth.verifyOtp({ email, token, type: 'signup' })
    );
    if (error) throw error;
    if (!data?.user) throw new Error('Verification failed: No user returned.');
    try {
      await supabase.auth.updateUser({ data: { role } });
    } catch (metaErr) {
      console.warn('Could not persist role metadata:', metaErr);
    }
    return fetchUserData(data.user, role);
  }

  async function loginWithPassword(email, password, role) {
    try {
      const { data, error } = await withTimeout(
        supabase.auth.signInWithPassword({ email, password }),
        8000,
        'Network request failed'
      );
      if (error) throw error;
      if (!data?.user) throw new Error('Login failed: No user returned.');
      try {
        await supabase.auth.updateUser({ data: { role } });
      } catch (metaErr) {
        console.warn('Could not persist role metadata:', metaErr);
      }
      return fetchUserData(data.user, role);
    } catch (err) {
      if (isNetworkFailure(err)) {
        const cached = await loadCachedUser();
        if (cached && (!email || cached.email?.toLowerCase() === email.toLowerCase())) {
          const offlineUser = { ...cached, role: role || cached.role || 'customer', isOfflineMode: true };
          setUser(offlineUser);
          await saveCachedUser(offlineUser);
          return offlineUser;
        }
        const netErr = new Error('No internet connection. Tap "Continue Offline" to use Emergency SOS, Helplines & cached services.');
        netErr.isOffline = true;
        throw netErr;
      }
      throw err;
    }
  }

  async function requestPasswordReset(email) {
    const { error } = await withTimeout(
      supabase.auth.resetPasswordForEmail(email)
    );
    if (error) throw error;
  }

  async function verifyResetPasswordOTP(email, token) {
    const { data, error } = await withTimeout(
      supabase.auth.verifyOtp({ email, token, type: 'recovery' })
    );
    if (error) throw error;
    return data.user;
  }

  async function updateUserPassword(newPassword) {
    const { error } = await withTimeout(
      supabase.auth.updateUser({ password: newPassword })
    );
    if (error) throw error;
  }

  async function resendVerificationOTP(email) {
    const { error } = await withTimeout(
      supabase.auth.resend({ type: 'signup', email })
    );
    if (error) throw error;
  }

  async function updateRole(role) {
    if (!user) return;
    const { error } = await supabase.from('users').update({ current_role: role }).eq('id', user.uid);
    if (error) throw error;
    setUser(prev => ({ ...prev, role }));
  }

  async function updateUserProfile(profileUpdates) {
    if (!user) throw new Error('You must be signed in to update your profile.');
    const merged = { ...user, ...profileUpdates };
    try {
      if (!user.isOfflineMode) {
        const { error } = await withTimeout(
          supabase.from('users').update({
            phone: merged.mobileNumber || merged.phone || '',
            profile: merged,
          }).eq('id', user.uid),
          8000,
          'Network request failed'
        );
        if (error) throw error;
      } else {
        merged.pendingSync = true;
      }
    } catch (err) {
      if (isNetworkFailure(err)) {
        merged.isOfflineMode = true;
        merged.pendingSync = true;
      } else {
        throw err;
      }
    }
    setUser(merged);
    await saveCachedUser(merged);
    return merged;
  }

  async function submitIdVerification(idType) {
    if (!user) return;
    const { error } = await supabase.from('users').update({
      id_verification: {
        type: idType,
        status: 'Pending',
        updated_at: new Date().toISOString(),
      },
    }).eq('id', user.uid);
    if (error) throw error;
    setUser(prev => ({ ...prev, verificationStatus: 'Pending' }));
  }

  async function completePartnerRegistration(profileData) {
    if (!user) throw new Error('You must be signed in to register as a partner.');
    const updatedUser = {
      ...user,
      ...profileData,
      role: 'partner',
      isRegistered: true,
    };
    try {
      if (!user.isOfflineMode) {
        const { error } = await withTimeout(
          supabase.from('users').update({
            current_role: 'partner',
            phone: updatedUser.mobileNumber || updatedUser.phone || '',
            profile: updatedUser,
          }).eq('id', user.uid),
          8000,
          'Network request failed'
        );
        if (error) throw error;
      } else {
        updatedUser.pendingSync = true;
      }
    } catch (err) {
      if (isNetworkFailure(err)) {
        updatedUser.isOfflineMode = true;
        updatedUser.pendingSync = true;
      } else {
        throw err;
      }
    }
    setUser(updatedUser);
    await saveCachedUser(updatedUser);
    return updatedUser;
  }

  async function signOut() {
    try {
      await supabase.auth.signOut();
    } catch {}
    await saveCachedUser(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{
      user, loading, setUser, signOut, updateRole, updateUserProfile,
      submitIdVerification, sendOTP, verifyOTP, signUp, verifySignUpOTP,
      loginWithPassword, requestPasswordReset, verifyResetPasswordOTP,
      updateUserPassword, resendVerificationOTP, completePartnerRegistration,
      enterOfflineMode,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
