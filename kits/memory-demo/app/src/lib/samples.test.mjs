import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_SAMPLES, resolvePick, SAMPLES } from './samples.js';

const LIVE = [
  { id: 'm1', title: 'Collecting postcards', question: SAMPLES[0].question },
  { id: 'm2', title: 'Museum visits', question: SAMPLES[1].question },
  { id: 'm3', title: 'Life with a cat', question: SAMPLES[2].question },
];

test('the signed-out samples are questions only, and few', () => {
  assert.ok(SAMPLES.length > 0 && SAMPLES.length <= MAX_SAMPLES);
  for (const s of SAMPLES) {
    assert.deepEqual(Object.keys(s).sort(), ['question', 'title']);
    assert.ok(s.title && s.question.endsWith('?'));
  }
});

test('a sample picked signed out lands on its own conversation once signed in', () => {
  assert.equal(resolvePick(LIVE, { draft: SAMPLES[2].question, title: SAMPLES[2].title }), 'm3');
  assert.equal(resolvePick(LIVE, { draft: `  ${SAMPLES[1].question}  `, title: '' }), 'm2');
});

test('a typed question keeps the conversation picked in the box', () => {
  assert.equal(resolvePick(LIVE, { draft: 'Where did I travel last spring?', title: 'Museum visits' }), 'm2');
});

test('nothing to go on: the first conversation; an empty list: none', () => {
  assert.equal(resolvePick(LIVE, { draft: 'anything', title: 'A title no longer offered' }), 'm1');
  assert.equal(resolvePick(LIVE), 'm1');
  assert.equal(resolvePick([], { draft: SAMPLES[0].question }), '');
  assert.equal(resolvePick(null), '');
});
