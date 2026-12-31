/* Mockup chat preview. Messages stay in this browser unless a messaging service is configured. */
(function () {
function chatCore(config, deps) {
  if (window.__mockupChat) return;
  window.__mockupChat = true;

  var store = deps.store;
  var transport = deps.transport;
  var responder = deps.responder;

  var business = config.business || 'us';

  /*
   * THE WORDS ON IT (MTC-MMX-057). Everything the visitor reads that is not the
   * conversation is configuration, so the same component can be a business's own
   * chat with its customers or, as for a mockup, an agency's chat with the
   * business it is showing a mockup to. Each has a default, so a config that
   * says none of it behaves as it always did.
   *
   *   title            the header           default: the business
   *   agentName        who answers          default: none (the business answers)
   *   subtitle         under the title      default: Online - replies instantly
   *   askPlaceholder   the box              default: Ask {agent or business} anything...
   *   chips            the quick replies    default: built from services, hours, contact
   *   note             the fine print       default: see below
   */
  var title = config.title || business;
  var agent = config.agentName || '';
  var onlineText = config.subtitle || 'Online \u00b7 replies instantly';
  var askText = config.askPlaceholder || 'Ask ' + (agent || business) + ' anything\u2026';
  var first = String(config.visitorName || '').replace(/\s+/g, ' ').trim();
  var me = store.visitorId();
  var live = transport.name !== 'local';

  /* \u2500\u2500 the conversation \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

  var messages = [];
  var seen = {};
  var sending = {};
  var unread = 0;
  var status = 'online';

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function byTime(a, b) {
    return a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : 1;
  }

  /**
   * Message times only ever go up in this conversation. Two messages in the
   * same millisecond (a chip tapped twice, an answer to a question) would
   * otherwise tie and sort by a random id \u2014 an answer landing above its own
   * question. Starting from the latest time already kept also keeps new
   * messages below old ones if this device's clock is behind.
   */
  var clock = 0;
  function stamp() {
    clock = Math.max(Date.now(), clock + 1);
    return new Date(clock).toISOString();
  }

  /** Whether this message is part of THIS visitor's conversation. */
  function mine(m) {
    return Boolean(m) && typeof m.text === 'string' && (!m.visitorId || m.visitorId === me);
  }

  /** Adds a message once. The same one coming back from the network is a no-op. */
  function add(m) {
    if (!m || !m.id || seen[m.id]) return false;
    seen[m.id] = 1;
    messages.push(m);
    messages.sort(byTime);
    // A mockup's chat is never longer than this.
    if (messages.length > 200) messages = messages.slice(messages.length - 200);
    return true;
  }

  store.load().forEach(function (m) {
    if (mine(m) && add(m)) clock = Math.max(clock, Date.parse(m.at) || 0);
  });

  function persist() {
    store.save(messages);
  }

  function greeting() {
    return (first ? 'Hi, ' + first + '.' : 'Hi!') + ' If you have any questions, please feel free to ask me here.';
  }

  /* \u2500\u2500 colour \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

  var accent = /^#[0-9a-f]{6}$/i.test(config.accent || '') ? config.accent : '#1f2937';
  function inkOn(hex) {
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#111111' : '#ffffff';
  }

  var initial = ((agent || business).replace(/[^a-z0-9]/gi, '').charAt(0) || '?').toUpperCase();

  var CSS =
    ':host{all:initial}' +
    '*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,system-ui,sans-serif}' +
    '.launch{position:fixed;right:20px;bottom:20px;z-index:2147483000;display:flex;align-items:center;gap:12px;' +
    'padding:8px 22px 8px 8px;border:0;border-radius:999px;background:#fff;color:#16181d;font-size:15px;font-weight:700;' +
    'cursor:pointer;box-shadow:0 8px 28px rgba(0,0,0,.22)}' +
    '.launch:focus-visible,.chip:focus-visible,.send:focus-visible,.x:focus-visible{outline:2px solid #2563eb;outline-offset:2px}' +
    '.dot{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:' + accent + ';color:' + inkOn(accent) + ';font-weight:800;font-size:17px}' +
    '.badge{position:absolute;left:34px;top:4px;display:none;min-width:18px;height:18px;padding:0 5px;border:2px solid #fff;border-radius:99px;' +
    'background:#e5384f;color:#fff;font-size:11px;font-weight:800;line-height:14px;text-align:center}' +
    '.badge.on{display:block}' +
    '.panel{position:fixed;right:20px;bottom:88px;z-index:2147483000;display:none;flex-direction:column;' +
    'width:min(392px,calc(100vw - 24px));height:min(600px,calc(100vh - 112px));overflow:hidden;border-radius:28px;' +
    'background:#f8f6f2;color:#1b1d22;box-shadow:0 24px 70px rgba(0,0,0,.32)}' +
    '.panel.open{display:flex}' +
    '.head{display:flex;align-items:center;gap:12px;padding:16px 18px;background:#fff;border-bottom:1px solid #ece9e2}' +
    '.who{position:relative;flex:none}' +
    '.who .dot{width:44px;height:44px;font-size:19px}' +
    '.live{position:absolute;right:-1px;bottom:0;width:13px;height:13px;border:2px solid #fff;border-radius:50%;background:#1dbf73}' +
    '.live.wait{background:#f0b429}' +
    '.name{flex:1;min-width:0}' +
    '.name b{display:block;overflow:hidden;font-size:16px;text-overflow:ellipsis;white-space:nowrap}' +
    '.name i{display:block;color:#0d9467;font-size:13px;font-style:normal;font-weight:600}' +
    '.name i.wait{color:#9a6b00}' +
    '.x{display:grid;place-items:center;width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:#5b616b;font-size:20px;cursor:pointer}' +
    '.x:hover{background:#f1efe9}' +
    '.log{flex:1;overflow-y:auto;padding:18px 16px 10px;' +
    'background-image:radial-gradient(#e4e1d9 1px,transparent 1px);background-size:18px 18px}' +
    '.row{display:flex;align-items:flex-start;gap:10px;margin-bottom:12px}' +
    '.row.me{justify-content:flex-end}' +
    '.row .dot{flex:none;width:34px;height:34px;font-size:14px;background:#1c1c1c;color:#fff}' +
    '.row.agent .dot{background:' + accent + ';color:' + inkOn(accent) + '}' +
    '.col{max-width:82%;display:flex;flex-direction:column}' +
    '.me .col{align-items:flex-end}' +
    '.bub{padding:14px 18px;border-radius:22px;background:#ecebe6;font-size:15.5px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}' +
    '.pic{display:block;max-width:100%;max-height:260px;border-radius:14px;margin-top:6px}.picbub{padding:6px}.picbub .pic{margin:0}' +
    '.typing{color:#0f9d58;font-style:normal;font-weight:600}' +
    '.me .bub{background:#1c1c1c;color:#fff}' +
    '.note{margin:4px 8px 0;color:#b3261e;font-size:11.5px}' +
    '.chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:14px 0 6px}' +
    '.chip{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border:1px solid #dedbd2;border-radius:999px;' +
    'background:#efeee9;color:#1b1d22;font-size:14px;font-weight:600;cursor:pointer}' +
    '.chip:hover{background:#e7e5de}' +
    '.chip.dark{border-color:#1c1c1c;background:#1c1c1c;color:#fff}.chip.dark:hover{background:#34343a}' +
    '.ask{display:flex;align-items:center;gap:8px;margin:6px 16px 8px;padding:6px 6px 6px 18px;border:1px solid #e4e1d9;border-radius:999px;background:#efeee9}' +
    '.ask input{flex:1;min-width:0;border:0;background:transparent;color:#1b1d22;font-size:15px;outline:none}' +
    '.ask input::placeholder{color:#7b7f87}' +
    '.send{display:grid;place-items:center;flex:none;width:36px;height:36px;border:0;border-radius:50%;background:#dedbd2;color:#4a4f58;cursor:pointer}' +
    '.send:hover{background:#d2cfc5}' +
    '.fine{padding:2px 16px 14px;color:#7b7f87;font-size:12.5px;text-align:center}' +
    '@media (prefers-reduced-motion:no-preference){.panel.open{animation:rise .18s ease-out}}' +
    '@keyframes rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}';

  /* \u2500\u2500 building it \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function mount() {
    var host = document.createElement('div');
    host.id = 'mockup-chat-root';
    var root = host.attachShadow({ mode: 'open' });
    var style = document.createElement('style');
    style.textContent = CSS;
    root.appendChild(style);

    var launch = el('button', 'launch');
    launch.type = 'button';
    launch.setAttribute('aria-expanded', 'false');
    var launchDot = el('span', 'dot', initial);
    var badge = el('span', 'badge');
    var launchLabel = el('span', '', 'Chat');
    launch.appendChild(launchDot);
    launch.appendChild(badge);
    launch.appendChild(launchLabel);

    var panel = el('section', 'panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Chat with ' + (agent || business));

    var head = el('div', 'head');
    var who = el('div', 'who');
    who.appendChild(el('span', 'dot', initial));
    var liveDot = el('span', 'live');
    who.appendChild(liveDot);
    var name = el('div', 'name');
    name.appendChild(el('b', '', title));
    var state = el('i', '', onlineText);
    name.appendChild(state);
    var close = el('button', 'x', '\u00d7');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close chat');
    head.appendChild(who);
    head.appendChild(name);
    head.appendChild(close);

    var log = el('div', 'log');
    log.setAttribute('aria-live', 'polite');

    var ask = el('form', 'ask');
    var input = el('input');
    input.type = 'text';
    input.placeholder = askText;
    input.setAttribute('aria-label', 'Your question');
    input.maxLength = 500;
    var send = el('button', 'send');
    send.type = 'submit';
    send.setAttribute('aria-label', 'Send');
    send.innerHTML =
      '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg>';
    ask.appendChild(input);
    ask.appendChild(send);

    /*
     * The fine print. "Preview chat - your messages stay on this device" is true
     * only of a chat that goes nowhere, and wrong as soon as it is connected to
     * anyone, so a live chat says nothing by default. `note` overrides either:
     * a string to show, or '' to show none.
     */
    var noteText;
    if (typeof config.note === 'string') noteText = config.note;
    else if (live) noteText = '';
    else noteText = 'Preview chat \u00b7 ' + (store.isKept() ? 'your messages stay on this device' : 'messages are not being saved here');

    panel.appendChild(head);
    panel.appendChild(log);
    panel.appendChild(ask);
    if (noteText) panel.appendChild(el('div', 'fine', noteText));
    root.appendChild(panel);
    root.appendChild(launch);

    function isOpen() {
      return panel.classList.contains('open');
    }

    function bubble(m) {
      var mineRow = m.from === 'visitor';
      var row = el('div', 'row' + (mineRow ? ' me' : m.from === 'agent' ? ' agent' : ''));
      if (!mineRow) row.appendChild(el('span', 'dot', initial));
      var col = el('div', 'col');
      var bub = el('div', 'bub', m.text);
      if (m.image) {
        var pic = el('img', 'pic');
        pic.src = m.image;
        pic.alt = 'Photo';
        pic.loading = 'lazy';
        if (!m.text) bub.className = 'bub picbub';
        bub.appendChild(pic);
      }
      col.appendChild(bub);
      if (m.undelivered) col.appendChild(el('div', 'note', 'Not delivered yet. It will be sent again when the connection is back.'));
      row.appendChild(col);
      log.appendChild(row);
    }

    /** The quick replies: the ones the config names, or the ones its details imply. */
    function chipList() {
      if (Array.isArray(config.chips)) return config.chips;
      var list = [{ label: 'Get a quote', icon: '\ud83d\udcb0', ask: 'Can I get a quote?', dark: true }];
      if ((config.services || []).length) list.push({ label: 'Our services', icon: '\u2728', ask: 'What services do you offer?' });
      (config.services || []).slice(0, 2).forEach(function (s) {
        list.push({ label: s, icon: '\ud83d\udcac', ask: 'Tell me about ' + s });
      });
      if (config.hours) list.push({ label: 'Hours', icon: '\ud83d\udd58', ask: 'What are your hours?' });
      if (config.phone || config.email) list.push({ label: 'Contact us', icon: '\ud83d\udcde', ask: 'How can I contact you?', dark: true });
      return list;
    }

    function chips() {
      var list = chipList();
      if (!list.length) return;

      var box = el('div', 'chips');
      list.forEach(function (item) {
        var chip = el('button', 'chip' + (item.dark ? ' dark' : ''));
        chip.type = 'button';
        if (item.icon) chip.appendChild(el('span', '', item.icon));
        chip.appendChild(el('span', '', item.label));
        chip.addEventListener('click', function () { say(item.ask); });
        box.appendChild(chip);
      });
      log.appendChild(box);
    }

    function draw() {
      log.textContent = '';
      bubble({ id: 'greeting', from: 'bot', text: greeting() });
      messages.forEach(bubble);
      chips();
      log.scrollTop = log.scrollHeight;
    }

    function drawStatus() {
      var waiting = status !== 'online';
      state.textContent = waiting ? (status === 'offline' ? 'Offline \u00b7 will send when you are back' : 'Connecting\u2026') : onlineText;
      state.className = waiting ? 'wait' : '';
      liveDot.className = waiting ? 'live wait' : 'live';
    }

    function drawBadge() {
      badge.textContent = String(unread);
      badge.className = unread > 0 ? 'badge on' : 'badge';
    }

    /** A message as it goes on the wire: the shared shape, and none of this widget's own bookkeeping. */
    /* What the page knows about its visitor, sent with their messages for the Mobile Controller's visitor details. */
    var visitorMeta = (function () {
      var ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
      var device = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Computer';
      var browser = /Edg\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : '';
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var ref = '';
      try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) { ref = ''; }
      return {
        page: (typeof location !== 'undefined' && location.pathname) || '/',
        device: device + (browser ? ' \u00b7 ' + browser : ''),
        tz: tz,
        lang: (typeof navigator !== 'undefined' && navigator.language) || '',
        ref: ref,
      };
    })();
    function wire(m) {
      var out = { id: m.id, from: m.from, text: m.text, at: m.at, visitorId: m.visitorId, name: m.name };
      if (m.from === 'visitor') out.meta = visitorMeta;
      return out;
    }

    /* typing / delivered / seen, when the transport can carry them */
    function signal(kind, data) {
      try { if (transport.signal) transport.signal(kind, data); } catch (e) { /* a note is best effort */ }
    }
    function lastAgentAt() {
      for (var i = messages.length - 1; i >= 0; i -= 1) if (messages[i].from === 'agent' && messages[i].visitorId === me) return messages[i].at;
      return '';
    }
    function markSeen() {
      var at = lastAgentAt();
      if (at) signal('seen', { from: 'visitor', visitorId: me, at: at });
    }
    var typingTimer = 0;
    function cancelTyping() { if (typeof clearTimeout === 'function') clearTimeout(typingTimer); }
    function showTyping() {
      state.textContent = agent ? agent + ' is typing\u2026' : 'Typing\u2026';
      state.className = 'typing';
      cancelTyping();
      if (typeof setTimeout === 'function') typingTimer = setTimeout(drawStatus, 4500);
    }
    var lastTyped = 0;
    function typed() {
      if (!connected || Date.now() - lastTyped < 2500) return;
      lastTyped = Date.now();
      signal('typing', { from: 'visitor', visitorId: me });
    }

    /**
     * One message out. A transport that cannot take it must not break anything
     * \u2014 but a VISITOR's message that did not go is flagged, kept, and sent
     * again, because a question silently lost is the one failure a chat cannot
     * afford. (The auto-reply is not the visitor's concern: if it was not
     * published they still see it.)
     */
    function deliver(m) {
      if (sending[m.id]) return;
      sending[m.id] = true;
      var done;
      try {
        done = Promise.resolve(transport.send(wire(m)));
      } catch (e) {
        done = Promise.reject(e);
      }
      done.then(
        function () {
          delete sending[m.id];
          if (m.undelivered) {
            delete m.undelivered;
            persist();
            draw();
          }
        },
        function () {
          delete sending[m.id];
          if (m.from === 'visitor' && !m.undelivered) {
            m.undelivered = true;
            persist();
            draw();
          }
        },
      );
    }

    /** Everything flagged is tried again. The id lets the other end ignore a repeat. */
    function resend() {
      messages.forEach(function (m) {
        if (m.undelivered) deliver(m);
      });
    }

    function say(text) {
      var clean = String(text || '').replace(/\s+/g, ' ').trim();
      if (!clean) return;
      var question = { id: uid(), from: 'visitor', text: clean, at: stamp(), visitorId: me, name: first };
      add(question);
      resend();
      deliver(question);

      // Live (a person answers): the instant answer is given once, to the first message, and never once a person has
      // replied; repeating it under every message read as spam (Nate, Dec 26). Without a live service it is all there is.
      var live = config.transport && config.transport.kind && config.transport.kind !== 'local';
      var answeredBefore = messages.some(function (x) { return x.visitorId === me && (x.from === 'bot' || x.from === 'agent'); });
      var reply = responder && !(live && answeredBefore) ? responder(clean) : '';
      if (reply) {
        var answer = { id: uid(), from: 'bot', text: reply, at: stamp(), visitorId: me };
        add(answer);
        deliver(answer);
      }
      persist();
      draw();
      connect();
    }

    /** Something arrived from outside \u2014 an agent's reply, or history. */
    function receive(m) {
      if (!mine(m)) return;
      if (!add(m)) return;
      persist();
      draw();
      // tell the Mobile Controller: this reply reached the visitor's page, and (when the chat is open) was seen
      if (m.from === 'agent') {
        signal('delivered', { from: 'visitor', visitorId: me, at: m.at });
        if (isOpen()) markSeen();
        cancelTyping();
        drawStatus();
      }
      if (!isOpen() && m.from !== 'visitor') {
        unread += 1;
        drawBadge();
      }
    }

    var connected = false;
    function connect() {
      if (connected) return;
      connected = true;
      transport.onStatus(function (s) {
        status = s;
        drawStatus();
        if (s === 'online') resend();
      });
      transport.subscribe(receive);
      if (transport.onSignal) {
        transport.onSignal(function (sig) {
          if (sig.from === 'agent' && sig.kind === 'typing' && sig.visitorId === me) showTyping();
        });
      }
      Promise.resolve(transport.connect())
        .then(function () { return transport.history(); })
        .then(function (list) { (list || []).forEach(receive); })
        .then(function () { if (isOpen()) markSeen(); })
        .then(resend)
        .catch(function () { /* offline: what the store holds still works */ });
    }

    function setOpen(open) {
      panel.classList.toggle('open', open);
      launch.setAttribute('aria-expanded', open ? 'true' : 'false');
      launchLabel.textContent = open ? 'Close' : 'Chat';
      if (open) {
        unread = 0;
        drawBadge();
        log.scrollTop = log.scrollHeight;
        input.focus();
        connect();
        markSeen();
      }
    }

    launch.addEventListener('click', function () { setOpen(!isOpen()); });
    close.addEventListener('click', function () { setOpen(false); });
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    input.addEventListener('input', typed);
    ask.addEventListener('submit', function (e) {
      e.preventDefault();
      var value = input.value;
      input.value = '';
      say(value);
    });

    draw();
    drawStatus();
    document.body.appendChild(host);

    // The quick-reply buttons as set in the Mobile Controller (Chats -> Settings), handed in by the page script when this site has any.
    if (typeof deps.chips === 'function') {
      deps.chips(function (list) {
        if (!Array.isArray(list) || !list.length) return;
        config.chips = list
          .filter(function (x) { return x && typeof x.label === 'string' && x.label; })
          .slice(0, 8)
          .map(function (x) {
            return { label: String(x.label).slice(0, 40), ask: String(x.ask || x.label).slice(0, 200), icon: String(x.icon || '').slice(0, 8), dark: x.dark === true };
          });
        draw();
      });
    }

    // A returning visitor with an unfinished conversation may have been
    // answered while they were away; a first-time one costs a connection
    // only if they open it. (Concurrent connections are what a free
    // messaging plan limits, and most pages are never chatted on.)
    if (messages.length > 0) connect();
  }

  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);
}
function chatResponder(config) {
  var first = String(config.visitorName || '').replace(/\s+/g, ' ').trim();
  var business = config.business || 'us';
  // Who the visitor is talking to: a named person when there is one, else the business.
  var who = config.agentName || business;
  var live = Boolean(config.transport) && config.transport.kind !== 'local';

  function joinList(list) {
    if (list.length <= 1) return list.join('');
    return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  }

  function contactLine() {
    var bits = [];
    if (config.phone) bits.push('call ' + config.phone);
    if (config.email) bits.push('email ' + config.email);
    return bits.length ? 'You can ' + bits.join(' or ') + '.' : '';
  }

  return function answer(question) {
    var t = String(question).toLowerCase();
    var contact = contactLine();
    var services = config.services || [];

    if (/\b(quote|estimate|price|prices|pricing|cost|how much)\b/.test(t)) {
      return (
        'We would be glad to put a quote together. Tell us a little about the job' +
        (config.serviceArea ? ' and where it is' : '') + '. ' + contact
      ).trim();
    }
    if (/\b(hour|hours|open|opening|close|closing|weekend|saturday|sunday)\b/.test(t)) {
      return config.hours
        ? who + ' is open ' + config.hours + '.'
        : 'We will confirm hours when you get in touch. ' + contact;
    }
    if (/\b(where|area|areas|serve|serving|located|location|address|town|city|near)\b/.test(t)) {
      var where = [];
      if (config.serviceArea) where.push('We serve ' + config.serviceArea + '.');
      if (config.address) where.push('We are at ' + config.address + '.');
      if (where.length) return where.join(' ');
    }

    // Which service is being asked about. The whole title wins outright; after
    // that only a word that belongs to ONE service counts, because "roof" is in
    // both "Roof Repair" and "Roof Replacement" and picking the first of them
    // would answer a question about one with the name of the other.
    var wordsOf = function (title) {
      return title.toLowerCase().split(/[^a-z0-9]+/).filter(function (w) { return w.length > 3; });
    };
    var shared = {};
    services.forEach(function (title) {
      wordsOf(title).forEach(function (w) { shared[w] = (shared[w] || 0) + 1; });
    });
    var asked = '';
    services.forEach(function (title) {
      if (!asked && t.indexOf(title.toLowerCase()) !== -1) asked = title;
    });
    services.forEach(function (title) {
      if (asked) return;
      var own = wordsOf(title).some(function (w) { return shared[w] === 1 && t.indexOf(w) !== -1; });
      if (own) asked = title;
    });
    if (asked) {
      return 'Yes \u2014 ' + asked + ' is one of the things we do. ' + (contact || 'Ask away and we will take it from there.');
    }

    if (/\b(service|services|offer|offers|do you do|what do you)\b/.test(t) && services.length) {
      return 'We do ' + joinList(services) + '. Is there one you would like to know more about?';
    }
    if (/\b(phone|call|number|contact|reach|email|talk|speak|someone|person)\b/.test(t) && contact) {
      return contact;
    }
    if (/\b(thanks|thank you|cheers)\b/.test(t)) {
      return 'You are welcome' + (first ? ', ' + first : '') + '. Anything else you would like to ask?';
    }
    // Only a delivered question can honestly be promised an answer. On a
    // chat that goes nowhere, it is simply taken down.
    return (
      'Thanks' + (first ? ', ' + first : '') + ' \u2014 I have taken that down' +
      (live ? ' and ' + who + ' will come back to you on it' : '') + '. ' + contact
    ).trim();
  };
}
function storeLocal(config) {
  var KEY = 'mockup-chat:v1:' + config.site;
  var kept = true;
  var data = { v: 1, visitor: '', messages: [] };

  try {
    var raw = window.localStorage.getItem(KEY);
    var parsed = raw ? JSON.parse(raw) : null;
    if (parsed && parsed.v === 1 && Array.isArray(parsed.messages)) {
      data.visitor = typeof parsed.visitor === 'string' ? parsed.visitor : '';
      data.messages = parsed.messages;
    }
  } catch (e) {
    kept = false;
  }

  if (!data.visitor) {
    data.visitor = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      kept = false;
    }
  }

  return {
    visitorId: function () {
      return data.visitor;
    },
    load: function () {
      // Anything written before messages had ids is given one, so it can be
      // de-duplicated like the rest instead of being dropped.
      return data.messages.map(function (m, i) {
        return m && !m.id ? Object.assign({}, m, { id: 'old' + i, from: m.from === 'assistant' ? 'bot' : m.from }) : m;
      });
    },
    save: function (list) {
      data.messages = list;
      try {
        window.localStorage.setItem(KEY, JSON.stringify(data));
      } catch (e) {
        kept = false;
      }
    },
    isKept: function () {
      return kept;
    },
  };
}
function transportAbly(config, identity) {
  var who = (identity && identity.clientId) || '';
  var opts = (config.transport && config.transport.ably) || {};
  // the site's own channel when the Ably Manager made one (MMX-076/077); otherwise the shared prefix
  var channelName = opts.channel || (opts.channelPrefix || 'mockup-chat') + ':' + config.site;
  var sdkUrl = opts.sdkUrl || 'https://cdn.ably.com/lib/ably.min-3.js';

  var ready = null;
  var client = null;
  var channel = null;
  var listeners = [];
  var statusListeners = [];
  var signalListeners = [];
  var status = 'connecting';

  function setStatus(next) {
    if (next === status) return;
    status = next;
    statusListeners.forEach(function (fn) { fn(status); });
  }

  /** Whatever came off the wire, as a Message \u2014 or null if it is not one. */
  function normalise(data) {
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { return null; }
    }
    if (!data || typeof data !== 'object') return null;
    if (typeof data.id !== 'string' || typeof data.text !== 'string' || typeof data.at !== 'string') return null;
    if (data.from !== 'visitor' && data.from !== 'bot' && data.from !== 'agent') return null;
    return {
      id: data.id.slice(0, 64),
      from: data.from,
      text: data.text.slice(0, 2000),
      at: data.at.slice(0, 40),
      visitorId: typeof data.visitorId === 'string' ? data.visitorId.slice(0, 64) : '',
      name: typeof data.name === 'string' ? data.name.slice(0, 60) : '',
      // a photo sent from the Mobile Controller (an https address), and what the page knows about its visitor
      image: typeof data.image === 'string' && /^https:\/\//.test(data.image) ? data.image.slice(0, 600) : '',
      meta: cleanMeta(data.meta),
    };
  }
  function cleanMeta(m) {
    if (!m || typeof m !== 'object') return undefined;
    var out = {};
    ['page', 'device', 'tz', 'lang', 'ref'].forEach(function (k) { if (typeof m[k] === 'string' && m[k]) out[k] = m[k].slice(0, 160); });
    return Object.keys(out).length ? out : undefined;
  }
  /** typing / delivered / seen: small notes on the same channel, never kept as messages. */
  function cleanSignal(data) {
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { return null; }
    }
    if (!data || (data.kind !== 'typing' && data.kind !== 'delivered' && data.kind !== 'seen')) return null;
    if (data.from !== 'visitor' && data.from !== 'agent') return null;
    return { kind: data.kind, from: data.from, visitorId: String(data.visitorId || '').slice(0, 64), at: String(data.at || '').slice(0, 40) };
  }

  /**
   * Which Ably library is on the page. The v3 device SDK (the one an account billed
   * by monthly active users REQUIRES \u2014 the v1 library is refused at connect with
   * error 40168) is the global `AblyPubSub` and makes its client with
   * createClient(). The older library is `Ably` with `new Ably.Realtime()`. Either
   * will do; the first is what is loaded.
   */
  function library() {
    return window.AblyPubSub || window.Ably || null;
  }

  function loadSdk() {
    if (library()) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var tag = document.createElement('script');
      tag.async = true;
      tag.src = sdkUrl;
      tag.onload = function () { return library() ? resolve() : reject(new Error('Ably did not load')); };
      tag.onerror = function () { reject(new Error('Could not load ' + sdkUrl)); };
      (document.head || document.documentElement).appendChild(tag);
    });
  }

  /*
   * MTC-MMX-076. An invitation link (?invite=<code>): the Ably Manager checks it and hands back a token
   * request for this one channel. Asked again whenever the token runs out, until the invitation does.
   */
  function inviteCode() {
    try { return new URLSearchParams(window.location.search).get('invite') || ''; } catch (e) { return ''; }
  }
  function redeem(params, done) {
    fetch(opts.managerUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'invite.redeem', code: inviteCode() })
    })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok || !j.tokenRequest) throw new Error((j && j.error && j.error.message) || 'This invitation is not valid.');
        if (j.channel) channelName = j.channel;
        done(null, j.tokenRequest);
      })
      .catch(function (e) { setStatus('offline'); done(e.message || String(e), null); });
  }

  /* MTC-MMX-076. A visitor's message is told to the Ably Manager, which pushes the phone with the live link. */
  var told = 0;
  function notify(message) {
    if (!opts.notify || !opts.managerUrl || message.from !== 'visitor') return;
    if (Date.now() - told < 120000) return;
    told = Date.now();
    try {
      fetch(opts.managerUrl, {
        method: 'POST',
        keepalive: true,
        headers: { 'content-type': 'text/plain' },
        body: JSON.stringify({ action: 'chat.notify', channel: channelName, text: message.text.slice(0, 200), visitor: message.name || '' })
      }).catch(function () {});
    } catch (e) {}
  }

  function connect() {
    if (ready) return ready;
    ready = loadSdk()
      .then(function () {
        /*
         * Who this connection is. An Ably app can be set to refuse anybody who is not
         * identified \u2014 and the one this was hooked up to is: a key on its own may
         * connect and subscribe, but every publish is answered 401 "requires an
         * identified client". With a clientId the library turns the key into a token
         * that carries it, and publishing works. (Found by publishing, not by reading.)
         */
        var auth = opts.invite ? { authCallback: redeem } : opts.authUrl ? { authUrl: opts.authUrl } : { key: opts.key };
        // Signed endpoints can bind a customer identity of their own.
        if (who && !opts.invite && !opts.authUrl) auth.clientId = who;
        var lib = library();
        client = lib.createClient ? lib.createClient(auth) : new lib.Realtime(auth);
        client.connection.on(function (change) {
          var s = change.current;
          setStatus(s === 'connected' ? 'online' : s === 'initialized' || s === 'connecting' ? 'connecting' : 'offline');
        });
        channel = client.channels.get(channelName);
        channel.subscribe('signal', function (m) {
          var sig = cleanSignal(m.data);
          if (sig) signalListeners.forEach(function (fn) { fn(sig); });
        });
        // a visitor's page is "online" while it is open (the Mobile Controller shows a dot); an inbox page is not a visitor
        if (who && !opts.invite) { try { channel.presence.enter({ visitorId: who }).catch(function () {}); } catch (e) {} }
        return channel.subscribe('message', function (m) {
          var message = normalise(m.data);
          if (message) listeners.forEach(function (fn) { fn(message); });
        });
      })
      .catch(function (err) {
        // The next send or open gets a fresh try rather than a cached failure.
        ready = null;
        setStatus('offline');
        throw err;
      });
    return ready;
  }

  return {
    name: 'ably',
    connect: connect,
    history: function () {
      return connect()
        .then(function () { return channel.history({ limit: 100, direction: 'forwards' }); })
        .then(function (page) {
          return (page.items || []).map(function (item) { return normalise(item.data); }).filter(Boolean);
        });
    },
    send: function (message) {
      notify(message);
      return connect().then(function () { return channel.publish('message', message); });
    },
    subscribe: function (fn) {
      listeners.push(fn);
      return function () { listeners = listeners.filter(function (x) { return x !== fn; }); };
    },
    onStatus: function (fn) {
      statusListeners.push(fn);
      fn(status);
    },
    /** A note for the other side: { kind: typing | delivered | seen, from, visitorId, at }. Best effort, never queued. */
    signal: function (kind, data) {
      if (!channel) return Promise.resolve();
      return channel.publish('signal', { kind: kind, from: data.from, visitorId: data.visitorId, at: data.at || new Date().toISOString() }).catch(function () {});
    },
    onSignal: function (fn) {
      signalListeners.push(fn);
    },
    close: function () {
      try { if (client) client.close(); } catch (e) { /* closing is best effort */ }
      ready = null;
    },
  };
}
var config = {"site":"stockton-drywall","business":"Stockton Drywall LLC","visitorName":"","services":["Basement drywall installation","Drywall installation","Drywall repair","Drywall finishing and texturing","Water-damaged drywall repair","Commercial drywall","Interior painting and remodeling","Insulation and light framing"],"phone":"(385) 333-1955","email":"StocktonDrywallLLC@gmail.com","address":"","serviceArea":"Ogden and nearby Utah communities","hours":"Mon, Wed, Fri \u00b7 9:00 am \u2013 5:00 pm; Tue, Thu \u00b7 9:00 am \u2013 3:30 pm","accent":"#015dad","title":"Have any questions?","agentName":"Stockton Drywall","configUrl":"https://oxpjzvownnatbcagfvox.supabase.co/functions/v1/stockton?action=chat.config&site=stockton-drywall","transport":{"kind":"ably","ably":{"authUrl":"https://oxpjzvownnatbcagfvox.supabase.co/functions/v1/stockton?action=chat.token","channelPrefix":"mockup-chat","channel":"customer:stockton-drywall:client:web","sdkUrl":"https://cdn.ably.com/lib/ably.min-3.js"}}};
var store = storeLocal(config);
var chips = config.configUrl ? function (apply) { try { fetch(config.configUrl, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { apply(j && j.chips); }).catch(function () {}); } catch (e) {} } : null;
chatCore(config, { store: store, transport: transportAbly(config, { clientId: store.visitorId() }), responder: chatResponder(config), chips: chips });
})();
