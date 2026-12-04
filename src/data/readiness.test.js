import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateReadiness } from './readiness.js';

test('readiness combines profile, roadmap, portfolio, and interview scores', () => {
  const readiness = calculateReadiness({
    profile: {
      branch: 'Computer Science & Engineering',
      skills: ['React', 'Node.js'],
      summary: 'Built two full-stack projects for college.',
    },
    roadmap: Array.from({ length: 12 }, (_, index) => ({ week: index + 1 })),
    completedWeeks: { 1: true, 2: true },
    atsScore: 62,
    interviewScore: 75,
  });

  assert.deepEqual(readiness, {
    total: 55,
    profilePct: 100,
    roadmapPct: 17,
    portfolioPct: 62,
    interviewPct: 75,
  });
});

test('readiness uses defaults and clamps individual pillar scores', () => {
  const defaults = calculateReadiness({});
  const clamped = calculateReadiness({
    profile: { branch: '', skills: [], summary: '' },
    roadmap: [],
    completedWeeks: {},
    atsScore: 150,
    interviewScore: -5,
  });

  assert.deepEqual(defaults, {
    total: 27,
    profilePct: 40,
    roadmapPct: 0,
    portfolioPct: 45,
    interviewPct: 40,
  });
  assert.equal(clamped.portfolioPct, 100);
  assert.equal(clamped.interviewPct, 0);
  assert.equal(clamped.total, 31);
});
