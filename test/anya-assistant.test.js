import test from 'node:test';
import assert from 'node:assert/strict';
import { fallbackReply } from '../lib/anya-assistant.js';

test('fallback guides birthday shoppers with a matching real experience', () => {
  const reply = fallbackReply('Help me choose a birthday gift.', 'help@example.com');
  assert.match(reply, /Virtual Birthday Bash/);
  assert.match(reply, /balloon messages/);
});

test('fallback keeps order help private and directs customers to support', () => {
  const reply = fallbackReply('I paid but my gift link has not arrived.', 'help@example.com');
  assert.match(reply, /can’t look up orders or private gifts/);
  assert.match(reply, /help@example\.com/);
  assert.match(reply, /Order ID/);
});

test('price fallback points to the live catalog cards without claiming a fixed catalog size', () => {
  const reply = fallbackReply('What are the current gift prices?', 'help@example.com');
  assert.match(reply, /current prices/);
  assert.doesNotMatch(reply, /five/);
});
