const EXTRA_JOB_KEYWORDS = ['Redis', 'Docker', 'PostgreSQL', 'CI/CD', 'TypeScript', 'Microservices'];

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function hasTerm(text, term) {
  const cleanTerm = String(term || '').trim();
  if (!cleanTerm) return false;
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(cleanTerm)}([^a-z0-9]|$)`, 'i').test(text);
}

export function buildTargetKeywords(jobDescription, trackKeywords = [], fallbackKeywords = []) {
  const jdWords = String(jobDescription || '')
    .split(/[\s,.;:()]+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 2);
  const trackPool = Array.isArray(trackKeywords) ? trackKeywords : [];
  const fallbackPool = Array.isArray(fallbackKeywords) ? fallbackKeywords : [];
  const combined = [...(trackPool.length > 0 ? trackPool : fallbackPool)];

  EXTRA_JOB_KEYWORDS.forEach((keyword) => {
    if (
      jdWords.some((word) => word.toLowerCase() === keyword.toLowerCase()) &&
      !combined.some((item) => item.toLowerCase() === keyword.toLowerCase())
    ) {
      combined.push(keyword);
    }
  });

  return combined;
}

export function analyzeAtsMatch(resumeDraft, targetKeywords = []) {
  const resume = String(resumeDraft || '');
  const keywords = Array.isArray(targetKeywords) ? targetKeywords : [];
  const matched = keywords.filter((keyword) => {
    const root = keyword.split(' ')[0];
    return (
      hasTerm(resume, keyword) ||
      (keyword.includes(' ') && root.length > 3 && hasTerm(resume, root))
    );
  });
  const missing = keywords.filter((keyword) => !matched.includes(keyword));
  const score =
    keywords.length > 0
      ? Math.min(100, Math.round((matched.length / keywords.length) * 100))
      : 50;

  return { matched, missing, score };
}
