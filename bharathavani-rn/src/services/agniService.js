// ─────────────────────────────────────────────
//  BharatAgni – AgniService (Claude AI chat, voice commands, quick prompts)
// ─────────────────────────────────────────────

import { askAgni, QUICK_PROMPTS } from './agni';

export const agniService = {
  QUICK_PROMPTS,

  // Claude AI chat assistant endpoint
  async askClaude(query, history = [], locationContext = {}) {
    return askAgni(query, history, locationContext);
  },

  // Simulated Voice Command recognition and parsing
  async parseVoiceCommand(audioFilePath) {
    console.log('[AgniService] Processing voice command from:', audioFilePath);
    await new Promise(resolve => setTimeout(resolve, 1800)); // processing delay
    
    // Simulate recognition result
    const simulatedTranscripts = [
      "Help! I have a flat tyre",
      "Find nearby fuel stations",
      "I need a mechanic immediately",
      "What should I do, engine is overheating"
    ];
    
    const randomTranscript = simulatedTranscripts[Math.floor(Math.random() * simulatedTranscripts.length)];
    return {
      success: true,
      transcript: randomTranscript,
      confidence: 0.96
    };
  },

  // Get quick contextual tips based on driving status
  getQuickTips(drivingSpeed) {
    if (drivingSpeed > 80) {
      return "⚠️ High speed detected on NH-44. Maintain a 3-second safe braking gap.";
    }
    return "💡 Keep left to exits for fuel stations and certified resting dhabas.";
  }
};

export default agniService;
