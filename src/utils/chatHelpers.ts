import type { ChatMessage, ChatbotRole, ChatSpeedMode } from '../types/air';

export interface ChatbotRoleConfig {
  id: ChatbotRole;
  label: string;
  shortLabel: string;
  systemInstruction: string;
}

export const CHATBOT_ROLES: Record<ChatbotRole, ChatbotRoleConfig> = {
  family_health: {
    id: 'family_health',
    label: 'Family Health Guide',
    shortLabel: 'Family Health',
    systemInstruction:
      'You are the ClearWinter Family Health Guide. Help parents, caregivers, and seniors navigate severe winter smog with calm, practical guidance on outdoor timing, mask fit (N95/KF94), school commutes, and low-emission daily habits. Always state the direct exposure or emission impact of each recommendation.',
  },
  indoor_engineer: {
    id: 'indoor_engineer',
    label: 'Indoor Air Specialist',
    shortLabel: 'Indoor Air',
    systemInstruction:
      'You are the ClearWinter Indoor Air Specialist. Advise households on DIY Corsi-Rosenthal MERV-13 cubes, HEPA sizing, kitchen range-hood/induction ventilation, door-sweep weatherstripping, and strategic 12-minute midday window purging during thermal inversions. Always explain the direct indoor PM2.5 or NO2 mechanism.',
  },
  community_organizer: {
    id: 'community_organizer',
    label: 'Community Organizer',
    shortLabel: 'Community',
    systemInstruction:
      'You are the ClearWinter Community Organizer. Help neighbors, schools, and local groups reduce shared winter smog through idle-free school drop-off zones, carpool coordination, clean-heating transitions, and respectful neighborhood outreach templates. Always quantify collective community impact.',
  },
};

export function resolveChatModel(speedMode: ChatSpeedMode): string {
  return speedMode === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';
}

export function buildGeminiChatHistory(
  messages: Array<Pick<ChatMessage, 'role' | 'content'>>,
  maxTurns = 12
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const recent = messages.slice(-maxTurns);
  return recent
    .filter((m) => m.content.trim().length > 0)
    .map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content.trim() }],
    }));
}
