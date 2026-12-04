import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeAtsMatch, buildTargetKeywords } from './portfolioScoring.js';

test('job description adds relevant extra keywords without duplicating track terms', () => {
  const keywords = buildTargetKeywords(
    'Looking for Redis, Docker, PostgreSQL, CI/CD, and TypeScript.',
    ['React', 'Redis'],
    ['Java']
  );

  assert.deepEqual(keywords, ['React', 'Redis', 'Docker', 'PostgreSQL', 'CI/CD', 'TypeScript']);
});

test('fallback keywords are used when the selected track has none', () => {
  assert.deepEqual(
    buildTargetKeywords('Java developer', [], ['Java', 'Spring']),
    ['Java', 'Spring']
  );
});

test('ATS matching uses whole terms and calculates the percentage', () => {
  const result = analyzeAtsMatch(
    'Built APIs with React and Node.js for a student project.',
    ['React', 'Node.js', 'Docker', 'CI/CD']
  );

  assert.deepEqual(result, {
    matched: ['React', 'Node.js'],
    missing: ['Docker', 'CI/CD'],
    score: 50,
  });
});

test('ATS matching avoids partial-word matches', () => {
  const result = analyzeAtsMatch('Built a Preact landing page.', ['React']);

  assert.deepEqual(result.matched, []);
  assert.deepEqual(result.missing, ['React']);
  assert.equal(result.score, 0);
});

test('multiword ATS keywords can match their main term and empty lists use the neutral score', () => {
  assert.equal(analyzeAtsMatch('Designed a system for the portal.', ['system design']).score, 100);
  assert.equal(analyzeAtsMatch('Any resume text', []).score, 50);
});
