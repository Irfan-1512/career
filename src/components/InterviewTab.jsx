import React, { useState } from 'react';
import {
  MessageSquare,
  Send,
  Lightbulb,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Award,
} from 'lucide-react';

export default function InterviewTab({
  activeTrack,
  questions,
  onEvaluate,
  pillarBreakdown,
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [showHints, setShowHints] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const currentQuestion = questions[selectedIdx] || questions[0];

  const handleSelectQuestion = (idx) => {
    setSelectedIdx(idx);
    setAnswer('');
    setFeedback(null);
    setShowHints(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!answer.trim() || !currentQuestion) return;

    setIsEvaluating(true);
    try {
      const result = await onEvaluate(
        currentQuestion,
        answer,
        activeTrack?.title || 'Full-Stack Developer'
      );
      setFeedback(result);
    } finally {
      setIsEvaluating(false);
    }
  };

  const scoreOutOfTen = feedback
    ? (feedback.overallScore / 10).toFixed(1)
    : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left Column: Mock Interview Simulator */}
      <section className="lg:col-span-7 space-y-4">
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="text-lg font-bold text-[#F0F6FC]">
                Mock Interview Simulator
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              {questions.map((q, idx) => (
                <button
                  key={q.id || idx}
                  type="button"
                  onClick={() => handleSelectQuestion(idx)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold transition ${
                    selectedIdx === idx
                      ? 'bg-[#D4AF37] text-[#0D1117]'
                      : 'bg-[#0D1117] text-[#8B949E] border border-[#30363D] hover:text-[#F0F6FC]'
                  }`}
                >
                  Q{idx + 1}
                </button>
              ))}
            </div>
          </div>

          {currentQuestion && (
            <div className="rounded-xl bg-[#0D1117] border border-[#30363D] p-4 mb-4">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#D4AF37]">
                  {currentQuestion.type}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#161B22] text-[#D29922] border border-[#30363D]">
                  {currentQuestion.difficulty ||
                    (selectedIdx === 0
                      ? 'Intermediate'
                      : selectedIdx === 1
                      ? 'Hard'
                      : 'Behavioral')}
                </span>
              </div>
              <p className="text-sm sm:text-base font-medium text-[#F0F6FC] leading-relaxed">
                {currentQuestion.question}
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#F0F6FC] mb-1.5">
                Your Answer
              </label>
              <textarea
                rows={5}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Explain your architecture, trade-offs, complexity, or STAR situation-action-result..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0D1117] border border-[#30363D] text-sm text-[#F0F6FC] placeholder-[#8B949E] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowHints((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[#0D1117] hover:bg-[#30363D]/40 text-[#F0F6FC] border border-[#30363D] transition"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>
                  {showHints ? 'Hide Ideal Answer Hint' : 'Ideal Answer Hint'}
                </span>
              </button>

              <button
                type="submit"
                disabled={isEvaluating || !answer.trim()}
                aria-describedby="submit-hint"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-[#D4AF37] hover:bg-[#c5a02e] text-[#0D1117] transition disabled:opacity-50"
              >
                {isEvaluating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Scoring Response...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Submit Answer</span>
                  </>
                )}
              </button>
            </div>
            {!answer.trim() && !isEvaluating && (
              <p id="submit-hint" className="text-[11px] text-[#8B949E]">
                Type your answer above to enable Submit.
              </p>
            )}
          </form>

          {/* Ideal Answer Hint Drawer */}
          {showHints && currentQuestion?.idealHints && (
            <div className="mt-4 p-4 rounded-xl bg-[#0D1117] border border-[#D4AF37]/50">
              <div className="text-xs font-mono font-semibold text-[#D4AF37] mb-2">
                Ideal Answer Rubric:
              </div>
              <ul className="space-y-1.5 text-xs text-[#F0F6FC]/90 list-disc pl-4">
                {currentQuestion.idealHints.map((hint, i) => (
                  <li key={i}>{hint}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Instant Feedback Card */}
          {feedback && (
            <div className="mt-5 pt-5 border-t border-[#30363D] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#D4AF37]">
                  Evaluation Result
                </span>
                <span className="px-3 py-1 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/50 font-mono text-sm font-bold text-[#D4AF37]">
                  Score: {scoreOutOfTen} / 10
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-[#0D1117] border border-[#2EA043]/40">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#2EA043] mb-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Strengths</span>
                  </div>
                  <ul className="space-y-1 text-xs text-[#F0F6FC]/90 list-disc pl-4">
                    {feedback.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-xl bg-[#0D1117] border border-[#F85149]/40">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F85149] mb-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Missing Concepts</span>
                  </div>
                  <ul className="space-y-1 text-xs text-[#F0F6FC]/90 list-disc pl-4">
                    {feedback.improvements.map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Right Column: 4-Pillar Global Readiness Breakdown */}
      <section className="lg:col-span-5">
        <div className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#D4AF37]" />
              <h3 className="text-base font-bold text-[#F0F6FC]">
                4-Pillar Readiness Breakdown
              </h3>
            </div>
            <span className="text-xl font-mono font-extrabold text-[#D4AF37] tabular-nums">
              {pillarBreakdown?.total ?? 0}%
            </span>
          </div>

          <p className="text-xs text-[#8B949E] mb-4">
            Weighted live across your entire CareerOS workspace:
          </p>

          <div className="space-y-4">
            {[
              {
                label: 'Profile & Track Selected (15%)',
                val: pillarBreakdown?.profilePct ?? 0,
              },
              {
                label: '12-Week Roadmap Completion (35%)',
                val: pillarBreakdown?.roadmapPct ?? 0,
              },
              {
                label: 'Portfolio & ATS Optimization (25%)',
                val: pillarBreakdown?.portfolioPct ?? 0,
              },
              {
                label: 'Mock Interview Performance (25%)',
                val: pillarBreakdown?.interviewPct ?? 0,
              },
            ].map((item, idx) => (
              <div key={idx}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#F0F6FC]">{item.label}</span>
                  <span className="font-mono font-bold text-[#D4AF37] tabular-nums">
                    {item.val}%
                  </span>
                </div>
                <div className="w-full h-2 bg-[#0D1117] border border-[#30363D] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#D4AF37] transition-all duration-500"
                    style={{ width: `${item.val}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}