export function calculateReadiness({
  profile = {},
  roadmap = [],
  completedWeeks = {},
  atsScore = 45,
  interviewScore = null,
} = {}) {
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

  const totalWeeks = roadmap?.length || 12;
  const doneCount = Object.values(completedWeeks || {}).filter(Boolean).length;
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
}
