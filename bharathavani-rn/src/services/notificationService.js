// ─────────────────────────────────────────────
//  BharatAgni – NotificationService (FCM push — notification types & token management)
// ─────────────────────────────────────────────

import messaging from '@react-native-firebase/messaging';
import { Alert } from 'react-native';
import { supabase } from './supabase';

export const notificationService = {
  // Request user permissions for notifications
  async requestUserPermission(uid) {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (enabled) {
      console.log('[NotificationService] Authorization status:', authStatus);
      await this.saveFCMToken(uid);
    }
  },

  // Save device registration FCM token in Supabase
  async saveFCMToken(uid) {
    try {
      const token = await messaging().getToken();
      if (token && uid) {
        await supabase
          .from('users')
          .update({ fcm_token: token })
          .eq('id', uid);
        console.log('[NotificationService] FCM Token registered:', token);
      }
    } catch (e) {
      console.warn('[NotificationService] Token fetch failed:', e);
    }
  },

  // Register push message listeners (foreground, background, quit-states)
  registerListeners(onNotificationReceived) {
    // Foreground message handler
    const unsubscribeForeground = messaging().onMessage(async remoteMessage => {
      console.log('[NotificationService] Foreground Push:', remoteMessage);
      
      Alert.alert(
        remoteMessage.notification?.title || 'BharatAgni Notification',
        remoteMessage.notification?.body || 'New operational update.'
      );
      
      onNotificationReceived?.(remoteMessage);
    });

    // Background & Terminated notification open listener
    messaging().onNotificationOpenedApp(remoteMessage => {
      console.log('[NotificationService] Notification opened from background:', remoteMessage);
    });

    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('[NotificationService] Notification opened from quit state:', remoteMessage);
        }
      });

    return () => {
      unsubscribeForeground();
    };
  },

  // Call cloud function to send pushes (Emergency SOS / Booking updates)
  async triggerCloudPush(recipientId, title, body, data = {}) {
    console.log('[NotificationService] Calling backend push proxy for:', recipientId);
    try {
      const res = await fetch('https://api.bharatagni.in/notifications/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientId,
          title,
          body,
          data
        })
      });
      return res.ok;
    } catch (e) {
      console.warn('[NotificationService] Push proxy dispatch failed:', e);
      return false;
    }
  }
};

export default notificationService;
