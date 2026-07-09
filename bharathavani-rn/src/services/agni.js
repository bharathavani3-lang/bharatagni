// ─────────────────────────────────────────────
//  BharatAgni – Agni AI Service (Local Offline)
// ─────────────────────────────────────────────

const MOCK_ANSWERS = {
  'overheating': '🙏 Namaste ji! If your car is overheating:\n1. Pull over safely to the shoulder.\n2. Turn off the engine immediately.\n3. DO NOT open the radiator cap while hot.\n4. Wait 20 mins for it to cool.\n5. Check coolant levels.\n\nWould you like me to book a nearby mechanic for you?',
  'fuel': 'Nearby fuel stations are available every 15-20km on this highway. I can see a Petrol/CNG pump about 4.5km ahead of you. Stay on the left lane to exit safely.',
  'first aid': '🚨 IMPORTANT: If there is a medical emergency, please press the RED SOS button now.\n\nFirst Aid Steps:\n1. Ensure the scene is safe.\n2. Do not move the victim unless there is danger of fire.\n3. Apply pressure to any bleeding wounds.\n4. Keep the victim warm and calm.\n\nHelp is being dispatched if you press SOS.',
  'route': 'You are currently on the NH-44. The road ahead to Hyderabad is clear with a 12-minute delay at the next toll plaza.',
  'food': 'There is a highly rated Dhaba "Shiva International" about 2km ahead. They have clean washrooms and authentic highway food.',
  'battery': 'If your battery is dead:\n1. Check if lights were left on.\n2. Try jump-starting if you have cables.\n3. Check terminal connections for corrosion.\n\nI can book a "FuelGo" partner to come jump-start your vehicle.',
  'tyre': 'Flat Tyre Help:\n1. Pull far onto the shoulder.\n2. Use hazard lights and hazard triangle (30m behind).\n3. Use the jack on solid ground.\n4. Replace with spare.\n\nNeed a mechanic? I can dispatch one to your location.',
};

export async function askAgni(query, history = [], locationContext = {}) {
  // Simulate backend processing delay
  await new Promise(r => setTimeout(r, 1500));

  const msg = query.toLowerCase();
  let response = "🙏 Namaste ji! I am Agni, your BharatAgni highway companion. I have scanned your local perimeter. ";

  if (msg.includes('help') || msg.includes('accident') || msg.includes('sos')) {
    response += "Emergency vector caught. Please press the RED visual SOS beacon immediately to alert highway patrol.";
  } else if (msg.includes('tire') || msg.includes('tyre') || msg.includes('mechanic') || msg.includes('overheat')) {
    response += "Mechanical troubleshooting logged. I recommend booking the nearby 'Garage Mechanic' module from your dashboard.";
  } else if (msg.includes('food') || msg.includes('hungry') || msg.includes('dhaba')) {
    response += "Fueling & Food nodes identified. Check the 'Food / Refreshments' section for the nearest certified Highway Dhaba.";
  } else {
    response += "Your transit lanes look operational. Continue tracking updates safely via the dashboard map UI.";
  }

  return response;
}


export const QUICK_PROMPTS = [
  { label: '🔧 Car overheating',    text: 'My car is overheating on the highway. What should I do?' },
  { label: '⛽ Nearest fuel',       text: 'Where is the nearest petrol station on this highway?' },
  { label: '🏥 First aid',          text: 'First aid instructions for road accident injuries?' },
  { label: '🛣️ Route to Hyderabad', text: 'Best route to Hyderabad from my current location?' },
  { label: '🍛 Food nearby',        text: 'Any good dhabas or restaurants nearby on the highway?' },
  { label: '🔋 Battery dead',       text: 'My car battery is completely dead. What are my options?' },
  { label: '🔴 Flat tyre',          text: 'I have a flat tyre on the highway. Step by step help?' },
];


