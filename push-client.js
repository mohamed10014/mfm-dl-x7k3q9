/* MOMO Web Push client (v2) — drop next to sw.js and add ONE line to the game page:
     <script src="/mfm-dl-x7k3q9/push-client.js" defer></script>

   v2: no "button" in the corner and no notification wording.
   On the first open the game shows a one-time in-game card ("أيوه بلّغني" / "مش دلوقتي").
   That tap is the user gesture the browser needs before it will allow push.
   Afterwards the client only pings the Worker so the 3-day rule can work.

   Copy for the card lives in COPY below — swap it in one place.
*/
(function () {
  var VAPID_PUBLIC = 'BIFr-Ri04K0Nb7jKBDL4imX5ETGI_va1_dNxpIVf1UrX1iYvI0lPWFOsnoR4DYkAhNX9MBdG009NEU7tO_YBGHg';
  var WORKER = 'https://momo-push.mhmdfyrst72.workers.dev';
  var SW_PATH = '/mfm-dl-x7k3q9/sw.js';
  var SW_SCOPE = '/mfm-dl-x7k3q9/';
  var PING_KEY = 'momo_push_ping';
  var ASKED_KEY = 'momo_push_asked';     // 'yes' | 'later' | 'blocked'

  var COPY = {
    title: 'متبقاش آخر واحد يعرف',
    body: 'أول ما يحصل جديد في ناديك — ماتش، عرض، أو خبر مهم — نوصّلك على طول. تحب؟',
    yes: 'أيوه بلّغني',
    no: 'مش دلوقتي',
    done: 'تمام، هنوصلك أول ما يحصل جديد في فريقك.',
    blocked: 'تمام، تقدر تفعّلها في أي وقت من إعدادات المتصفح.'
  };

  function b64uToBytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var raw = atob(s), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  function post(path, body) {
    return fetch(WORKER + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }
  function supported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  }
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }

  /* ---------- the in-game card ---------- */
  var ID = 'momoPushCard';
  function removeCard() {
    var el = document.getElementById(ID);
    if (el && el.parentNode) el.parentNode.removeChild(el);
  }

  function showCard(onYes, onNo) {
    removeCard();
    var wrap = document.createElement('div');
    wrap.id = ID;
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;' +
      'justify-content:center;padding:18px;background:rgba(0,0,0,.72);direction:rtl;' +
      '-webkit-tap-highlight-color:transparent';

    var card = document.createElement('div');
    card.style.cssText = 'width:100%;max-width:340px;box-sizing:border-box;padding:20px 18px 16px;' +
      'border-radius:20px;border:1.5px solid #f5c542;background:linear-gradient(180deg,#101a30,#080b14);' +
      'box-shadow:0 18px 50px rgba(0,0,0,.75);font-family:Tahoma,Arial,sans-serif;color:#fff;text-align:center';

    var icon = document.createElement('img');
    icon.src = '/mfm-dl-x7k3q9/notify-icon-192.png';
    icon.alt = '';
    icon.style.cssText = 'width:64px;height:64px;border-radius:16px;display:block;margin:0 auto 12px;' +
      'box-shadow:0 4px 16px rgba(245,197,66,.28)';

    var h = document.createElement('div');
    h.textContent = COPY.title;
    h.style.cssText = 'font-size:19px;font-weight:bold;color:#f5c542;margin-bottom:8px;line-height:1.35';

    var p = document.createElement('div');
    p.textContent = COPY.body;
    p.style.cssText = 'font-size:14px;line-height:1.7;color:#d7dced;margin-bottom:16px';

    var yes = document.createElement('button');
    yes.textContent = COPY.yes;
    yes.style.cssText = 'width:100%;padding:14px;border:0;border-radius:14px;font:bold 16px Tahoma,Arial;' +
      'background:linear-gradient(180deg,#f8d472,#e0a92a);color:#1a1206;box-shadow:0 6px 18px rgba(224,169,42,.35)';
    yes.onclick = function () { removeCard(); onYes(); };

    var no = document.createElement('button');
    no.textContent = COPY.no;
    no.style.cssText = 'width:100%;margin-top:10px;padding:10px;border:0;background:transparent;' +
      'font:bold 13px Tahoma,Arial;color:#8e97ad';
    no.onclick = function () { removeCard(); onNo(); };

    card.appendChild(icon);
    card.appendChild(h);
    card.appendChild(p);
    card.appendChild(yes);
    card.appendChild(no);
    wrap.appendChild(card);
    (document.body || document.documentElement).appendChild(wrap);
  }

  function toast(text) {
    var t = document.createElement('div');
    t.textContent = text;
    t.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483600;' +
      'max-width:88%;padding:11px 16px;border-radius:14px;background:#12203c;border:1px solid #f5c542;' +
      'color:#f5c542;font:bold 13px Tahoma,Arial;direction:rtl;text-align:center;' +
      'box-shadow:0 6px 20px rgba(0,0,0,.6)';
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 4000);
  }

  /* ---------- subscribe ---------- */
  async function currentSub() {
    try {
      var reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
      if (!reg) return null;
      return await reg.pushManager.getSubscription();
    } catch (e) { return null; }
  }

  async function enable() {
    try {
      var perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
      if (perm !== 'granted') {
        ls(ASKED_KEY, perm === 'denied' ? 'blocked' : 'later');
        if (perm === 'denied') toast(COPY.blocked);
        return false;
      }
      var reg = await navigator.serviceWorker.register(SW_PATH, { scope: SW_SCOPE });
      await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: b64uToBytes(VAPID_PUBLIC),
        });
      }
      await post('/subscribe', { subscription: sub.toJSON() });
      ls(ASKED_KEY, 'yes');
      toast(COPY.done);
      return true;
    } catch (e) {
      return false;
    }
  }

  async function ping(sub) {
    try {
      var last = +(ls(PING_KEY) || 0);
      if (Date.now() - last < 3600 * 1000) return;   // once an hour is enough
      await post('/ping', { endpoint: sub.endpoint });
      ls(PING_KEY, String(Date.now()));
    } catch (e) {}
  }

  (async function init() {
    if (!supported()) return;

    var sub = await currentSub();
    if (sub && Notification.permission === 'granted') { ping(sub); return; }   // already on: silent

    if (Notification.permission === 'denied') return;      // browser says no: never ask again
    if (Notification.permission !== 'default') return;

    var asked = ls(ASKED_KEY);
    if (asked) return;                                      // already answered once

    setTimeout(function () {
      if (ls(ASKED_KEY)) return;
      showCard(
        function () { ls(ASKED_KEY, 'later'); enable(); },   // set first so a fast reload cannot double-ask
        function () { ls(ASKED_KEY, 'later'); }
      );
    }, 1200);
  })();
})();
