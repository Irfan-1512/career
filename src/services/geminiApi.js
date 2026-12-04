const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
const PROXY_ENDPOINT = '/.netlify/functions/ai';

async function callStructuredAiJson(userApiKey, prompt, timeoutMs = 14000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const trimmedKey = (userApiKey || '').trim();

  try {
    let rawText = '';

    if (trimmedKey.startsWith('gsk_')) {
      const response = await fetch(GROQ_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${trimmedKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.35,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You are CareerOS. Return ONLY valid JSON matching the exact schema requested.',
            },
            { role: 'user', content: prompt },
          ],
        }),
      });

      if (!response.ok) throw new Error(`Direct Groq HTTP ${response.status}`);
      const data = await response.json();
      rawText = data?.choices?.[0]?.message?.content || '';
    } else if (trimmedKey) {
      const response = await fetch(
        `${GEMINI_ENDPOINT}?key=${encodeURIComponent(trimmedKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.35,
              responseMimeType: 'application/json',
            },
          }),
        }
      );

      if (!response.ok) throw new Error(`Direct Gemini HTTP ${response.status}`);
      const data = await response.json();
      rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const response = await fetch(PROXY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ prompt }),
      });

      if (!response.ok) throw new Error(`Proxy HTTP ${response.status}`);
      const data = await response.json();
      rawText = data?.text || '';
    }

    if (!rawText) throw new Error('Empty payload from AI engine');

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();

    return JSON.parse(cleaned);
  } finally {
    clearTimeout(timer);
  }
}

export async function generateGeminiAnalysis(apiKey, profile) {
  const prompt = `
You are CareerOS, an expert tech placement mentor for college students in India.
Analyze this student profile and return ONLY valid JSON matching the exact schema below.

Student Profile:
- Branch: ${profile.branch || 'CSE'}
- Year: ${profile.year || '2nd Year'}
- Current Skills: ${profile.skills || 'Java, HTML, CSS'}
- Projects / Summary: ${profile.summary || 'Building web projects and practicing DSA'}

Required JSON Schema:
{
  "studentSummary": "2-sentence encouraging, concrete assessment of their current placement standing.",
  "tracks": [
    {
      "id": "track-1",
      "title": "Exact Role Title (e.g., Full-Stack Developer)",
      "matchScore": 88,
      "reasoning": "Why this fits their current skills and branch.",
      "dayToDay": "Concrete daily engineering tasks in this role.",
      "marketDemand": "High Demand (Product & Startups)",
      "avgPackage": "8–16 LPA",
      "matchedSkills": ["Skill1", "Skill2"],
      "missingSkills": ["MissingSkill1", "MissingSkill2", "MissingSkill3"],
      "atsKeywords": ["Keyword1", "Keyword2", "Keyword3", "Keyword4", "Keyword5", "Keyword6"]
    }
  ],
  "skillGap": {
    "readinessSummary": "1-2 sentences explaining the highest-leverage gaps to close.",
    "matched": ["Skill1", "Skill2"],
    "missing": ["MissingSkill1", "MissingSkill2", "MissingSkill3"]
  },
  "roadmap": [
    {
      "week": 1,
      "focusTag": "Foundations",
      "title": "Actionable Week 1 Title",
      "deliverable": "Specific build or problem-solving milestone for Week 1"
    }
  ],
  "projects": [
    {
      "title": "Gap-Closing Project Name",
      "closesGap": "Specific Missing Skill",
      "difficulty": "Intermediate",
      "description": "What it does and why recruiters value it.",
      "stack": ["Tech1", "Tech2", "Tech3"],
      "resumeBullet": "Action-verb resume bullet with quantified impact metric."
    }
  ],
  "atsKeywords": ["Keyword1", "Keyword2", "Keyword3", "Keyword4", "Keyword5", "Keyword6"],
  "interviewQuestions": [
    {
      "id": "q1",
      "type": "Technical Architecture",
      "difficulty": "Intermediate",
      "question": "Role-specific interview question tailored to their stack.",
      "idealHints": [
        "Key technical point 1",
        "Key technical point 2",
        "Trade-off or edge-case mention"
      ]
    }
  ]
}

Rules:
- Provide exactly 3 ranked tracks in "tracks".
- Provide all 12 weeks (week 1 through 12) in "roadmap".
- Provide 3 portfolio projects in "projects".
- Provide 3 interview questions in "interviewQuestions" (2 technical, 1 behavioral).
- Use Indian compensation ranges (LPA) in "avgPackage".
`;

  const parsed = await callStructuredAiJson(apiKey, prompt);

  if (
    !Array.isArray(parsed?.tracks) ||
    parsed.tracks.length === 0 ||
    !Array.isArray(parsed?.roadmap) ||
    parsed.roadmap.length < 12
  ) {
    throw new Error('Incomplete AI schema returned');
  }

  return parsed;
}

export async function evaluateGeminiInterview(
  apiKey,
  question,
  userAnswer,
  roleContext
) {
  const prompt = `
You are a senior technical interviewer hiring for a ${roleContext} role.
Evaluate the candidate's answer and return ONLY valid JSON matching this schema:
{
  "overallScore": 78,
  "strengths": ["Specific strength 1", "Specific strength 2"],
  "improvements": ["Missing concept or improvement 1", "Missing concept or improvement 2"]
}

Question (${question.type}): ${question.question}
Expected Rubric Hints: ${(question.idealHints || []).join('; ')}
Candidate Answer: ${userAnswer}

Rules:
- "overallScore" must be an integer between 0 and 100.
- Keep strengths and improvements concise, specific, and actionable (2 items each).
`;

  const parsed = await callStructuredAiJson(apiKey, prompt, 10000);

  return {
    overallScore:
      typeof parsed?.overallScore === 'number'
        ? Math.min(100, Math.max(0, Math.round(parsed.overallScore)))
        : 72,
    strengths: Array.isArray(parsed?.strengths)
      ? parsed.strengths
      : ['Clear structure and relevant technical vocabulary.'],
    improvements: Array.isArray(parsed?.improvements)
      ? parsed.improvements
      : ['Quantify trade-offs and mention edge-case handling.'],
  };
}
