import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryTool, recalled, recallQuery, toolAnswer } from './recall.js';

const ANSWER = {
  results: [
    { score: 0.9, record: { id: 'rec_1', title: 'New role', content: [{ type: 'text', text: 'I lead a team of five engineers now.' }], time: '2023-05-02T10:00:00Z' } },
    { score: 0.7, record: { id: 'rec_2', title: '', content: 'Moved to the platform group in March.' } },
    { score: 0.5, record: { id: 'rec_3', title: 'Same', content: 'Same' } },
    { score: 0.4, record: { id: 'rec_4', title: 'Fourth' } },
  ],
  context: 'assembled',
};

test('the memory tool is named whatever prefix the runtime gives it', () => {
  assert.equal(memoryTool('memory_recall'), 'memory_recall');
  assert.equal(memoryTool('mcp__memories__memory_recall'), 'memory_recall');
  assert.equal(memoryTool('mcp__memories__memory_list'), 'memory_list');
  assert.equal(memoryTool('Bash'), '');
  assert.equal(memoryTool(undefined), '');
});

test('a recall result is read plain, wrapped in content blocks, or wrapped twice', () => {
  const plain = JSON.stringify(ANSWER);
  const wrapped = JSON.stringify([{ type: 'text', text: plain }]);
  const twice = JSON.stringify({ content: [{ type: 'text', text: wrapped }] });
  for (const r of [plain, wrapped, twice, `Result: ${plain}`]) {
    assert.equal(toolAnswer(r)?.results?.length, 4, r.slice(0, 30));
  }
});

test('what a recall found: the count, the first few, the time, no repeated text', () => {
  const got = recalled(JSON.stringify(ANSWER));
  assert.equal(got.count, 4);
  assert.deepEqual(got.items, [
    { title: 'New role', text: 'I lead a team of five engineers now.', time: '2023-05-02' },
    { title: '', text: 'Moved to the platform group in March.', time: '' },
    { title: 'Same', text: '', time: '' },
  ]);
});

test('anything unreadable is null, never a guess', () => {
  assert.equal(recalled('nope'), null);
  assert.equal(recalled(''), null);
  assert.equal(recalled(JSON.stringify({ error: 'x' })), null);
  assert.deepEqual(recalled(JSON.stringify({ results: [] })), { count: 0, items: [] });
});

test('the question a recall asked', () => {
  assert.equal(recallQuery('{"query":"How many engineers do I lead?"}'), 'How many engineers do I lead?');
  assert.equal(recallQuery('{}'), '');
  assert.equal(recallQuery('not json'), '');
});
