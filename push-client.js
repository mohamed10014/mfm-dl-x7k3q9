/* MOMO Web Push client — drop this file next to sw.js and add ONE line to the game page:
     <script src="/mfm-dl-x7k3q9/push-client.js"></script>
   It adds a small "فعّل الإشعارات" button inside the game, subscribes the player,
   and pings the Worker every time the game is opened (that is how the 3-day rule works).
*/
(function () {
  var VAPID_PUBLIC = 'BIFr-Ri04K0Nb7jKBDL4imX5ETGI_va1_dNxpIVf1UrX1iYvI0lPWFOsnoR4DYkAhNX9MBdG009NEU7tO_YBGHg';
  var WORKER = 'https://momo-push.mhmdfyrst72.workers.dev';   // filled after the Worker is deployed
  var SW_PATH = '/mfm-dl-x7k3q9/sw.js';
  var SW_SCOPE = '/mfm-dl-x7k3q9/';
  var PING_KEY = 'momo_push_ping';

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

  function ui(state, onClick) {
    var id = 'momoPushBtn';
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement('button');
      el.id = id;
      el.style.cssText = 'position:fixed;z-index:2147483000;bottom:56px;left:14px;' +
        'font:bold 13px Tahoma,Arial;padding:9px 14px;border-radius:12px;border:1px solid #f5c542;' +
        'background:#10204a;color:#f5c542;box-shadow:0 2px 10px #0006;direction:rtl';
      document.body.appendChild(el);
    }
    el.textContent = state === 'on' ? '🔔 الإشعارات شغالة' : '🔔 فعّل الإشعارات';
    el.disabled = state === 'on';
    el.style.opacity = state === 'on' ? '0.65' : '1';
    if (onClick) el.onclick = onClick;
    return el;
  }

  async function currentSub() {
    var reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
    if (!reg) return null;
    return reg.pushManager.getSubscription();
  }

  async function enable() {
    if (Notification.permission === 'denied') {
      ui('off', enable);
      alert('الإشعارات مقفولة من إعدادات المتصفح. افتح إعدادات الموقع وفعّلها.');
      return;
    }
    var perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (perm !== 'granted') return;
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
    ui('on', null);
  }

  async function ping(sub) {
    try {
      var last = +(localStorage.getItem(PING_KEY) || 0);
      if (Date.now() - last < 3600 * 1000) return;   // once an hour is enough
      await post('/ping', { endpoint: sub.endpoint });
      localStorage.setItem(PING_KEY, String(Date.now()));
    } catch (e) {}
  }

  (async function init() {
    if (!supported()) return;
    var sub = await currentSub();
    if (sub) { ui('on', null); ping(sub); return; }
    ui('off', enable);
  })();
})();
