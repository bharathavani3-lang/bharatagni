// ─────────────────────────────────────────────
//  BharatAgni – useAuth Hook (Supabase Engine)
// ─────────────────────────────────────────────

import { useState, useEffect, createContext, useContext, useRef } from 'react';
import { Alert } from 'react-native';
import { supabase } from '../services/supabase';

const AuthContext = createContext(null);

// ── Timeout Safeguard Wrapper ─────────────────
function withTimeout(promise, timeoutMs = 8000, errorMsg = "Connection timeout. Please check your internet connection or use Demo Mode.") {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(errorMsg)), timeoutMs))
  ]);
}

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  const loadingRef = useRef(true);
  loadingRef.current = loading;

  useEffect(() => {
    // Initial session check
    checkUser();

    // Listen for auth state changes
    let subscriptionObj = null;
    try {
      const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
        try {
          if (session?.user) {
            await fetchUserData(session.user);
          } else {
            setUser(null);
          }
        } catch (err) {
          console.log("onAuthStateChange callback error:", err);
        } finally {
          setLoading(false);
        }
      });
      subscriptionObj = data?.subscription;
    } catch (e) {
      console.log("onAuthStateChange subscription error:", e);
      setLoading(false);
    }

    // Absolute backup timer safeguard: always release splash screen after 2.0s
    const backupTimer = setTimeout(() => {
      setLoading(false);
    }, 2000);

    // Diagnostics alert if still loading after 5 seconds
    const diagnosticTimer = setTimeout(() => {
      if (loadingRef.current) {
        Alert.alert(
          "Startup Diagnostic",
          "BharatAgni is taking longer than expected to initialize. You can try to bypass the loading screen.",
          [
            { text: "Retry", style: "cancel" },
            { text: "Bypass Loading", onPress: () => setLoading(false) }
          ]
        );
      }
    }, 5000);

    return () => {
      if (subscriptionObj) {
        subscriptionObj.unsubscribe();
      }
      clearTimeout(backupTimer);
      clearTimeout(diagnosticTimer);
    };
  }, []);


  async function checkUser() {
    try {
      const getSessionPromise = supabase.auth.getSession();
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Supabase session check timeout")), 1200)
      );

      const { data, error } = await Promise.race([getSessionPromise, timeoutPromise]);
      if (error) console.log("Auth session error:", error);
      if (data?.session?.user) {
        await fetchUserData(data.session.user);
      }
    } catch (e) {
      console.log("checkUser error:", e);
    } finally {
      setLoading(false);
    }
  }

  async function fetchUserData(sbUser, selectedRole = null) {
    try {
      const fetchPromise = supabase
        .from('users')
        .select('*')
        .eq('id', sbUser.id)
        .single();
      
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Database fetch timeout")), 2000)
      );

      const { data, error } = await Promise.race([fetchPromise, timeoutPromise]);

      let defaultRole = sbUser.user_metadata?.role || 'customer';
      if (data) {
        defaultRole = data.current_role || defaultRole;
      }

      const roleToUse = selectedRole || defaultRole;

      let userData = {
        uid: sbUser.id,
        email: sbUser.email,
        displayName: sbUser.user_metadata?.full_name || sbUser.email?.split('@')[0],
        role: roleToUse,
        verificationStatus: 'Pending',
        partner_type: sbUser.user_metadata?.partner_type || null,
        partnerType: sbUser.user_metadata?.partner_type || null,
      };

      if (data) {
        if (selectedRole && data.current_role !== selectedRole) {
          await supabase.from('users').update({ current_role: selectedRole }).eq('id', sbUser.id);
        }
        userData = {
          ...userData,
          role: roleToUse,
          verificationStatus: data.id_verification?.status || 'Pending',
          partner_type: data.profile?.partner_type || sbUser.user_metadata?.partner_type || null,
          partnerType: data.profile?.partner_type || sbUser.user_metadata?.partner_type || null,
          isRegistered: roleToUse === 'partner' ? !!(data.profile?.isRegistered || data.profile?.businessName) : true,
          ...data.profile,
        };
      } else {
        const insertPromise = supabase.from('users').insert({
          id: sbUser.id,
          phone: sbUser.phone || '',
          current_role: roleToUse,
          id_verification: { status: 'Pending' },
          profile: { 
            name: userData.displayName, 
            partner_type: sbUser.user_metadata?.partner_type || null,
            isRegistered: false,
            emergencyContacts: [] 
          }
        });
        
        await Promise.race([insertPromise, timeoutPromise]);
        userData.isRegistered = roleToUse === 'partner' ? false : true;
      }
      setUser(userData);
    } catch (e) {
      console.warn('Error/timeout fetching user data, falling back to local session:', e);
      setUser({
        uid: sbUser.id,
        email: sbUser.email,
        displayName: sbUser.user_metadata?.full_name || sbUser.email?.split('@')[0],
        role: selectedRole || sbUser.user_metadata?.role || 'customer',
        verificationStatus: 'Verified',
        partner_type: sbUser.user_metadata?.partner_type || null,
        partnerType: sbUser.user_metadata?.partner_type || null,
        isRegistered: (selectedRole || sbUser.user_metadata?.role) === 'partner' ? false : true,
      });
    }
  }

  async function sendOTP(email) {
    const { error } = await withTimeout(
      supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: true,
        }
      }),
      8000,
      "Request failed. Please verify your connection or use Demo Mode."
    );
    if (error) throw error;
  }

  async function verifyOTP(email, token, role) {
    const { data, error } = await withTimeout(
      supabase.auth.verifyOtp({
        email: email,
        token: token,
        type: 'email',
      }),
      8000,
      "OTP Verification timeout. Please check your network."
    );
    if (error) throw error;
    if (data?.user) {
      await fetchUserData(data.user, role);
      return data.user;
    } else {
      throw new Error('Verification failed: No user returned');
    }
  }

  async function signUp(email, password, name, role, partnerType = null) {
    const { data, error } = await withTimeout(
      supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: name,
            role: role,
            partner_type: partnerType
          }
        }
      }),
      8000,
      "Registration timeout. Please check your connection."
    );
    if (error) throw error;
    
    // Detect if user email already exists (identities will be empty in Supabase signups when duplicate)
    if (data?.user && (!data.user.identities || data.user.identities.length === 0)) {
      throw new Error('This email is already registered. Please sign in instead.');
    }
    
    return data.user;
  }

  async function verifySignUpOTP(email, token, role) {
    const { data, error } = await withTimeout(
      supabase.auth.verifyOtp({
        email: email,
        token: token,
        type: 'signup',
      }),
      8000,
      "Verification code timeout. Please check your connection."
    );
    if (error) throw error;
    if (data?.user) {
      try {
        await supabase.auth.updateUser({
          data: { role: role }
        });
      } catch (metaErr) {
        console.warn("Could not persist role to user metadata:", metaErr);
      }
      await fetchUserData(data.user, role);
      return data.user;
    }
    throw new Error('Verification failed: No user returned');
  }

  async function loginWithPassword(email, password, role) {
    const { data, error } = await withTimeout(
      supabase.auth.signInWithPassword({
        email,
        password,
      }),
      8000,
      "Login Timeout. Please verify your internet connection or use Demo Mode."
    );
    if (error) throw error;
    if (data?.user) {
      try {
        await supabase.auth.updateUser({
          data: { role: role }
        });
      } catch (metaErr) {
        console.warn("Could not persist role to user metadata:", metaErr);
      }
      await fetchUserData(data.user, role);
      return data.user;
    }
    throw new Error('Login failed: No user returned');
  }

  async function requestPasswordReset(email) {
    const { error } = await withTimeout(
      supabase.auth.resetPasswordForEmail(email),
      8000,
      "Password reset request timed out. Please check your connection."
    );
    if (error) throw error;
  }

  async function verifyResetPasswordOTP(email, token) {
    const { data, error } = await withTimeout(
      supabase.auth.verifyOtp({
        email: email,
        token: token,
        type: 'recovery',
      }),
      8000,
      "Reset verification timeout. Please check your connection."
    );
    if (error) throw error;
    return data.user;
  }

  async function updateUserPassword(newPassword) {
    const { error } = await withTimeout(
      supabase.auth.updateUser({
        password: newPassword,
      }),
      8000,
      "Password update timed out. Please check your connection."
    );
    if (error) throw error;
  }

  async function resendVerificationOTP(email) {
    const { error } = await withTimeout(
      supabase.auth.resend({
        type: 'signup',
        email: email,
      }),
      8000,
      "Resend verification timed out. Please check your connection."
    );
    if (error) throw error;
  }

  async function updateRole(role) {
    if (user) {
      await supabase.from('users').update({ current_role: role }).eq('id', user.uid);
      setUser(prev => ({ ...prev, role }));
    }
  }

  async function submitIdVerification(idType) {
    if (user) {
      await supabase.from('users').update({
        id_verification: {
          type: idType,
          status: 'Pending',
          updated_at: new Date().toISOString()
        }
      }).eq('id', user.uid);
      setUser(prev => ({ ...prev, verificationStatus: 'Pending' }));
    }
  }

  async function loginAsDemo(role = 'customer', partnerType = 'garage') {
    const demoUser = {
      uid: 'demo-user-id-' + role,
      email: `demo-${role}@bharatagni.com`,
      displayName: `Demo ${role === 'customer' ? 'Citizen' : role === 'police' ? 'Police Officer' : 'Partner'}`,
      role: role,
      verificationStatus: 'Verified',
      name: `Demo ${role === 'customer' ? 'Citizen' : role === 'police' ? 'Police Officer' : 'Partner'}`,
      phone: '+919999999999',
      partner_type: role === 'partner' ? partnerType : null,
      partnerType: role === 'partner' ? partnerType : null,
      isRegistered: (role === 'partner' || role === 'police') ? false : true,
    };
    setUser(demoUser);
    return demoUser;
  }

  async function completePartnerRegistration(profileData) {
    if (user) {
      const updatedUser = {
        ...user,
        ...profileData,
        isRegistered: true,
      };
      setUser(updatedUser);
      try {
        await supabase.from('users').update({
          profile: {
            ...user,
            ...profileData,
            isRegistered: true
          }
        }).eq('id', user.uid);
      } catch (e) {
        console.warn("Could not save profile to Supabase:", e);
      }
      return updatedUser;
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{
      user, loading, setUser, signOut, updateRole, submitIdVerification,
      sendOTP, verifyOTP, signUp, verifySignUpOTP, loginWithPassword,
      requestPasswordReset, verifyResetPasswordOTP, updateUserPassword,
      resendVerificationOTP, loginAsDemo, completePartnerRegistration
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



