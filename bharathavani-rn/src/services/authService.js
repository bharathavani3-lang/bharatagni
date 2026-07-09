// ─────────────────────────────────────────────
//  BharatAgni – AuthService (Bridge layer to Supabase Auth)
// ─────────────────────────────────────────────

import { supabase } from './supabase';

export const authService = {
  // OTP request for signups / passwordless login
  async sendOTP(email) {
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: true }
    });
    if (error) throw error;
    return true;
  },

  // Confirm sign up OTP
  async verifySignUpOTP(email, token) {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'signup'
    });
    if (error) throw error;
    return data.user;
  },

  // Standard Password login
  async loginWithPassword(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    if (error) throw error;
    return data.user;
  },

  // Standard Password Sign Up
  async signUp(email, password, name) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name }
      }
    });
    if (error) throw error;
    return data.user;
  },

  // Password Recovery OTP
  async requestPasswordReset(email) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
    return true;
  },

  // Verify Reset Password OTP
  async verifyResetPasswordOTP(email, token) {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'recovery'
    });
    if (error) throw error;
    return data.user;
  },

  // Update password
  async updatePassword(newPassword) {
    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });
    if (error) throw error;
    return true;
  },

  // Government ID upload / KYC simulation
  async uploadGovtID(userId, idType, idNumber) {
    const { error } = await supabase
      .from('users')
      .update({
        id_verification: {
          status: 'Verified',
          id_type: idType,
          id_number: idNumber,
          verified_at: new Date().toISOString()
        }
      })
      .eq('id', userId);
    if (error) throw error;
    return true;
  }
};

export default authService;
