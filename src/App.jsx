import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { Key, ShieldCheck, CheckCircle2, X, Minimize2 } from 'lucide-react';

const RoomWorld = lazy(() => import('./components/IntroScene'));
import DiscoveryTab from './components/DiscoveryTab';
import RoadmapTab from './components/RoadmapTab';
import PortfolioTab from './components/PortfolioTab';
import InterviewTab from './components/InterviewTab';

import {
  SAMPLE_PROFILE,
  generateFallbackAnalysis,
  evaluateFallbackInterview,
} from './data/fallbackEngine';
import {
  generateGeminiAnalysis,
  evaluateGeminiInterview,
} from './services/geminiApi';

const SESSION_KEY_STORAGE = 'careeros_gemini_key';
const LOCAL_STATE_STORAGE = 'careeros_state_v1';

const DEFAULT_PROFILE = {
  name: '',
  branch: 'Computer Science & Engineering (CSE)',
  year: '2nd Year',
  targetRole: 'Full-Stack Developer',
  skills: [],
  summary: '',
};

function loadSavedState() {
  try {
    const raw = localStorage.getItem(LOCAL_STATE_STORAGE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const MODULE_ORDER = ['discovery', 'roadmap', 'portfolio', 'interview'];

function explainAiError(err) {
  const m = String(err?.message || err);
  if (/401|403/.test(m))
    return 'Your API key was rejected. Open "AI Key" and re-paste it, or clear it to use the built-in AI.';
  if (/429/.test(m))
    return 'The AI rate limit was hit. Wait a minute and retry, or add your own key in "AI Key".';
  if (/abort|timeout/i.test(m))
    return 'The AI took too long. Retry, or shorten your profile summary.';
  if (/Proxy HTTP|502|503|504/.test(m))
    return 'The AI server is busy or not configured. Retry shortly, or add your own key in "AI Key".';
  return 'The AI request failed. Retry, or add your own key in "AI Key".';
}

function getEngineLabel(key) {
  const cleaned = (key || '').trim();
  if (!cleaned) return 'Groq Llama-3.3 Shared';
  if (cleaned.startsWith('gsk_')) return 'Custom Groq Live';
  return 'Custom Gemini Live';
}

export default function App() {
  const saved = useMemo(() => loadSavedState(), []);

  const [activeModule, setActiveModule] = useState(null);

  const [apiKey, setApiKey] = useState(() => {
    try {
      return sessionStorage.getItem(SESSION_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [keyInput, setKeyInput] = useState(apiKey);
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);

  const [profile, setProfile] = useState(saved?.profile || DEFAULT_PROFILE);
  const [analysis, setAnalysis] = useState(
    saved?.analysis || (() => generateFallbackAnalysis(SAMPLE_PROFILE))
  );
  const [selectedTrackIndex, setSelectedTrackIndex] = useState(
    saved?.selectedTrackIndex ?? 0
  );
  const [completedWeeks, setCompletedWeeks] = useState(
    saved?.completedWeeks || {}
  );
  const [atsScore, setAtsScore] = useState(saved?.atsScore ?? 45);
  const [interviewScore, setInterviewScore] = useState(
    saved?.interviewScore ?? null
  );

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiError, setAiError] = useState('');
  const [engineMode, setEngineMode] = useState(() => getEngineLabel(apiKey));

  useEffect(() => {
    if (!isKeyModalOpen && !activeModule) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (isKeyModalOpen) setIsKeyModalOpen(false);
      else setActiveModule(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isKeyModalOpen, activeModule]);

  useEffect(() => {
    try {
      if (apiKey.trim()) {
        sessionStorage.setItem(SESSION_KEY_STORAGE, apiKey.trim());
      } else {
        sessionStorage.removeItem(SESSION_KEY_STORAGE);
      }
    } catch {
      // Ignore storage errors
    }
  }, [apiKey]);

  useEffect(() => {
    try {
      localStorage.setItem(
        LOCAL_STATE_STORAGE,
        JSON.stringify({
          profile,
          analysis,
          selectedTrackIndex,
          completedWeeks,
          atsScore,
          interviewScore,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [
    profile,
    analysis,
    selectedTrackIndex,
    completedWeeks,
    atsScore,
    interviewScore,
  ]);

  const pillarBreakdown = useMemo(() => {
    const skillCount = Array.isArray(profile.skills)
      ? profile.skills.length
      : String(profile.skills || '')
          .split(',')
          .filter(Boolean).length;

    let profileRaw = 40;
    if (profile.branch?.trim()) profileRaw += 15;
    if (skillCount >= 2) profileRaw += 25;
    if (profile.summary?.trim().length > 10) profileRaw += 20;
    const profilePct = Math.min(100, profileRaw);

    const totalWeeks = analysis?.roadmap?.length || 12;
    const doneCount = Object.values(completedWeeks).filter(Boolean).length;
    const roadmapPct = Math.round((doneCount / totalWeeks) * 100);

    const portfolioPct = Math.min(100, Math.max(0, Math.round(atsScore || 0)));
    const interviewPct =
      interviewScore !== null
        ? Math.min(100, Math.max(0, Math.round(interviewScore)))
        : 40;

    const totalWeighted = Math.round(
      profilePct * 0.15 +
        roadmapPct * 0.35 +
        portfolioPct * 0.25 +
        interviewPct * 0.25
    );

    return {
      total: Math.min(100, Math.max(0, totalWeighted)),
      profilePct,
      roadmapPct,
      portfolioPct,
      interviewPct,
    };
  }, [profile, analysis, completedWeeks, atsScore, interviewScore]);

  const runCareerAnalysis = async (targetProfile = profile) => {
    setIsAnalyzing(true);
    setAiError('');
    const normalizedProfile = {
      ...targetProfile,
      skills: Array.isArray(targetProfile.skills)
        ? targetProfile.skills.join(', ')
        : targetProfile.skills,
    };

    try {
      const aiResult = await generateGeminiAnalysis(
        apiKey.trim(),
        normalizedProfile
      );
      setAnalysis(aiResult);
      setEngineMode(getEngineLabel(apiKey));
      setSelectedTrackIndex(0);
    } catch (err) {
      setAiError(explainAiError(err));
      setAnalysis(generateFallbackAnalysis(normalizedProfile));
      setEngineMode('Offline Fallback Engine');
      setSelectedTrackIndex(0);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadSample = async () => {
    const sampleWithArraySkills = {
      ...SAMPLE_PROFILE,
      skills: Array.isArray(SAMPLE_PROFILE.skills)
        ? SAMPLE_PROFILE.skills
        : SAMPLE_PROFILE.skills
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
    };
    setProfile(sampleWithArraySkills);
    setCompletedWeeks({ 1: true, 2: true });
    setAtsScore(62);
    setInterviewScore(75);
    await runCareerAnalysis(sampleWithArraySkills);
  };

  const toggleWeekComplete = (weekNumber) => {
    setCompletedWeeks((prev) => ({
      ...prev,
      [weekNumber]: !prev[weekNumber],
    }));
  };

  const handleEvaluateAnswer = async (question, userAnswer, roleContext) => {
    setAiError('');
    try {
      const res = await evaluateGeminiInterview(
        apiKey.trim(),
        question,
        userAnswer,
        roleContext
      );
      if (typeof res?.overallScore === 'number') {
        setInterviewScore(res.overallScore);
      }
      setEngineMode(getEngineLabel(apiKey));
      return res;
    } catch (err) {
      setAiError(explainAiError(err));
      const fallbackRes = evaluateFallbackInterview(
        question,
        userAnswer,
        roleContext
      );
      if (typeof fallbackRes?.overallScore === 'number') {
        setInterviewScore(fallbackRes.overallScore);
      }
      setEngineMode('Offline Fallback Engine');
      return fallbackRes;
    }
  };

  const handleSaveKey = (e) => {
    e.preventDefault();
    const cleaned = keyInput.trim();
    setApiKey(cleaned);
    setEngineMode(getEngineLabel(cleaned));
    setIsKeyModalOpen(false);
  };

  const activeTrack =
    analysis?.tracks?.[selectedTrackIndex] || analysis?.tracks?.[0];

  const moduleTitles = {
    discovery: 'Study Desk — Career Discovery & Track Matching',
    roadmap: 'West Wall — Skill-Gap & 12-Week Roadmap',
    portfolio: 'East Shelf — Portfolio Builds & ATS Bullet Rewriter',
    interview: 'Studio Booth — AI Mock Interview & Readiness Breakdown',
  };

  return (
    <>
      <h1 className="sr-only">CareerOS: placement career roadmap and mock interview studio</h1>
      <Suspense
        fallback={
          <div className="grid h-screen place-items-center text-sm text-[#8B949E]">
            Loading the studio...
          </div>
        }
      >
      <RoomWorld
        readinessScore={pillarBreakdown.total}
        engineMode={engineMode}
        onLoadSample={handleLoadSample}
        onOpenKeyModal={() => {
          setKeyInput(apiKey);
          setIsKeyModalOpen(true);
        }}
        onSelectStation={(stationKey) => setActiveModule(stationKey)}
        activeModule={activeModule}
      >
        {activeModule && (
          <>
          <div
            aria-hidden="true"
            onClick={() => setActiveModule(null)}
            className="fixed inset-0 z-10 bg-black/60 backdrop-blur-[2px]"
          />
          <div className="fixed inset-x-4 top-20 bottom-20 z-20 flex items-center justify-center pointer-events-none">
            <div className="pointer-events-auto w-full max-w-6xl h-full bg-[#0D1117]/92 backdrop-blur-xl border border-[#30363D] rounded-2xl shadow-2xl flex flex-col overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3 bg-[#161B22] border-b border-[#30363D]">
                <span className="text-xs sm:text-sm font-bold text-[#D4AF37]">
                  {moduleTitles[activeModule]}
                </span>
                <ol aria-label="Steps" className="hidden md:flex items-center gap-1 text-[11px]">
                  {MODULE_ORDER.map((key, i) => (
                    <li key={key} className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setActiveModule(key)}
                        aria-current={activeModule === key ? 'step' : undefined}
                        className={`px-2 py-0.5 rounded-md border ${
                          activeModule === key
                            ? 'bg-[#D4AF37] text-[#0D1117] border-[#D4AF37] font-bold'
                            : 'border-[#30363D] text-[#8B949E] hover:text-[#F0F6FC]'
                        }`}
                      >
                        {i + 1} {key[0].toUpperCase() + key.slice(1)}
                      </button>
                      {i < MODULE_ORDER.length - 1 && (
                        <span aria-hidden="true" className="text-[#8B949E]">→</span>
                      )}
                    </li>
                  ))}
                </ol>
                <button
                  type="button"
                  onClick={() => setActiveModule(null)}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium bg-[#0D1117] hover:border-[#D4AF37] text-[#F0F6FC] border border-[#30363D] transition"
                >
                  <Minimize2 className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Back to 3D Room</span>
                </button>
              </div>

              {aiError && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-3 px-5 py-2 bg-[#F85149]/10 border-b border-[#F85149]/40 text-xs text-[#F0F6FC]"
                >
                  <span>{aiError} Showing offline engine results instead.</span>
                  <button
                    type="button"
                    onClick={() => setAiError('')}
                    aria-label="Dismiss error"
                    className="text-[#8B949E] hover:text-[#F0F6FC]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-5">
                {activeModule === 'discovery' && (
                  <DiscoveryTab
                    profile={profile}
                    setProfile={setProfile}
                    analysis={analysis}
                    selectedTrackIndex={selectedTrackIndex}
                    setSelectedTrackIndex={setSelectedTrackIndex}
                    onAnalyze={() => runCareerAnalysis(profile)}
                    isAnalyzing={isAnalyzing}
                    onNextTab={() => setActiveModule('roadmap')}
                  />
                )}

                {activeModule === 'roadmap' && (
                  <RoadmapTab
                    activeTrack={activeTrack}
                    skillGap={analysis?.skillGap}
                    roadmap={analysis?.roadmap || []}
                    completedWeeks={completedWeeks}
                    onToggleWeek={toggleWeekComplete}
                  />
                )}

                {activeModule === 'portfolio' && (
                  <PortfolioTab
                    activeTrack={activeTrack}
                    projects={analysis?.projects || []}
                    atsKeywords={analysis?.atsKeywords || []}
                    onUpdateAtsScore={(newScore) => setAtsScore(newScore)}
                  />
                )}

                {activeModule === 'interview' && (
                  <InterviewTab
                    activeTrack={activeTrack}
                    questions={analysis?.interviewQuestions || []}
                    onEvaluate={handleEvaluateAnswer}
                    pillarBreakdown={pillarBreakdown}
                  />
                )}
              </div>
            </div>
          </div>
          </>
        )}
      </RoomWorld>
      </Suspense>

      {isKeyModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="key-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#161B22] border border-[#30363D] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Key className="w-5 h-5 text-[#D4AF37]" />
                <h2 id="key-modal-title" className="text-base font-bold text-[#F0F6FC]">
                  AI Engine & API Key
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsKeyModalOpen(false)}
                className="text-[#8B949E] hover:text-[#F0F6FC]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveKey} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#F0F6FC] mb-1.5">
                  Personal Groq (<code className="font-mono">gsk_...</code>) or
                  Gemini (<code className="font-mono">AIza...</code>) Key
                  (Optional)
                </label>
                <input
                  type="password"
                  autoFocus
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  placeholder="Leave blank to use built-in Groq AI, or paste gsk_... / AIza..."
                  className="w-full px-3.5 py-2 rounded-lg bg-[#0D1117] border border-[#30363D] font-mono text-sm text-[#F0F6FC] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="flex items-center gap-2 text-[11px] text-[#F0F6FC] bg-[#2EA043]/15 border border-[#2EA043]/40 rounded-lg px-3 py-2">
                <ShieldCheck className="w-4 h-4 text-[#2EA043] shrink-0" />
                <span>
                  Active engine: <strong className="text-[#D4AF37]">{engineMode}</strong>. Any personal key is stored only in{' '}
                  <code className="font-mono">sessionStorage</code>.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsKeyModalOpen(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#8B949E] hover:text-[#F0F6FC]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#D4AF37] hover:bg-[#c5a02e] text-[#0D1117]"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Save & Activate</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
