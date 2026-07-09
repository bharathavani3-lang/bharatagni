import { supabase } from './supabase';
import { getCurrentLocation } from './location';

/**
 * Triggers a high-priority SOS emergency event in Supabase.
 */
export async function triggerSOS(userId, profile, options = {}) {
  try {
    const coords = await getCurrentLocation();
    
    const sosPayload = {
      service_type: 'sos',
      status: 'requested',
      latitude: coords.latitude,
      longitude: coords.longitude,
      customer_id: userId,
      customer_profile: {
        name: profile.name || 'Anonymous User',
        phone: profile.phone || '',
        triggered_by: options.triggeredBy || 'button',
        audio_url: options.audioUrl || (options.triggeredBy === 'voice' ? 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' : null),
        audio_simulated: options.triggeredBy === 'voice'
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
      message: '⚠️ AMBULANCE & PATROL SQUAD NOTIFIED NEARBY!'
    };
  } catch (error) {
    console.error('SOS Trigger Failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Listens for updates to an active SOS request.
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

