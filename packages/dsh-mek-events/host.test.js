import test from 'node:test';
import assert from 'node:assert/strict';
import { createHub } from './host.js';

const origin = 'http://local.test/api/mek/events';
const id = 'e'.repeat(32);
const peer = { id: 'owner' };

test('updates topics on the original stream and disposes unsubscribed providers', async () => {
  const hub = createHub();
  const control = new AbortController();
  const active = new Set();
  function provider(topic) {
    return out => {
      active.add(topic);
      out.snapshot('state', { topic });
      return () => active.delete(topic);
    };
  }
  hub.register('wechatpad.conversations', provider('wechatpad.conversations'));
  const response = await hub.fetch(new Request(`${origin}?topic=wechatpad.conversations`, {
    headers: { 'x-mek-stream': id }, signal: control.signal,
  }), peer);
  const reader = response.body.getReader();
  const read = async () => JSON.parse(new TextDecoder().decode((await reader.read()).value).slice(6));
  const update = (topics, caller = peer) => hub.fetch(new Request(origin, {
    method: 'POST', headers: { 'x-mek-stream': id, 'content-type': 'application/json' }, body: JSON.stringify({ topics }),
  }), caller);
  try {
    assert.equal((await read()).kind, 'ready');
    assert.equal((await read()).topic, 'wechatpad.conversations');
    assert.equal((await update(['bot.team'], { id: 'unrelated' })).status, 404);
    assert.equal((await update(['bot.team', 'wechatpad.conversations'])).status, 204);
    const unregister = hub.register('bot.team', provider('bot.team'));
    assert.equal((await read()).topic, 'bot.team');
    assert.deepEqual([...active], ['wechatpad.conversations', 'bot.team']);
    assert.equal((await update(['wechatpad.conversations'])).status, 204);
    assert.deepEqual(await read(), { topic: 'bot.team', kind: 'lost', event: 'lost', data: {} });
    assert.deepEqual([...active], ['wechatpad.conversations']);
    unregister();
    control.abort();
    assert.deepEqual([...active], []);
    assert.equal((await reader.read()).done, true);
  } finally { hub.close(); }
});

test('resource topic families deliver the concrete topic and detach on unload', async t => {
  const hub = createHub();
  t.after(() => hub.close());
  const active = [];
  const topic = 'codex.thread.t' + 'aa'.repeat(70);
  const response = await hub.fetch(new Request(`${origin}?topic=${topic}&topic=codex.other.t1`, {
    headers: { 'x-mek-stream': id },
  }), peer);
  const reader = response.body.getReader();
  const read = async () => JSON.parse(new TextDecoder().decode((await reader.read()).value).slice(6));
  assert.equal((await read()).kind, 'ready');
  const stop = hub.registerFamily('codex.thread', (out, { topic: selected, signal }) => {
    active.push({ selected, signal });
    out.snapshot('thread', {});
  });
  assert.equal((await read()).topic, topic);
  assert.equal(active.length, 1);
  assert.equal(active[0].selected, topic);
  stop();
  assert.equal(active[0].signal.aborted, true);
  assert.equal((await read()).kind, 'lost');
});
