export const SAMPLE_PROFILE = {
  name: 'Aarav Sharma',
  branch: 'Computer Science & Engineering (CSE)',
  year: '3rd Year',
  targetRole: 'Full-Stack Developer',
  skills: ['Java', 'Node.js', 'React', 'MySQL', 'DSA', 'Git'],
  summary:
    'Built a Job Application Tracker with Node.js & MySQL and a mobile-first React recipe app. Solved 200+ DSA problems in Java and participated in college hackathons.',
};

const TRACK_TEMPLATES = [
  {
    id: 'fullstack',
    title: 'Full-Stack Developer',
    baseScore: 84,
    requiredSkills: [
      'React',
      'Node.js',
      'MySQL',
      'TypeScript',
      'Docker',
      'Redis',
      'REST APIs',
      'CI/CD',
    ],
    reasoning:
      'Strong alignment with your React frontend and Node.js/SQL backend experience. Adding TypeScript, Redis caching, and Docker makes your profile product-company ready.',
    dayToDay:
      'Building end-to-end React interfaces, designing REST/GraphQL Node.js services, optimizing SQL queries, and shipping containerized features.',
    marketDemand: 'High Demand (Product & SaaS)',
    avgPackage: '8–18 LPA',
    atsKeywords: [
      'React',
      'Node.js',
      'REST APIs',
      'PostgreSQL',
      'Docker',
      'Redis',
      'TypeScript',
      'CI/CD',
    ],
  },
  {
    id: 'backend',
    title: 'Backend Software Engineer',
    baseScore: 79,
    requiredSkills: [
      'Java',
      'Node.js',
      'MySQL',
      'System Design',
      'Redis',
      'Docker',
      'Microservices',
      'Kafka',
    ],
    reasoning:
      'Your foundation in Java, DSA, and relational databases translates directly to high-throughput backend engineering roles.',
    dayToDay:
      'Architecting low-latency APIs, implementing caching and message queues, tuning database indexes, and ensuring service reliability.',
    marketDemand: 'High Demand (Fintech & Core Tech)',
    avgPackage: '10–22 LPA',
    atsKeywords: [
      'Java',
      'Node.js',
      'MySQL',
      'Redis',
      'Docker',
      'Microservices',
      'System Design',
      'REST APIs',
    ],
  },
  {
    id: 'ai-engineer',
    title: 'Applied AI & Full-Stack Engineer',
    baseScore: 74,
    requiredSkills: [
      'Python',
      'Node.js',
      'React',
      'RAG Pipelines',
      'Vector DBs',
      'FastAPI',
      'Prompt Engineering',
      'Docker',
    ],
    reasoning:
      'Combines your full-stack shipping speed with LLM orchestration, RAG pipelines, and AI agent workflows increasingly sought by startups.',
    dayToDay:
      'Integrating LLM APIs with structured outputs, building semantic search over vector databases, and deploying full-stack AI copilots.',
    marketDemand: 'Surging (AI Startups & R&D)',
    avgPackage: '10–24 LPA',
    atsKeywords: [
      'Python',
      'FastAPI',
      'RAG',
      'Vector DB',
      'LLM APIs',
      'React',
      'Node.js',
      'Docker',
    ],
  },
];

const ROADMAP_12_WEEKS = [
  {
    week: 1,
    focusTag: 'Foundations',
    title: 'TypeScript & Clean API Contracts',
    deliverable: 'Migrate one Node.js + React module to strict TypeScript with Zod validation.',
  },
  {
    week: 2,
    focusTag: 'Foundations',
    title: 'Advanced SQL Indexing & Query Tuning',
    deliverable: 'Add composite indexes and EXPLAIN query benchmarks to your DBMS project.',
  },
  {
    week: 3,
    focusTag: 'Foundations',
    title: 'Core DSA Patterns (Trees, Graphs, DP)',
    deliverable: 'Solve 25 curated BFS/DFS, sliding window, and dynamic programming problems.',
  },
  {
    week: 4,
    focusTag: 'Foundations',
    title: 'Auth Security & Rate Limiting',
    deliverable: 'Implement JWT refresh-token rotation and Redis-backed rate limiting.',
  },
  {
    week: 5,
    focusTag: 'Core Stack',
    title: 'Redis Caching & Background Queues',
    deliverable: 'Cut API p95 latency by caching hot database reads in Redis.',
  },
  {
    week: 6,
    focusTag: 'Core Stack',
    title: 'Dockerizing Multi-Service Apps',
    deliverable: 'Write a multi-stage Dockerfile and docker-compose setup for app + DB.',
  },
  {
    week: 7,
    focusTag: 'Core Stack',
    title: 'Flagship Gap-Closing Build (Part 1)',
    deliverable: 'Ship real-time WebSocket notifications and role-based access control.',
  },
  {
    week: 8,
    focusTag: 'Core Stack',
    title: 'Automated Testing & GitHub Actions CI/CD',
    deliverable: 'Add Jest/Supertest integration tests running automatically on every push.',
  },
  {
    week: 9,
    focusTag: 'Interview Prep',
    title: 'Low-Level & High-Level System Design',
    deliverable: 'Design URL shortener, rate limiter, and notification service architectures.',
  },
  {
    week: 10,
    focusTag: 'Interview Prep',
    title: 'ATS Resume Overhaul & Quantified Bullets',
    deliverable: 'Achieve 80%+ ATS keyword match across 3 target job descriptions.',
  },
  {
    week: 11,
    focusTag: 'Interview Prep',
    title: 'Timed Technical & Behavioral Mock Loops',
    deliverable: 'Complete 4 full mock interviews covering DSA, project deep-dives, and STAR stories.',
  },
  {
    week: 12,
    focusTag: 'Interview Prep',
    title: 'Off-Campus Outreach & Placement Sprint',
    deliverable: 'Publish live demo links, architecture READMEs, and submit 25 targeted applications.',
  },
];

export function generateFallbackAnalysis(profile = SAMPLE_PROFILE) {
  const userSkills = Array.isArray(profile.skills)
    ? profile.skills
    : String(profile.skills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const lowerUserSkills = userSkills.map((s) => s.toLowerCase());

  const tracks = TRACK_TEMPLATES.map((tpl) => {
    const matchedSkills = tpl.requiredSkills.filter((req) =>
      lowerUserSkills.some(
        (u) => u.includes(req.toLowerCase()) || req.toLowerCase().includes(u)
      )
    );
    const missingSkills = tpl.requiredSkills.filter(
      (req) => !matchedSkills.includes(req)
    );

    const dynamicScore = Math.min(
      96,
      Math.max(58, tpl.baseScore - missingSkills.length * 2 + matchedSkills.length * 3)
    );

    return {
      ...tpl,
      matchScore: dynamicScore,
      matchedSkills: matchedSkills.length > 0 ? matchedSkills : userSkills.slice(0, 3),
      missingSkills,
    };
  }).sort((a, b) => b.matchScore - a.matchScore);

  const primaryTrack = tracks[0];

  return {
    studentSummary: `Based on your ${profile.year || 'current'} ${
      profile.branch || 'CSE'
    } profile and ${
      userSkills.length || 4
    } core skills, you are strongly positioned for ${
      primaryTrack.title
    } roles once you close ${primaryTrack.missingSkills.slice(0, 3).join(', ')}.`,
    tracks,
    skillGap: {
      readinessSummary: `You already have solid fundamentals in ${primaryTrack.matchedSkills.join(
        ', '
      )}. Closing ${primaryTrack.missingSkills
        .slice(0, 3)
        .join(', ')} will unlock top product & startup shortlists.`,
      matched: primaryTrack.matchedSkills,
      missing: primaryTrack.missingSkills,
    },
    roadmap: ROADMAP_12_WEEKS,
    projects: [
      {
        title: 'Distributed Placement & API Analytics Engine',
        closesGap: primaryTrack.missingSkills[0] || 'Redis & Docker',
        difficulty: 'Intermediate',
        description:
          'Containerized full-stack tracker with Redis caching, rate-limited REST endpoints, and live latency telemetry.',
        stack: ['Node.js', 'React', 'PostgreSQL', 'Redis', 'Docker'],
        resumeBullet:
          'Engineered a containerized full-stack analytics platform with Redis caching and indexed PostgreSQL queries, cutting p95 API latency by 42%.',
      },
      {
        title: 'Real-Time Collaborative Code & Interview Room',
        closesGap: primaryTrack.missingSkills[1] || 'TypeScript & WebSockets',
        difficulty: 'Intermediate',
        description:
          'Low-latency collaborative workspace with WebSocket room sync, role-based JWT auth, and automated CI/CD deployment.',
        stack: ['TypeScript', 'React', 'Node.js', 'WebSockets', 'GitHub Actions'],
        resumeBullet:
          'Architected a real-time collaborative interview workspace in TypeScript and WebSockets supporting 200+ concurrent sessions with zero message loss.',
      },
      {
        title: 'AI Resume & JD Semantic Matcher',
        closesGap: 'LLM Integration & Vector Search',
        difficulty: 'Advanced',
        description:
          'Structured resume parser and job-description gap analyzer using embeddings and deterministic fallback scoring.',
        stack: ['Python', 'FastAPI', 'React', 'Gemini API'],
        resumeBullet:
          'Built an AI-powered resume optimization pipeline using structured LLM outputs and keyword scoring, boosting ATS match rates by 31%.',
      },
    ],
    atsKeywords: primaryTrack.atsKeywords,
    interviewQuestions: [
      {
        id: 'q1',
        type: 'Backend & System Design',
        difficulty: 'Intermediate',
        question:
          'How would you design a rate limiter and caching layer for a high-traffic Node.js + SQL placement portal?',
        idealHints: [
          'Use Redis with sliding-window or token-bucket counters for O(1) rate checks.',
          'Apply cache-aside pattern with TTL invalidation on database writes.',
          'Handle cache stampede and graceful fallback if Redis is temporarily unavailable.',
        ],
      },
      {
        id: 'q2',
        type: 'Database & Performance',
        difficulty: 'Hard',
        question:
          'A dashboard query filtering by user_id, status, and created_at takes 1.8 seconds. How do you diagnose and optimize it?',
        idealHints: [
          'Run EXPLAIN ANALYZE to inspect full table scans vs. index usage.',
          'Create a composite B-Tree index ordered by selectivity: (user_id, status, created_at).',
          'Avoid SELECT * and implement cursor-based pagination instead of large OFFSETs.',
        ],
      },
      {
        id: 'q3',
        type: 'Behavioral (STAR)',
        difficulty: 'Behavioral',
        question:
          'Tell me about a time a project broke right before a hackathon or submission deadline and how you resolved it.',
        idealHints: [
          'Situation & Task: Briefly state the deadline stakes and failure mode.',
          'Action: Explain how you isolated the root cause and built a deterministic fallback.',
          'Result: Quantify the outcome (on-time demo, zero downtime, lessons institutionalized).',
        ],
      },
    ],
  };
}

export function evaluateFallbackInterview(
  question,
  userAnswer,
  roleContext = 'Full-Stack Developer'
) {
  const cleanAnswer = String(userAnswer || '').trim();
  const words = cleanAnswer.split(/\s+/).filter(Boolean);
  const lower = cleanAnswer.toLowerCase();

  const technicalTerms = [
    'redis',
    'cache',
    'index',
    'latency',
    'complexity',
    'o(1)',
    'o(n)',
    'jwt',
    'docker',
    'database',
    'sql',
    'api',
    'trade-off',
    'fallback',
    'scale',
    'ttl',
    'pagination',
    'star',
    'result',
    'metric',
  ];

  const matchedTerms = technicalTerms.filter((t) => lower.includes(t));
  const lengthScore = Math.min(40, Math.round((words.length / 45) * 40));
  const keywordScore = Math.min(45, matchedTerms.length * 9);
  const baseScore = words.length >= 12 ? 15 : 5;

  const overallScore = Math.min(96, Math.max(35, baseScore + lengthScore + keywordScore));

  const strengths = [];
  if (matchedTerms.length > 0) {
    strengths.push(
      `Applied relevant ${roleContext} concepts (${matchedTerms.slice(0, 4).join(', ')}).`
    );
  } else {
    strengths.push('Addressed the core prompt directly with a coherent explanation.');
  }

  if (words.length >= 30) {
    strengths.push('Provided sufficient depth and step-by-step reasoning.');
  } else {
    strengths.push('Kept the response concise and easy to follow.');
  }

  const improvements = [
    words.length < 30
      ? 'Expand your answer with concrete architecture steps and edge-case handling.'
      : 'Quantify expected impact (e.g., latency reduction %, throughput, or time complexity).',
    question?.idealHints?.[0]
      ? `Explicitly cover: ${question.idealHints[0]}`
      : 'Mention trade-offs between consistency, latency, and operational complexity.',
  ];

  return {
    overallScore,
    strengths,
    improvements,
  };
}
