async function tryGroq(prompt, groqKey, timeoutMs) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${groqKey}`,
    },
    body: JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      temperature: 0.35,
      max_tokens: 3500,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are CareerOS, a precise technical placement mentor. Always output valid JSON matching the exact schema requested.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || `Groq HTTP ${response.status}`);
  }

  const text = data?.choices?.[0]?.message?.content || '';
  if (!text) throw new Error('Empty Groq payload');
  return text;
}

async function tryGemini(prompt, geminiKey, timeoutMs) {
  const endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

  const response = await fetch(`${endpoint}?key=${encodeURIComponent(geminiKey)}`, {
    method: 'POST',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 3500,
        temperature: 0.35,
        responseMimeType: 'application/json',
      },
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error?.message || `Gemini HTTP ${response.status}`);
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!text) throw new Error('Empty Gemini payload');
  return text;
}

const MAX_PROMPT_CHARS = 8000;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 8;
const FUNCTION_BUDGET_MS = 9500; // Netlify's default limit is 10s
const hits = new Map();

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

function isRateLimited(ip) {
  const now = Date.now();
  if (hits.size > 500) hits.clear();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_REQUESTS_PER_WINDOW;
}

// Set ALLOWED_ORIGIN in Netlify env vars, e.g. https://your-site.netlify.app
function isAllowedOrigin(req) {
  const allowed = process.env.ALLOWED_ORIGIN;
  if (!allowed) return true; // not configured: allow (local dev)
  return req.headers.get('origin') === allowed;
}

export default async (req) => {
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;

  if (req.method === 'GET') {
    return new Response(
      JSON.stringify({
        status: 'CareerOS AI Proxy Online',
        groqConfigured: Boolean(groqKey),
        geminiConfigured: Boolean(geminiKey),
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method Not Allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!isAllowedOrigin(req)) return json({ error: 'Forbidden origin' }, 403);

  const ip =
    req.headers.get('x-nf-client-connection-ip') ||
    req.headers.get('x-forwarded-for') ||
    'unknown';
  if (isRateLimited(ip)) {
    return json({ error: 'Too many requests. Wait a minute and retry.' }, 429);
  }

  if (!groqKey && !geminiKey) {
    return new Response(
      JSON.stringify({ error: 'Neither GROQ_API_KEY nor GEMINI_API_KEY is configured' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    const { prompt } = await req.json();
    if (typeof prompt !== 'string' || !prompt.trim()) {
      return json({ error: 'Missing prompt' }, 400);
    }
    if (prompt.length > MAX_PROMPT_CHARS) {
      return json({ error: 'Prompt too long' }, 413);
    }
    const startedAt = Date.now();

    if (groqKey) {
      try {
        const text = await tryGroq(prompt, groqKey, 6500);
        return new Response(JSON.stringify({ text, provider: 'groq' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (groqErr) {
        console.warn('Groq failed, failing over to Gemini:', groqErr.message);
      }
    }

    if (geminiKey) {
      const remaining = Math.max(1500, FUNCTION_BUDGET_MS - (Date.now() - startedAt));
      const text = await tryGemini(prompt, geminiKey, remaining);
      return new Response(JSON.stringify({ text, provider: 'gemini' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    throw new Error('Primary Groq failed and no Gemini backup key configured');
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message || 'All AI providers failed' }),
      { status: 502, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
