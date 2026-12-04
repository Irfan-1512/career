import React from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  CheckSquare,
  Square,
  Calendar,
  Target,
} from 'lucide-react';

const PHASES = [
  {
    title: 'Phase 1: Foundations (Weeks 1–4)',
    range: [1, 4],
  },
  {
    title: 'Phase 2: Core Stack & Projects (Weeks 5–8)',
    range: [5, 8],
  },
  {
    title: 'Phase 3: Interview Prep & Polish (Weeks 9–12)',
    range: [9, 12],
  },
];

export default function RoadmapTab({
  activeTrack,
  skillGap,
  roadmap,
  completedWeeks,
  onToggleWeek,
}) {
  const matched =
    activeTrack?.matchedSkills?.length > 0
      ? activeTrack.matchedSkills
      : skillGap?.matched || [];
  const missing =
    activeTrack?.missingSkills?.length > 0
      ? activeTrack.missingSkills
      : skillGap?.missing || [];

  const completedCount = Object.values(completedWeeks).filter(Boolean).length;
  const totalWeeks = roadmap.length || 12;
  const completionPct = Math.round((completedCount / totalWeeks) * 100);

  return (
    <div className="space-y-6">
      {/* Skill-Gap Diff */}
      <section className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-[#D4AF37]">
              Skill-Gap Diff
            </span>
            <h2 className="text-xl font-bold text-[#F0F6FC]">
              {activeTrack?.title || 'Full-Stack Developer'}
            </h2>
          </div>

          <div className="flex items-center gap-2 bg-[#0D1117] border border-[#30363D] px-3.5 py-2 rounded-xl">
            <Target className="w-4 h-4 text-[#D4AF37]" />
            <span className="text-xs text-[#8B949E]">
              Completed:{' '}
              <strong className="font-mono text-[#D4AF37]">
                {completedCount}/{totalWeeks} ({completionPct}%)
              </strong>
            </span>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#8B949E] mb-5">
          {skillGap?.readinessSummary}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Skills You Have (#2EA043 Emerald) */}
          <div className="rounded-xl bg-[#0D1117] border border-[#2EA043]/40 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#2EA043] mb-3">
              <CheckCircle2 className="w-4 h-4" />
              <span>Skills You Have ({matched.length})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {matched.map((skill, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg text-xs font-mono bg-[#2EA043]/15 text-[#F0F6FC] border border-[#2EA043]/50"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          {/* Missing Industry Requirements (#F85149 Coral) */}
          <div className="rounded-xl bg-[#0D1117] border border-[#F85149]/40 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F85149] mb-3">
              <AlertTriangle className="w-4 h-4" />
              <span>Missing Industry Requirements ({missing.length})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {missing.map((skill, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg text-xs font-mono bg-[#F85149]/15 text-[#F0F6FC] border border-[#F85149]/50"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 12-Week Checklist Grouped into 3 Spec Phases */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#D4AF37]" />
            <h3 className="text-lg font-bold text-[#F0F6FC]">
              12-Week Execution Checklist
            </h3>
          </div>
          <span className="text-xs text-[#8B949E]">
            Check off milestones to update Placement Readiness live
          </span>
        </div>

        {PHASES.map((phase) => {
          const phaseWeeks = roadmap.filter(
            (w) => w.week >= phase.range[0] && w.week <= phase.range[1]
          );
          if (phaseWeeks.length === 0) return null;

          return (
            <div key={phase.title} className="space-y-3">
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#D4AF37] border-b border-[#30363D] pb-1.5">
                {phase.title}
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {phaseWeeks.map((item) => {
                  const isDone = Boolean(completedWeeks[item.week]);
                  return (
                    <div
                      key={item.week}
                      onClick={() => onToggleWeek(item.week)}
                      role="checkbox"
                      aria-checked={isDone}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onToggleWeek(item.week);
                        }
                      }}
                      className={`cursor-pointer rounded-2xl p-4 border transition flex flex-col justify-between focus:outline-none focus:ring-2 focus:ring-[#D4AF37] ${
                        isDone
                          ? 'bg-[#161B22] border-[#2EA043]'
                          : 'bg-[#161B22] border-[#30363D] hover:border-[#D4AF37]/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-mono font-bold text-[#D4AF37]">
                            WEEK {item.week}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#0D1117] text-[#8B949E] border border-[#30363D]">
                            {item.focusTag}
                          </span>
                        </div>

                        <h5
                          className={`text-sm font-bold mb-2 ${
                            isDone
                              ? 'line-through text-[#8B949E]'
                              : 'text-[#F0F6FC]'
                          }`}
                        >
                          {item.title}
                        </h5>
                        <p className="text-xs text-[#8B949E] leading-relaxed">
                          {item.deliverable}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-[#30363D] flex items-center justify-between text-xs">
                        <span
                          className={
                            isDone
                              ? 'text-[#2EA043] font-semibold'
                              : 'text-[#8B949E]'
                          }
                        >
                          {isDone ? 'Completed' : 'Mark Complete'}
                        </span>
                        {isDone ? (
                          <CheckSquare className="w-4 h-4 text-[#2EA043]" />
                        ) : (
                          <Square className="w-4 h-4 text-[#8B949E]" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}