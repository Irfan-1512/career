import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateFallbackInterview, generateFallbackAnalysis } from './fallbackEngine.js';

test('sample fallback analysis returns complete, ranked career guidance', () => {
  const analysis = generateFallbackAnalysis();

  assert.equal(analysis.tracks.length, 3);
  assert.equal(analysis.roadmap.length, 12);
  assert.equal(analysis.projects.length, 3);
  assert.equal(analysis.interviewQuestions.length, 3);
  assert.deepEqual(
    analysis.tracks.map((track) => track.matchScore),
    [...analysis.tracks.map((track) => track.matchScore)].sort((a, b) => b - a)
  );
  assert.ok(analysis.tracks.every((track) => track.matchScore >= 58 && track.matchScore <= 96));
});

test('role fit improves when the profile includes the required skills', () => {
  const startingAnalysis = generateFallbackAnalysis({ skills: [] });
  const strongerAnalysis = generateFallbackAnalysis({
    skills: ['React', 'Node.js', 'MySQL', 'TypeScript', 'Docker', 'Redis', 'REST APIs', 'CI/CD'],
  });
  const startingFit = startingAnalysis.tracks.find((track) => track.id === 'fullstack').matchScore;
  const strongerFit = strongerAnalysis.tracks.find((track) => track.id === 'fullstack').matchScore;

  assert.ok(strongerFit > startingFit);
  assert.equal(strongerFit, 96);
});

test('fallback analysis accepts comma-separated skills', () => {
  const analysis = generateFallbackAnalysis({ skills: 'React, Node.js, MySQL' });
  const fullStack = analysis.tracks.find((track) => track.id === 'fullstack');

  assert.ok(fullStack.matchedSkills.includes('React'));
  assert.ok(fullStack.matchedSkills.includes('Node.js'));
});

test('offline interview evaluation stays in range and returns feedback', () => {
  const question = { idealHints: ['Explain how Redis caching works.'] };
  const emptyAnswer = evaluateFallbackInterview(question, '');
  const detailedAnswer = evaluateFallbackInterview(
    question,
    'I would use Redis cache with a TTL, add a SQL index, and measure API latency before and after.'
  );

  assert.equal(emptyAnswer.overallScore, 35);
  assert.ok(detailedAnswer.overallScore > emptyAnswer.overallScore);
  assert.ok(detailedAnswer.overallScore <= 96);
  assert.equal(detailedAnswer.strengths.length, 2);
  assert.equal(detailedAnswer.improvements.length, 2);
  assert.match(detailedAnswer.improvements[1], /Redis caching/);
});
