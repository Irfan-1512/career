import React, { useState, useMemo } from 'react';
import {
  FolderGit2,
  FileCheck2,
  Copy,
  Check,
  Wand2,
  Sparkles,
} from 'lucide-react';

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const hasTerm = (text, term) =>
  new RegExp(`(^|[^a-z0-9])${esc(term)}([^a-z0-9]|$)`, 'i').test(text);

export default function PortfolioTab({
  activeTrack,
  projects,
  atsKeywords,
  onUpdateAtsScore,
}) {
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [jobDescription, setJobDescription] = useState(
    'Looking for a Full-Stack Developer skilled in Node.js, React, PostgreSQL, REST APIs, Redis caching, Docker, CI/CD, and system design.'
  );
  const [resumeDraft, setResumeDraft] = useState(
    'Built a web application for tracking student job applications using Node.js and MySQL. Created REST APIs and added login authentication.'
  );
  const [rewrittenBullets, setRewrittenBullets] = useState([]);

  const targetKeywords = useMemo(() => {
    const jdWords = jobDescription
      .split(/[\s,.;:()/]+/)
      .map((w) => w.trim())
      .filter((w) => w.length > 2);

    const basePool =
      activeTrack?.atsKeywords?.length > 0
        ? activeTrack.atsKeywords
        : atsKeywords || [];

    const combined = [...basePool];
    ['Redis', 'Docker', 'PostgreSQL', 'CI/CD', 'TypeScript', 'Microservices'].forEach(
      (tech) => {
        if (
          jdWords.some((w) => w.toLowerCase() === tech.toLowerCase()) &&
          !combined.some((c) => c.toLowerCase() === tech.toLowerCase())
        ) {
          combined.push(tech);
        }
      }
    );
    return combined;
  }, [jobDescription, activeTrack, atsKeywords]);

  const atsAnalysis = useMemo(() => {
    const matched = targetKeywords.filter((kw) => {
      const root = kw.split(' ')[0];
      return (
        hasTerm(resumeDraft, kw) ||
        (kw.includes(' ') && root.length > 3 && hasTerm(resumeDraft, root))
      );
    });
    const missing = targetKeywords.filter((kw) => !matched.includes(kw));
    const score =
      targetKeywords.length > 0
        ? Math.min(100, Math.round((matched.length / targetKeywords.length) * 100))
        : 50;

    return { matched, missing, score };
  }, [resumeDraft, targetKeywords]);

  const handleCopy = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(id);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // clipboard blocked: do not claim success
    }
  };

  const handleRewriteBullet = () => {
    const topMissing = atsAnalysis.missing.slice(0, 3);

    const coreText = resumeDraft.trim().replace(/\.$/, '');
    const lowerCore =
      coreText.charAt(0).toLowerCase() + coreText.slice(1);

    const variants = [
      `Built ${lowerCore}${topMissing.length ? `, using ${topMissing.join(', ')}` : ''}, improving [metric] by [X%] for [N] users.`,
      `Developed ${lowerCore} with [security or optimization you actually implemented], reducing [metric] by [X%].`,
    ];

    setRewrittenBullets(variants);
    onUpdateAtsScore?.(atsAnalysis.score);
  };

  return (
    <div className="space-y-6">
      {/* Tailored Portfolio Projects */}
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <FolderGit2 className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="text-lg font-bold text-[#F0F6FC]">
              Tailored Gap-Closing Portfolio Projects
            </h2>
          </div>
          <span className="text-xs text-[#8B949E]">
            Calibrated for{' '}
            <strong className="text-[#D4AF37]">
              {activeTrack?.title || 'Target Track'}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {projects.map((proj, idx) => (
            <div
              key={idx}
              className="bg-[#161B22] border border-[#30363D] rounded-2xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#D4AF37]/15 text-[#D4AF37] border border-[#D4AF37]/40">
                    Closes: {proj.closesGap}
                  </span>
                  <span className="text-[11px] font-mono text-[#8B949E]">
                    {proj.difficulty}
                  </span>
                </div>

                <h3 className="text-base font-bold text-[#F0F6FC] mb-2">
                  {proj.title}
                </h3>
                <p className="text-xs text-[#8B949E] leading-relaxed mb-3">
                  {proj.description}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {(proj.stack || []).map((tech, tIdx) => (
                    <span
                      key={tIdx}
                      className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#0D1117] text-[#F0F6FC] border border-[#30363D]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-[#0D1117] border border-[#30363D] rounded-xl p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#D4AF37]">
                    Sample Resume Bullet
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(proj.resumeBullet, `proj-${idx}`)}
                    className="inline-flex items-center gap-1 text-[11px] text-[#8B949E] hover:text-[#F0F6FC]"
                  >
                    {copiedIdx === `proj-${idx}` ? (
                      <>
                        <Check className="w-3 h-3 text-[#2EA043]" />
                        <span className="text-[#2EA043]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs text-[#F0F6FC]/90 italic leading-relaxed">
                  "{proj.resumeBullet}"
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ATS Bullet Rewriter & Scorer */}
      <section className="bg-[#161B22] border border-[#30363D] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-[#D4AF37]" />
            <h3 className="text-lg font-bold text-[#F0F6FC]">
              ATS Bullet Rewriter & Keyword Fit Scorer
            </h3>
          </div>

          <div className="flex items-center gap-2.5 bg-[#0D1117] border border-[#30363D] px-3.5 py-1.5 rounded-xl">
            <span className="text-xs text-[#8B949E]">ATS Keyword Fit:</span>
            <span className="text-base font-mono font-extrabold text-[#D4AF37] tabular-nums">
              {atsAnalysis.score}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#F0F6FC] mb-1">
                Target Job Description Snippet
              </label>
              <textarea
                rows={2}
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste key requirements from the job description..."
                className="w-full px-3.5 py-2 rounded-xl bg-[#0D1117] border border-[#30363D] text-xs sm:text-sm text-[#F0F6FC] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F0F6FC] mb-1">
                Your Current Resume Bullet
              </label>
              <textarea
                rows={3}
                value={resumeDraft}
                onChange={(e) => setResumeDraft(e.target.value)}
                placeholder="Paste your existing project or internship bullet..."
                className="w-full px-3.5 py-2 rounded-xl bg-[#0D1117] border border-[#30363D] text-sm text-[#F0F6FC] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <button
              type="button"
              onClick={handleRewriteBullet}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#D4AF37] hover:bg-[#c5a02e] text-[#0D1117] transition"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Rewrite & Boost ATS Score</span>
            </button>

            {rewrittenBullets.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <p className="text-[11px] text-[#8B949E]">
                  Replace the [brackets] with your real numbers, and keep only technologies you actually used.
                </p>
                {rewrittenBullets.map((bullet, bIdx) => (
                  <div
                    key={bIdx}
                    className="p-3.5 rounded-xl bg-[#0D1117] border border-[#D4AF37]/50"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#D4AF37]">
                        <Sparkles className="w-3 h-3" />
                        Action-Driven Rewrite #{bIdx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(bullet, `rw-${bIdx}`)}
                        className="inline-flex items-center gap-1 text-[11px] text-[#8B949E] hover:text-[#F0F6FC]"
                      >
                        {copiedIdx === `rw-${bIdx}` ? (
                          <>
                            <Check className="w-3 h-3 text-[#2EA043]" />
                            <span className="text-[#2EA043]">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-[#F0F6FC] leading-relaxed">
                      {bullet}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#0D1117] border border-[#30363D] rounded-xl p-4 space-y-3">
            <div>
              <div className="text-xs font-semibold text-[#2EA043] mb-2">
                Matched Keywords ({atsAnalysis.matched.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {atsAnalysis.matched.length > 0 ? (
                  atsAnalysis.matched.map((kw, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#2EA043]/15 text-[#F0F6FC] border border-[#2EA043]/50"
                    >
                      {kw}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#8B949E]">
                    No keywords matched yet.
                  </span>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-[#30363D]">
              <div className="text-xs font-semibold text-[#F85149] mb-2">
                Missing Keywords ({atsAnalysis.missing.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {atsAnalysis.missing.map((kw, i) => (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#F85149]/15 text-[#F0F6FC] border border-[#F85149]/50"
                  >
                    + {kw}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}