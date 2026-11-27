import React, { useEffect, useRef, useState } from 'react';
import { Send, Loader2, AlertCircle, RotateCcw } from 'lucide-react';
import type {
  ChatMessage,
  ChatbotRole,
  ChatSpeedMode,
  CityAirSnapshot,
  HouseholdProfile,
} from '../types/air';
import { CHATBOT_ROLES } from '../utils/chatHelpers';
import { findBestVentilationWindow } from '../utils/impactMath';

interface AskAdvisorViewProps {
  air: CityAirSnapshot;
  profile: HouseholdProfile;
  messages: ChatMessage[];
  rolePersona: ChatbotRole;
  speedMode: ChatSpeedMode;
  isSending: boolean;
  chatError: string | null;
  onChangeRole: (role: ChatbotRole) => void;
  onChangeSpeed: (speed: ChatSpeedMode) => void;
  onSendQuestion: (question: string) => void;
  onClearChat: () => void;
}

export const AskAdvisorView: React.FC<AskAdvisorViewProps> = ({
  air,
  profile,
  messages,
  rolePersona,
  speedMode,
  isSending,
  chatError,
  onChangeRole,
  onChangeSpeed,
  onSendQuestion,
  onClearChat,
}) => {
  const [input, setInput] = useState('');
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const bestWindow = findBestVentilationWindow(air.hourly);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const starterPrompts = [
    `Is it safe for a family walk in ${air.cityName} between ${bestWindow.startLabel} and ${bestWindow.endLabel}?`,
    `What is the fastest low-cost way to cut indoor PM2.5 in a ${profile.homeType.replace('_', ' ')}?`,
    'How does skipping one evening wood fire change PM2.5 on our street?',
    'Draft a friendly, neighborly message asking school pickup drivers to turn off idling engines.',
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    onSendQuestion(input.trim());
    setInput('');
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[580px]">
      <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900">
            Community &amp; Household Air Quality Advisor
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Grounded in {air.cityName} conditions (US AQI {air.usAqi}, PM2.5 {air.pm25} µg/m³) and your {profile.householdSize}-person household profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label htmlFor="advisor-role-select" className="sr-only">
            Advisor role
          </label>
          <select
            id="advisor-role-select"
            value={rolePersona}
            onChange={(e) => onChangeRole(e.target.value as ChatbotRole)}
            className="px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-700"
          >
            {Object.values(CHATBOT_ROLES).map((role) => (
              <option key={role.id} value={role.id}>
                {role.label}
              </option>
            ))}
          </select>

          <div
            role="group"
            aria-label="Advisor response mode"
            className="flex items-center p-0.5 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              onClick={() => onChangeSpeed('balanced')}
              aria-pressed={speedMode === 'balanced'}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                speedMode === 'balanced'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Standard
            </button>
            <button
              type="button"
              onClick={() => onChangeSpeed('fast')}
              aria-pressed={speedMode === 'fast'}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                speedMode === 'fast'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fast
            </button>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Starter Questions */}
      <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-2">
        {starterPrompts.map((prompt, idx) => (
          <button
            key={idx}
            type="button"
            disabled={isSending}
            onClick={() => onSendQuestion(prompt)}
            className="text-left px-3 py-1.5 text-xs text-slate-700 bg-white border border-slate-200 hover:border-teal-700 hover:text-teal-900 rounded-lg transition-colors disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Conversation History */}
      <div
        className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[460px]"
        aria-live="polite"
      >
        {messages.length === 0 ? (
          <div className="py-8 text-center max-w-md mx-auto">
            <p className="text-sm font-medium text-slate-900">
              Ask a practical question about winter smog or community action
            </p>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Pick one of the suggested prompts above or ask about commute timing, school recess guidelines, DIY filtration, or neighborhood outreach.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))
        )}

        {isSending && (
          <div className="flex justify-start">
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs text-slate-600 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-teal-700" aria-hidden="true" />
              <span>Analyzing local air conditions and impact...</span>
            </div>
          </div>
        )}
        <div ref={threadEndRef} />
      </div>

      {chatError && (
        <div
          role="alert"
          className="mx-6 mb-3 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{chatError}</span>
        </div>
      )}

      {/* Question Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-slate-200 flex items-center gap-3"
      >
        <label htmlFor="advisor-question-input" className="sr-only">
          Ask the air quality advisor a question
        </label>
        <input
          id="advisor-question-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about outdoor windows, masks, indoor filters, or community swaps..."
          className="flex-1 px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>Send</span>
        </button>
      </form>
    </section>
  );
};
