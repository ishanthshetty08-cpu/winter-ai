import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type {
  ChatMessage,
  ChatbotRole,
  ChatSpeedMode,
  CityAirSnapshot,
  HouseholdProfile,
} from '../types/air';
import { CHATBOT_ROLES } from '../utils/chatHelpers';
import { findBestVentilationWindow } from '../utils/impactMath';

interface ChatbotWidgetProps {
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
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

export const ChatbotWidget: React.FC<ChatbotWidgetProps> = ({
  isOpen,
  onToggleOpen,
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
    if (isOpen) {
      threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages.length, isSending]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onToggleOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onToggleOpen]);

  const quickPrompts: Record<ChatbotRole, string[]> = {
    family_health: [
      `Is ${bestWindow.startLabel}–${bestWindow.endLabel} safe for outdoor play in ${air.cityName}?`,
      'What mask works best for a 6-year-old walking to school?',
    ],
    indoor_engineer: [
      `How long does a MERV-13 cube take to clean ${air.pm25} µg/m³ air?`,
      `Best way to vent a ${profile.homeType.replace('_', ' ')} without letting smog in?`,
    ],
    community_organizer: [
      'Draft a polite 3-sentence school pickup no-idling note.',
      'How do we motivate neighbors to pause wood fires during alerts?',
    ],
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    onSendQuestion(input.trim());
    setInput('');
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end">
      {isOpen && (
        <section
          aria-label="ClearWinter Gemini Chatbot"
          data-testid="chatbot-drawer"
          className="mb-3 w-[calc(100vw-2rem)] sm:w-[400px] h-[540px] max-h-[78vh] bg-white border border-slate-200 rounded-xl shadow-xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold truncate">
                ClearWinter Assistant
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                {air.cityName} · AQI {air.usAqi} · {CHATBOT_ROLES[rolePersona].shortLabel}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={onClearChat}
                  aria-label="Clear chat history"
                  title="Clear conversation"
                  className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                aria-label="Close ClearWinter Assistant"
                className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Role & Response Speed Controls */}
          <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
            <div className="flex-1 min-w-0">
              <label htmlFor="widget-role-select" className="sr-only">
                Chatbot role
              </label>
              <select
                id="widget-role-select"
                value={rolePersona}
                onChange={(e) => onChangeRole(e.target.value as ChatbotRole)}
                className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-md focus:outline-none focus:border-teal-700"
              >
                {Object.values(CHATBOT_ROLES).map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

            <div
              role="group"
              aria-label="Response speed mode"
              className="flex items-center p-0.5 bg-slate-200/80 rounded-md shrink-0"
            >
              <button
                type="button"
                onClick={() => onChangeSpeed('balanced')}
                aria-pressed={speedMode === 'balanced'}
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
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
                className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  speedMode === 'fast'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Fast
              </button>
            </div>
          </div>

          {/* Scrollable Message Thread */}
          <div
            data-testid="chatbot-thread"
            className="flex-1 p-4 space-y-3 overflow-y-auto"
            aria-live="polite"
          >
            {messages.length === 0 ? (
              <div className="space-y-3 py-2">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Ask anything about {air.cityName} winter smog, safe outdoor windows, indoor filters, or neighborhood low-emission swaps.
                </p>
                <div className="space-y-1.5">
                  {quickPrompts[rolePersona].map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isSending}
                      onClick={() => onSendQuestion(prompt)}
                      className="w-full text-left px-3 py-2 text-xs text-slate-700 bg-slate-50 border border-slate-200 hover:border-teal-700 hover:text-teal-900 rounded-lg transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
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
              <div className="flex items-start">
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2">
                  <Loader2
                    className="w-3.5 h-3.5 animate-spin text-teal-700"
                    aria-hidden="true"
                  />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
            <div ref={threadEndRef} />
          </div>

          {chatError && (
            <div
              role="alert"
              className="mx-3.5 mb-2 p-2.5 bg-red-50 border border-red-200 rounded-lg text-[11px] text-red-800 flex items-start gap-2"
            >
              <AlertCircle
                className="w-3.5 h-3.5 text-red-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{chatError}</span>
            </div>
          )}

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-slate-200 bg-white flex items-center gap-2"
          >
            <label htmlFor="chatbot-widget-input" className="sr-only">
              Message ClearWinter Assistant
            </label>
            <input
              id="chatbot-widget-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a follow-up question..."
              className="flex-1 min-w-0 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-teal-700 focus:ring-1 focus:ring-teal-700"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
              className="inline-flex items-center justify-center px-3 py-2 min-h-[36px] text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors shrink-0 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Launcher Button */}
      <button
        type="button"
        onClick={() => onToggleOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close ClearWinter Chatbot' : 'Open ClearWinter Chatbot'}
        className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-xl shadow-lg border border-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-teal-700"
      >
        <MessageSquare className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
        <span>{isOpen ? 'Hide Assistant' : 'Ask Assistant'}</span>
        {messages.length > 0 && !isOpen && (
          <span className="font-mono text-xs text-teal-300 tabular-nums">
            · {messages.length}
          </span>
        )}
      </button>
    </div>
  );
};
