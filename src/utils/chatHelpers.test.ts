import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGeminiChatHistory,
  CHATBOT_ROLES,
  resolveChatModel,
} from './chatHelpers';

test('resolveChatModel routes balanced vs fast modes to valid Gemini models', () => {
  assert.equal(resolveChatModel('balanced'), 'gemini-4-hydrogen');
  assert.equal(resolveChatModel('fast'), 'gemini-3.1-flash-lite');
});

test('CHATBOT_ROLES defines specific system instructions for all three roles', () => {
  assert.ok(CHATBOT_ROLES.family_health.systemInstruction.includes('Family Health Guide'));
  assert.ok(CHATBOT_ROLES.indoor_engineer.systemInstruction.includes('Indoor Air Specialist'));
  assert.ok(CHATBOT_ROLES.community_organizer.systemInstruction.includes('Community Organizer'));
});

test('buildGeminiChatHistory maps assistant to model and caps recent turns', () => {
  const history = buildGeminiChatHistory([
    { role: 'user', content: 'Hi' },
    { role: 'assistant', content: 'Hello! How can I help?' },
    { role: 'user', content: '   ' },
    { role: 'user', content: 'Is 2 PM safe?' },
  ]);

  assert.equal(history.length, 3);
  assert.equal(history[0].role, 'user');
  assert.equal(history[1].role, 'model');
  assert.equal(history[2].parts[0].text, 'Is 2 PM safe?');
});
