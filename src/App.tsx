import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_PROFILE,
  INITIAL_BASELINE_PLAN,
  PRESET_CITIES,
} from './data/presets';
import { calculateImpactSummary, getAqiCategory } from './utils/impactMath';
import type {
  ChatbotRole,
  ChatMessage,
  ChatSpeedMode,
  CityAirSnapshot,
  HouseholdProfile,
  TailoredPlan,
} from './types/air';
import { TopBar, type ActiveTab } from './components/TopBar';
import { LocationSidebar } from './components/LocationSidebar';
import { DailyPlanView } from './components/DailyPlanView';
import { IndoorHacksView } from './components/IndoorHacksView';
import { ImpactLabView } from './components/ImpactLabView';
import { AskAdvisorView } from './components/AskAdvisorView';
import { ProfileModal } from './components/ProfileModal';
import { ChatbotWidget } from './components/ChatbotWidget';

const STORAGE_KEYS = {
  profile: 'clearwinter_profile_v1',
  adoptedIds: 'clearwinter_adopted_v1',
  households: 'clearwinter_households_v1',
  plan: 'clearwinter_plan_v1',
  air: 'clearwinter_air_v1',
  chat: 'clearwinter_chat_v1',
  chatRole: 'clearwinter_chat_role_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('plan');
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [profile, setProfile] = useState<HouseholdProfile>(() =>
    readStorage<HouseholdProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE)
  );
  const [air, setAir] = useState<CityAirSnapshot>(() =>
    readStorage<CityAirSnapshot>(
      STORAGE_KEYS.air,
      PRESET_CITIES[DEFAULT_PROFILE.city]
    )
  );
  const [plan, setPlan] = useState<TailoredPlan>(() =>
    readStorage<TailoredPlan>(STORAGE_KEYS.plan, INITIAL_BASELINE_PLAN)
  );
  const [adoptedIds, setAdoptedIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.adoptedIds, [
      'act-corsi-filter',
      'act-midday-purge',
    ])
  );
  const [communityHouseholds, setCommunityHouseholds] = useState<number>(() =>
    readStorage<number>(STORAGE_KEYS.households, 100)
  );

  const [isFetchingAir, setIsFetchingAir] = useState(false);
  const [airError, setAirError] = useState<string | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    readStorage<ChatMessage[]>(STORAGE_KEYS.chat, [])
  );
  const [rolePersona, setRolePersona] = useState<ChatbotRole>(() =>
    readStorage<ChatbotRole>(STORAGE_KEYS.chatRole, 'family_health')
  );
  const [speedMode, setSpeedMode] = useState<ChatSpeedMode>('balanced');
  const [isChatWidgetOpen, setIsChatWidgetOpen] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
    } catch {
      // ignore storage quota errors
    }
  }, [profile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.adoptedIds, JSON.stringify(adoptedIds));
    } catch {
      // ignore
    }
  }, [adoptedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.households,
        JSON.stringify(communityHouseholds)
      );
    } catch {
      // ignore
    }
  }, [communityHouseholds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.plan, JSON.stringify(plan));
    } catch {
      // ignore
    }
  }, [plan]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.air, JSON.stringify(air));
    } catch {
      // ignore
    }
  }, [air]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.chat, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.chatRole, JSON.stringify(rolePersona));
    } catch {
      // ignore
    }
  }, [rolePersona]);

  const impact = useMemo(
    () => calculateImpactSummary(adoptedIds, plan.actions, air.pm25),
    [adoptedIds, plan.actions, air.pm25]
  );

  const fetchCityAir = async (cityQuery: string): Promise<CityAirSnapshot | null> => {
    setIsFetchingAir(true);
    setAirError(null);
    try {
      const res = await fetch(
        `/api/air-quality?city=${encodeURIComponent(cityQuery)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not load city air quality.');
      }
      const snapshot = data as CityAirSnapshot;
      setAir(snapshot);
      setProfile((prev) => ({ ...prev, city: cityQuery }));
      return snapshot;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to fetch city air quality.';
      setAirError(message);
      return null;
    } finally {
      setIsFetchingAir(false);
    }
  };

  const generateTailoredPlan = async (
    targetProfile: HouseholdProfile,
    targetAir: CityAirSnapshot
  ) => {
    setIsGeneratingPlan(true);
    setPlanError(null);
    try {
      const res = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile: targetProfile, air: targetAir }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate tailored plan.');
      }
      const newPlan = data as TailoredPlan;
      setPlan(newPlan);
      // Pre-select the top indoor hack & midday routine so impact metrics stay intuitive
      const defaultAdopted = newPlan.actions
        .filter((a) => a.kind === 'indoor_hack' || a.window === 'Midday')
        .slice(0, 2)
        .map((a) => a.id);
      setAdoptedIds(defaultAdopted);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to generate tailored plan.';
      setPlanError(message);
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handleSelectCity = async (cityQuery: string) => {
    const nextAir = await fetchCityAir(cityQuery);
    if (nextAir) {
      const nextProfile = { ...profile, city: cityQuery };
      setProfile(nextProfile);
      await generateTailoredPlan(nextProfile, nextAir);
    }
  };

  const handleSaveProfile = async (
    updated: HouseholdProfile,
    regeneratePlan: boolean
  ) => {
    setIsProfileOpen(false);
    setProfile(updated);

    let activeAir = air;
    if (updated.city.toLowerCase() !== profile.city.toLowerCase()) {
      const fetched = await fetchCityAir(updated.city);
      if (fetched) activeAir = fetched;
    }

    if (regeneratePlan) {
      await generateTailoredPlan(updated, activeAir);
    }
  };

  const handleToggleAdopt = (actionId: string) => {
    setAdoptedIds((prev) =>
      prev.includes(actionId)
        ? prev.filter((id) => id !== actionId)
        : [...prev, actionId]
    );
  };

  const handleSendQuestion = async (question: string) => {
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
      timestampIso: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setIsSendingChat(true);
    setChatError(null);

    try {
      const adoptedTitles = plan.actions
        .filter((a) => adoptedIds.includes(a.id))
        .map((a) => a.title);

      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          profile,
          air,
          adoptedTitles,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
          rolePersona,
          speedMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Advisor request failed.');
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.answer,
        timestampIso: data.answeredAtIso || new Date().toISOString(),
        modelUsed: data.modelUsed,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach advisor.';
      setChatError(message);
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setChatError(null);
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0 });
  };

  const mobileAqiInfo = getAqiCategory(air.usAqi);

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F7F9FB]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenProfile={() => setIsProfileOpen(true)}
      />

      {/* Compact mobile city & AQI status strip */}
      <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
        <div className="min-w-0 truncate">
          <span className="font-semibold text-slate-900">{air.cityName}</span>
          <span className="mx-1.5 text-slate-400" aria-hidden="true">·</span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums">
            AQI {air.usAqi}
          </span>
          <span className="mx-1.5 text-slate-400" aria-hidden="true">·</span>
          <span className="text-slate-600">{mobileAqiInfo.shortLabel}</span>
        </div>
        <a
          href="#location-monitor"
          className="font-medium text-teal-700 whitespace-nowrap shrink-0 hover:underline"
        >
          Switch city
        </a>
      </div>

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex flex-col lg:flex-row items-start gap-6">
        <div id="location-monitor" className="w-full lg:w-[300px] shrink-0 order-2 lg:order-1">
          <LocationSidebar
            air={air}
            profile={profile}
            isFetchingAir={isFetchingAir}
            airError={airError}
            onSelectCity={handleSelectCity}
            onOpenProfile={() => setIsProfileOpen(true)}
          />
        </div>

        <div className="flex-1 min-w-0 w-full order-1 lg:order-2">
          {activeTab === 'plan' && (
            <DailyPlanView
              air={air}
              plan={plan}
              adoptedIds={adoptedIds}
              impact={impact}
              isGenerating={isGeneratingPlan}
              planError={planError}
              onToggleAdopt={handleToggleAdopt}
              onGeneratePlan={() => generateTailoredPlan(profile, air)}
              onOpenIndoorHacks={() => handleSelectTab('indoor')}
            />
          )}

          {activeTab === 'indoor' && (
            <IndoorHacksView
              air={air}
              profile={profile}
              plan={plan}
              adoptedIds={adoptedIds}
              impact={impact}
              onToggleAdopt={handleToggleAdopt}
            />
          )}

          {activeTab === 'impact' && (
            <ImpactLabView
              plan={plan}
              adoptedIds={adoptedIds}
              impact={impact}
              communityHouseholds={communityHouseholds}
              onChangeHouseholds={setCommunityHouseholds}
              onToggleAdopt={handleToggleAdopt}
            />
          )}

          {activeTab === 'advisor' && (
            <AskAdvisorView
              air={air}
              profile={profile}
              messages={messages}
              rolePersona={rolePersona}
              speedMode={speedMode}
              isSending={isSendingChat}
              chatError={chatError}
              onChangeRole={setRolePersona}
              onChangeSpeed={setSpeedMode}
              onSendQuestion={handleSendQuestion}
              onClearChat={handleClearChat}
            />
          )}
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>ClearWinter · Practical winter air quality &amp; low-emission guidance for households</span>
          <span>Live dispersion forecasts via Open-Meteo · Tailored action reasoning via Gemini</span>
        </div>
      </footer>

      {activeTab !== 'advisor' && (
        <ChatbotWidget
          isOpen={isChatWidgetOpen}
          onToggleOpen={setIsChatWidgetOpen}
          air={air}
          profile={profile}
          messages={messages}
          rolePersona={rolePersona}
          speedMode={speedMode}
          isSending={isSendingChat}
          chatError={chatError}
          onChangeRole={setRolePersona}
          onChangeSpeed={setSpeedMode}
          onSendQuestion={handleSendQuestion}
          onClearChat={handleClearChat}
        />
      )}

      <ProfileModal
        isOpen={isProfileOpen}
        profile={profile}
        onClose={() => setIsProfileOpen(false)}
        onSave={handleSaveProfile}
      />
    </div>
  );
}
