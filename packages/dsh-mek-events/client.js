window.__ModuleLoader__.load({
  id: 'dsh-mek-events',
  factory: () => {
    const TOPIC = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)+$/;
    const validTopic = topic => typeof topic === 'string' && topic.length <= 192 && TOPIC.test(topic);
    const RETRY_MS = [500, 1000, 2000, 5000, 15000];
    const MAX_FRAME = 16 * 1024 * 1024;

    function openStream(path, initial, receive, lost) {
      let desired = initial, attempt, retry, done = false;

      async function subscribe(current) {
        if (!current?.ready || current.updating || current.controller.signal.aborted) return;
        current.updating = true;
        try {
          while (current.applied !== desired && !current.controller.signal.aborted) {
            const key = desired;
            const response = await fetch(path, {
              method: 'POST', signal: current.controller.signal,
              headers: { ...current.headers, 'content-type': 'application/json' },
              body: JSON.stringify({ topics: key.split(',') }),
            });
            if (response.status !== 204) throw new Error('MEK subscription update failed');
            current.applied = key;
          }
        } catch { current.controller.abort(); }
        finally { current.updating = false; }
      }

      async function connect() {
        for (let failures = 0; !done;) {
          const controller = new AbortController();
          const bytes = crypto.getRandomValues(new Uint8Array(16));
          const headers = { 'x-mek-stream': [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('') };
          const current = attempt = { controller, headers, applied: desired };
          const query = new URLSearchParams({ locale: navigator.language ?? '' });
          for (const topic of desired.split(',')) query.append('topic', topic);
          const timeout = () => setTimeout(() => controller.abort(), 65_000);
          let idle = timeout();
          try {
            const response = await fetch(`${path}?${query}`, { cache: 'no-store', signal: controller.signal, headers });
            if (!response.ok || !response.headers.get('content-type')?.startsWith('text/event-stream') || !response.body)
              throw new Error('MEK event stream unavailable');
            const reader = response.body.getReader(), decoder = new TextDecoder();
            let buffer = '';
            try {
              while (!done) {
                const { done: ended, value } = await reader.read();
                if (ended) break;
                clearTimeout(idle);
                idle = timeout();
                buffer += decoder.decode(value, { stream: true });
                for (let end; (end = buffer.indexOf('\n\n')) !== -1;) {
                  const frame = buffer.slice(0, end);
                  buffer = buffer.slice(end + 2);
                  if (frame.length > MAX_FRAME) throw new Error('MEK event frame too large');
                  if (frame.startsWith('data: ')) {
                    const message = JSON.parse(frame.slice(6));
                    if (message.kind === 'ready') {
                      if (message.version !== 1) throw new Error('Unsupported MEK event stream version');
                      failures = 0;
                      current.ready = true;
                      void subscribe(current);
                    } else receive(message);
                  }
                }
                if (buffer.length > MAX_FRAME) throw new Error('MEK event frame too large');
              }
            } finally { void reader.cancel().catch(() => {}); }
          } catch {
            // A restart or loss of network is recovered by a fresh subscription.
          } finally {
            clearTimeout(idle);
            controller.abort();
          }
          if (done) return;
          lost();
          await new Promise(resolve => {
            const timer = setTimeout(resolve, RETRY_MS[Math.min(failures++, RETRY_MS.length - 1)]);
            retry = () => { clearTimeout(timer); resolve(); };
          });
          retry = undefined;
        }
      }
      void connect();
      return {
        update(key) {
          desired = key;
          void subscribe(attempt);
        },
        close() { done = true; attempt?.controller.abort(); retry?.(); },
      };
    }

    function createEvents() {
      const path = new URL('api/mek/events', document.baseURI).href;
      const listeners = new Map(), snapshots = new Map();
      let coordinator, disposed = false;

      function notify(listener, event, data) {
        try { listener(event, data); } catch (error) { console.warn('[dsh-mek-events] listener', error); }
      }
      function receive(message) {
        const { topic, kind, event, data, base } = message;
        const active = listeners.get(topic);
        if (kind === 'lost') snapshots.delete(topic);
        if (kind === 'snapshot') {
          if (!snapshots.has(topic)) snapshots.set(topic, new Map());
          snapshots.get(topic).set(event, message);
        }
        if (kind === 'patch') {
          const previous = snapshots.get(topic)?.get(base);
          if (!previous) return;
          snapshots.get(topic).set(base, { ...previous, data: { ...previous.data, ...data } });
        }
        for (const listener of [...(active ?? [])]) notify(listener, event, data);
      }
      function reset() {
        snapshots.clear();
        for (const [topic] of listeners) receive({ topic, kind: 'lost', event: 'lost', data: {} });
      }
      function transport(send, onLost) {
        let current = '', stream;
        return {
          update(topics) {
            const key = [...topics].sort().join(',');
            if (current === key) return;
            current = key;
            if (key && stream) stream.update(key);
            else if (key) stream = openStream(path, key, send, onLost);
            else { stream?.close(); stream = undefined; }
          },
          close() { stream?.close(); stream = undefined; current = ''; },
        };
      }

      function share() {
        let bc;
        try { bc = new BroadcastChannel(`dsh-mek-events:v1:${path}`); } catch {
          const local = transport(receive, reset);
          return { update: () => local.update(listeners.keys()), close: local.close };
        }
        const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
        const peers = new Map();
        let leader, election, closed = false;
        const post = message => bc.postMessage({ ...message, from: id });
        function announce(type = 'presence') {
          const topics = [...listeners.keys()];
          peers.set(id, { topics, at: Date.now() });
          post({ type, topics });
        }
        const relay = transport(frame => {
          if (closed || leader !== id) return;
          receive(frame);
          post({ type: 'frame', frame });
        }, () => {
          reset();
          post({ type: 'reset' });
        });
        function elect() {
          election = undefined;
          for (const [peer, { at }] of peers) if (peer !== id && Date.now() - at > 10_000) peers.delete(peer);
          const next = [...peers.keys()].sort()[0];
          if (next !== leader) {
            relay.close();
            if (leader) reset();
            leader = next;
            if (leader !== id) post({ type: 'sync', to: leader, topics: [...listeners.keys()] });
          }
          if (leader === id) relay.update(new Set([...peers.values()].flatMap(peer => peer.topics)));
        }
        function schedule() { election ??= setTimeout(elect, 100); }
        bc.onmessage = ({ data }) => {
          if (closed || !data || typeof data.from !== 'string' || data.from === id) return;
          if (data.type === 'join' || data.type === 'presence') {
            if (!Array.isArray(data.topics)) return;
            peers.set(data.from, { at: Date.now(), topics: data.topics.filter(validTopic).slice(0, 64) });
            if (data.type === 'join') announce();
            schedule();
          } else if (data.type === 'leave') {
            peers.delete(data.from);
            schedule();
          } else if (data.type === 'sync' && data.to === id && leader === id && Array.isArray(data.topics)) {
            const frames = data.topics.flatMap(topic => [...(snapshots.get(topic)?.values() ?? [])]);
            if (frames.length) post({ type: 'replay', to: data.from, frames });
          } else if (data.from === leader) {
            if (data.type === 'reset') reset();
            if (data.type === 'frame' && listeners.has(data.frame?.topic)) receive(data.frame);
            if (data.type === 'replay' && data.to === id)
              for (const frame of data.frames) if (listeners.has(frame.topic)) receive(frame);
          }
        };
        announce('join');
        schedule();
        const pulse = setInterval(() => { announce(); schedule(); }, 3000);
        return {
          update(newTopic) {
            announce();
            if (newTopic && leader && leader !== id) post({ type: 'sync', to: leader, topics: [newTopic] });
            schedule();
          },
          close() {
            closed = true;
            clearTimeout(election);
            clearInterval(pulse);
            relay.close();
            post({ type: 'leave' });
            bc.close();
          },
        };
      }

      function sync(newTopic) {
        if (!disposed && !document.hidden && listeners.size) {
          if (coordinator) coordinator.update(newTopic);
          else coordinator = share();
        } else {
          coordinator?.close();
          coordinator = undefined;
          snapshots.clear();
        }
      }
      const visibility = () => sync();
      document.addEventListener('visibilitychange', visibility);
      return {
        version: 1,
        topicFamilies: true,
        subscribe(topic, listener) {
          if (disposed || !validTopic(topic) || typeof listener !== 'function')
            throw new TypeError(`Invalid MEK event subscription: ${topic}`);
          const wrapped = (event, data) => listener(event, data);
          let group = listeners.get(topic);
          const first = !group;
          if (!group) listeners.set(topic, group = new Set());
          group.add(wrapped);
          // Replay synchronously captured values before any network or channel callback can run.
          for (const frame of snapshots.get(topic)?.values() ?? []) notify(wrapped, frame.event, frame.data);
          if (first) sync(topic);
          return () => {
            if (!group.delete(wrapped) || group.size) return;
            listeners.delete(topic);
            sync();
          };
        },
        dispose() {
          disposed = true;
          listeners.clear();
          sync();
          document.removeEventListener('visibilitychange', visibility);
        },
      };
    }

    function apply(ctx) {
      const events = createEvents();
      ctx.provide('mekEvents', events);
      ctx.effect(() => events.dispose, 'MEK event subscriptions');
    }

    return { name: 'dsh-mek-events-client', apply, createEvents };
  },
});
