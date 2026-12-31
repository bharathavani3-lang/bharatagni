import { supabase } from './supabase';
import { getCurrentLocation } from './location';

/**
 * Triggers a high-priority SOS emergency event in Supabase using real GPS & user details.
 */
export async function triggerSOS(userId, profile, options = {}) {
  try {
    if (!userId) throw new Error('Please sign in to trigger an SOS alert.');
    const coords = await getCurrentLocation();

    const sosPayload = {
      service_type: 'sos',
      status: 'requested',
      latitude: coords.latitude,
      longitude: coords.longitude,
      customer_id: userId,
      customer_profile: {
        name: profile?.name || '',
        phone: profile?.phone || '',
        triggered_by: options.triggeredBy || 'button',
        audio_url: options.audioUrl || null,
      },
      priority: 'CRITICAL',
    };

    const { data, error } = await supabase
      .from('services')
      .insert(sosPayload)
      .select()
      .single();

    if (error) throw error;

    return {
      success: true,
      serviceId: data.id,
      coords,
      message: 'Emergency SOS alert sent with your live GPS location to available nearby responders.',
    };
  } catch (error) {
    console.error('SOS Trigger Failed:', error);
    return {
      success: false,
      error: error.message || 'Unable to send SOS alert.',
    };
  }
}

/**
 * Listens for real-time updates to an active SOS request.
 */
export function monitorActiveSOS(serviceId, callback) {
  return supabase
    .channel(`sos-${serviceId}`)
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'services',
      filter: `id=eq.${serviceId}`,
    }, (payload) => callback(payload.new))
    .subscribe();
}
