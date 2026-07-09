// ─────────────────────────────────────────────
//  BharatAgni – Internal Local Database Service
// ─────────────────────────────────────────────

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  USER_PROFILE: '@user_profile',
  APP_THEME:    '@app_theme',
  BOOKINGS:     '@bookings',
  NOTIFICATIONS: '@notifications',
  AUTH_TOKEN:   '@auth_token', // Simulated token
};

class LocalDB {
  /**
   * Generic setter
   */
  async _set(key, value) {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error(`DB Error (Set ${key}):`, e);
      return false;
    }
  }

  /**
   * Generic getter
   */
  async _get(key, defaultValue = null) {
    try {
      const val = await AsyncStorage.getItem(key);
      return val ? JSON.parse(val) : defaultValue;
    } catch (e) {
      console.error(`DB Error (Get ${key}):`, e);
      return defaultValue;
    }
  }

  // ── Authentication & Profile ──

  async saveUser(user) {
    return await this._set(KEYS.USER_PROFILE, user);
  }

  async getUser() {
    return await this._get(KEYS.USER_PROFILE);
  }

  async clearAuth() {
    await AsyncStorage.removeItem(KEYS.USER_PROFILE);
    await AsyncStorage.removeItem(KEYS.AUTH_TOKEN);
  }

  // ── Theme Management ──

  async setTheme(mode) {
    return await this._set(KEYS.APP_THEME, mode); // 'light' | 'dark'
  }

  async getTheme() {
    return await this._get(KEYS.APP_THEME, 'light');
  }

  // ── Business Logic: Bookings ──

  async getBookings() {
    return await this._get(KEYS.BOOKINGS, []);
  }

  async addBooking(booking) {
    const bookings = await this.getBookings();
    const newBooking = { 
      id: Date.now().toString(), 
      createdAt: new Date().toISOString(),
      ...booking 
    };
    bookings.unshift(newBooking);
    await this._set(KEYS.BOOKINGS, bookings);
    return newBooking;
  }

  // ── Local Notifications ──

  async getNotifications() {
    return await this._get(KEYS.NOTIFICATIONS, []);
  }

  async addNotification(title, body) {
    const notifications = await this.getNotifications();
    notifications.unshift({
      id: Date.now().toString(),
      title,
      body,
      timestamp: new Date().toISOString(),
      read: false
    });
    await this._set(KEYS.NOTIFICATIONS, notifications);
  }
}

export const localDB = new LocalDB();
