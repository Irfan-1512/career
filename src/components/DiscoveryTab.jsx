import React, { useState, useEffect } from 'react';
import {
  User,
  Sparkles,
  TrendingUp,
  IndianRupee,
  CheckCircle2,
  ArrowRight,
  Loader2,
} from 'lucide-react';

const ANALYSIS_STEPS = [
  'Reading your profile...',
  'Matching career tracks...',
  'Building your 12-week roadmap...',
  'Writing portfolio ideas...',
];

export default function OverviewTab({
  profile,
  setProfile,
  analysis,
  selectedTrackIndex,
  setSelectedTrackIndex,
  onAnalyze,
  isAnalyzing,
  onNextTab,
}) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isAnalyzing) {
      setStep(0);
      return;
    }
    const t = setInterval(
      () => setStep((s) => Math.min(s + 1, ANALYSIS_STEPS.length - 1)),
      3000
    );
    return () => clearInterval(t);
  }, [isAnalyzing]);

  const handleChange = (field, value) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onAnalyze();
  };

  const tracks = analysis?.tracks || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Student Profile Input (5 cols) */}
      <section className="lg:col-span-5 bg-[#161B22] border border-slate-800 rounded-2xl p-6 shadow-lg">
        <div className="flex items-center gap-2.5 mb-1">
          <User className="w-5 h-5 text-[#D4AF37]" />
          <h2 className="text-lg font-bold text-white">Student Profile</h2>
        </div>
        <p className="text-xs text-slate-400 mb-5">
          Enter your branch, current stack, and placement goal—or click{' '}
          <span className="text-[#D4AF37] font-medium">Load Sample</span> in the
          header for an instant demo.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="e.g., Irfan Ali"
                className="w-full px-3.5 py-2 rounded-lg bg-[#0D1117] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Academic Year
              </label>
              <select
                value={profile.year}
                onChange={(e) => handleChange('year', e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-[#0D1117] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Branch / Stream
              </label>
              <input
                type="text"
                value={profile.branch}
                onChange={(e) => handleChange('branch', e.target.value)}
                placeholder="e.g., CSE / IT / ECE"
                className="w-full px-3.5 py-2 rounded-lg bg-[#0D1117] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Target Role
              </label>
              <input
                type="text"
                value={profile.targetRole}
                onChange={(e) => handleChange('targetRole', e.target.value)}
                placeholder="e.g., Full-Stack Developer"
                className="w-full px-3.5 py-2 rounded-lg bg-[#0D1117] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#D4AF37]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Current Skills & Tech Stack
            </label>
            <input
              type="text"
              value={profile.skills}
              onChange={(e) => handleChange('skills', e.target.value)}
              placeholder="Java, Node.js, React, MySQL, DSA..."
              className="w-full px-3.5 py-2 rounded-lg bg-[#0D1117] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Placement Goal & Context
            </label>
            <textarea
              rows={3}
              value={profile.summary}
              onChange={(e) => handleChange('summary', e.target.value)}
              placeholder="Briefly describe your target timeline, projects built, or areas you want to strengthen..."
              className="w-full px-3.5 py-2 rounded-lg bg-[#0D1117] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <button
            type="submit"
            disabled={isAnalyzing}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#D4AF37] hover:bg-[#c5a02e] text-[#0D1117] transition shadow-md disabled:opacity-60"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{ANALYSIS_STEPS[step]}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generate Career Blueprint</span>
              </>
            )}
          </button>

          {isAnalyzing && (
            <div
              role="progressbar"
              aria-label="Analysis progress (estimated)"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(((step + 1) / ANALYSIS_STEPS.length) * 100)}
              className="h-1.5 w-full rounded-full bg-[#30363D] overflow-hidden"
            >
              <div
                className="h-full bg-[#D4AF37] transition-all duration-700"
                style={{ width: `${((step + 1) / ANALYSIS_STEPS.length) * 100}%` }}
              />
            </div>
          )}
        </form>
      </section>

      {/* Right Column: 3 Matched Career Tracks (7 cols) */}
      <section className="lg:col-span-7 space-y-4">
        <div className="bg-[#161B22] border border-slate-800 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h2 className="text-lg font-bold text-white">
              Matched Career Tracks
            </h2>
            <span className="text-xs text-[#D4AF37] font-medium">
              Select a track to calibrate your 12-week roadmap
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            {analysis?.studentSummary}
          </p>
        </div>

        <div className="space-y-3.5">
          {tracks.map((track, idx) => {
            const isSelected = idx === selectedTrackIndex;
            return (
              <div
                key={track.id || idx}
                onClick={() => setSelectedTrackIndex(idx)}
                role="button"
                aria-pressed={isSelected}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTrackIndex(idx);
                  }
                }}
                className={`cursor-pointer rounded-2xl p-5 border transition ${
                  isSelected
                    ? 'bg-[#161B22] border-[#D4AF37] shadow-lg shadow-[#D4AF37]/5'
                    : 'bg-[#161B22]/75 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                        Track #{idx + 1}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#D4AF37]/15 text-[#F3E5AB] border border-[#D4AF37]/40">
                          <CheckCircle2 className="w-3 h-3 text-[#D4AF37]" />
                          Active Focus
                        </span>
                      )}
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                      {track.title}
                    </h3>
                  </div>

                  <div className="text-right">
                    <div className="text-2xl font-extrabold text-[#D4AF37] tabular-nums">
                      {track.matchScore}%
                    </div>
                    <div className="text-[11px] text-slate-400">Role Fit</div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-3.5">
                  {track.reasoning}
                </p>

                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 pt-3 border-t border-slate-800/80">
                  <span className="inline-flex items-center gap-1.5 bg-[#0D1117] px-2.5 py-1 rounded-lg border border-slate-800">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    {track.marketDemand}
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-[#0D1117] px-2.5 py-1 rounded-lg border border-slate-800">
                    <IndianRupee className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {track.avgPackage}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onNextTab}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#161B22] hover:bg-slate-800 text-[#F3E5AB] border border-[#D4AF37]/50 transition"
          >
            <span>Inspect Skill Gaps & 12-Week Roadmap</span>
            <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
          </button>
        </div>
      </section>
    </div>
  );
}