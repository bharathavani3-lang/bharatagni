// ─────────────────────────────────────────────
//  BharatAgni – Agni AI Guidance Service
// ─────────────────────────────────────────────

const SAFETY_GUIDES = {
  overheating:
    '1. Pull over safely to the highway shoulder and turn on hazard lights.\n2. Switch off the engine immediately.\n3. Do NOT open the radiator cap while hot.\n4. Wait at least 20 minutes for it to cool before checking coolant.\n5. Use the Garage & Tow section to request a registered nearby mechanic.',
  fuel:
    'Open Fuel & EV from your Home screen to browse registered fuel stations or EV hubs near your live GPS location.',
  'first aid':
    '🚨 For any medical emergency, tap SOS or dial 108 / 112 immediately.\n1. Ensure the scene is safe from traffic.\n2. Do not move an injured person unless in immediate danger.\n3. Apply firm pressure with a clean cloth to active bleeding.\n4. Keep the person warm and calm until help arrives.',
  food:
    'Open Restaurants from your Home screen to find registered highway eateries near your live GPS coordinates.',
  battery:
    '1. Switch off lights, AC, and accessories.\n2. Inspect battery terminals for loose or corroded clamps.\n3. If you have jumper cables, connect carefully to a donor vehicle.\n4. Or request a registered mechanic from Garage & Tow.',
  tyre:
    '1. Pull completely off the road onto flat solid ground.\n2. Turn on hazard lights and place a warning triangle behind your vehicle.\n3. Engage the handbrake and chock the opposite wheel.\n4. Replace with your spare tyre, or book a registered mechanic in Garage & Tow.',
};

export async function askAgni(query) {
  const msg = String(query || '').toLowerCase();

  if (msg.includes('help') || msg.includes('accident') || msg.includes('sos')) {
    return '🚨 If this is an emergency, dial 112 (Unified Emergency) or 108 (Ambulance) immediately, or press the red SOS button on your Home screen to share your live GPS coordinates.';
  }
  if (msg.includes('overheat') || msg.includes('coolant') || msg.includes('engine')) {
    return SAFETY_GUIDES.overheating;
  }
  if (msg.includes('first aid') || msg.includes('bleed') || msg.includes('injur')) {
    return SAFETY_GUIDES['first aid'];
  }
  if (msg.includes('battery') || msg.includes('jump')) {
    return SAFETY_GUIDES.battery;
  }
  if (msg.includes('tyre') || msg.includes('tire') || msg.includes('puncture')) {
    return SAFETY_GUIDES.tyre;
  }
  if (msg.includes('fuel') || msg.includes('petrol') || msg.includes('diesel') || msg.includes('ev')) {
    return SAFETY_GUIDES.fuel;
  }
  if (msg.includes('food') || msg.includes('restaurant') || msg.includes('dhaba') || msg.includes('hungry')) {
    return SAFETY_GUIDES.food;
  }
  return 'I can share roadside safety steps for overheating, flat tyres, dead batteries, and first aid, or point you to live registered partners in BharatAgni. For urgent emergencies, dial 112.';
}

export const QUICK_PROMPTS = [
  { label: '🔧 Car overheating', text: 'My car is overheating on the highway. What should I do?' },
  { label: '⛽ Nearest fuel',    text: 'Where is the nearest petrol station?' },
  { label: '🏥 First aid',       text: 'First aid instructions for road accident injuries?' },
  { label: '🍛 Food nearby',     text: 'How do I find registered restaurants nearby?' },
  { label: '🔋 Battery dead',    text: 'My car battery is completely dead. What are my options?' },
  { label: '🔴 Flat tyre',       text: 'I have a flat tyre on the highway. Step by step help?' },
];


