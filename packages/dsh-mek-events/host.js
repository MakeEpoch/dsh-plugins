export const name = 'dsh-mek-events';
export const inject = ['connection'];

const PATH = '/api/mek/events';
const TOPIC = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/;
const validTopic = topic => typeof topic === 'string' && topic.length <= 192 && TOPIC.test(topic);
const STREAM_ID = /^[a-f0-9]{32}$/;
const HEADERS = {
  'content-type': 'text/event-stream; charset=utf-8',
  'cache-control': 'no-store',
  'x-accel-buffering': 'no',
};
const MAX_BUFFER = 16 * 1024 * 1024;
const encoder = new TextEncoder();

export function createHub(report = () => {}) {
  const providers = new Map(), families = new Map();
  const streams = new Map();
  let heartbeat;
  const validTopics = topics => Array.isArray(topics) && topics.length > 0 && topics.length <= 64
    && topics.every(validTopic);

  const parent = topic => topic.slice(0, topic.lastIndexOf('.'));
  function registerProvider(map, topic, open) {
    if (!validTopic(topic) || typeof open !== 'function' || map.has(topic)) {
      throw new TypeError(`Cannot register MEK event topic: ${topic}`);
    }
    map.set(topic, open);
    for (const stream of streams.values()) stream.refresh();
    return () => {
      if (map.get(topic) !== open) return;
      map.delete(topic);
      for (const stream of streams.values()) stream.refresh();
    };
  }

  async function fetch(request, peer) {
    const id = request.headers.get('x-mek-stream');
    if (!id || !STREAM_ID.test(id)) return new Response('Invalid MEK stream ID', { status: 400 });
    if (request.method === 'POST') {
      const stream = streams.get(id);
      if (!stream || stream.peerId !== peer?.id) return new Response('MEK stream unavailable', { status: 404 });
      if (request.headers.get('content-type') !== 'application/json') return new Response(null, { status: 415 });
      const value = await request.json().catch(() => null);
      if (!validTopics(value?.topics)) return new Response('Invalid MEK event topics', { status: 400 });
      if (streams.get(id) !== stream) return new Response('MEK stream unavailable', { status: 404 });
      stream.update(value.topics);
      return new Response(null, { status: 204 });
    }
    if (request.method !== 'GET') return new Response(null, { status: 405 });
    if (streams.has(id)) return new Response('MEK stream already open', { status: 409 });
    const query = new URL(request.url).searchParams;
    const requested = query.getAll('topic');
    if (!validTopics(requested)) return new Response('Invalid MEK event topics', { status: 400 });
    let topics = new Set(requested);
    const locale = (query.get('locale') ?? '').slice(0, 40);
    const subscriptions = new Map();
    let controller, closed = false;
    const chunk = buffer => {
      if (closed) return;
      if (controller.desiredSize < buffer.byteLength) {
        close();
        return;
      }
      try { controller.enqueue(buffer); } catch { close(); }
    };
    const send = value => chunk(encoder.encode(`data: ${JSON.stringify(value)}\n\n`));
    const attach = topic => {
      const open = providers.get(topic) ?? families.get(parent(topic));
      if (closed || !topics.has(topic) || !open || subscriptions.has(topic)) return;
      const abort = new AbortController();
      const subscription = { abort, open };
      subscriptions.set(topic, subscription);
      const deliver = (kind, event, data, base) => {
        if (subscriptions.get(topic) === subscription) send({ topic, kind, event, data, base });
      };
      const output = {
        emit: (event, data) => deliver('event', event, data),
        snapshot: (event, data) => deliver('snapshot', event, data),
        patch: (base, event, data) => deliver('patch', event, data, base),
      };
      Promise.resolve().then(() => {
        if (!abort.signal.aborted) return open(output, { topic, peer, locale, signal: abort.signal });
      }).then(stop => {
        if (typeof stop !== 'function') return;
        if (abort.signal.aborted) stop();
        else subscription.stop = stop;
      }).catch(error => {
        if (abort.signal.aborted) return;
        report(topic, error);
        detach(topic);
      });
    };
    const detach = (topic, notify = true) => {
      const subscription = subscriptions.get(topic);
      if (!subscription) return;
      subscriptions.delete(topic);
      subscription.abort.abort();
      try { subscription.stop?.(); } catch (error) { report(topic, error); }
      if (notify) send({ topic, kind: 'lost', event: 'lost', data: {} });
    };
    const refresh = () => {
      for (const [topic, subscription] of subscriptions)
        if (!topics.has(topic) || subscription.open !== (providers.get(topic) ?? families.get(parent(topic)))) detach(topic);
      for (const topic of topics) attach(topic);
    };
    const update = requestedTopics => { topics = new Set(requestedTopics); refresh(); };
    const stream = { peerId: peer?.id, refresh, close, chunk, update };
    function close() {
      if (closed) return;
      closed = true;
      request.signal.removeEventListener('abort', close);
      if (streams.get(id) === stream) streams.delete(id);
      if (streams.size === 0) {
        clearInterval(heartbeat);
        heartbeat = undefined;
      }
      for (const topic of subscriptions.keys()) detach(topic, false);
      try { controller.close(); } catch { /* already cancelled */ }
    }
    const body = new ReadableStream({
      start(own) {
        controller = own;
        if (request.signal.aborted) { close(); return; }
        request.signal.addEventListener('abort', close, { once: true });
        streams.set(id, stream);
        if (heartbeat === undefined) {
          const keepalive = encoder.encode(': keepalive\n\n');
          heartbeat = setInterval(() => {
            for (const active of streams.values()) active.chunk(keepalive);
          }, 20_000);
          heartbeat.unref?.();
        }
        send({ kind: 'ready', version: 1 });
        for (const topic of topics) attach(topic);
      },
      cancel: close,
    }, { highWaterMark: MAX_BUFFER, size: buffer => buffer.byteLength });
    return new Response(body, { headers: HEADERS });
  }

  return {
    register: (topic, open) => registerProvider(providers, topic, open),
    registerFamily: (topic, open) => registerProvider(families, topic, open),
    fetch, close: () => { for (const stream of streams.values()) stream.close(); },
  };
}

export function apply(ctx) {
  const hub = createHub((topic, error) => console.warn('[dsh-mek-events]', topic, error?.message));
  ctx.provide('mekEvents', { version: 1, register: hub.register, registerFamily: hub.registerFamily });
  ctx.effect(() => ctx.connection.fetch.register({ path: PATH, methods: ['GET', 'POST'], requestBody: 'buffered', fetch: hub.fetch }),
    'MEK events route');
  ctx.effect(() => hub.close, 'MEK event streams');
}
