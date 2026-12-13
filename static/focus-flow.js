// Focus Flow: a focus timer (pomodoro) that plays your music while you work and pauses it on breaks.
Axdio.plugin('focus-flow', ff => {
  const DEFAULTS = { focus: 25, short: 5, long: 15, every: 4, pauseOnBreak: true, playOnFocus: true };
  const LABEL = { idle: 'Ready', focus: 'Focus', short: 'Short break', long: 'Long break' };
  const KEY = 'axdio-focus-flow:state';            // the running timer is kept on this device only
  const day = (d = new Date()) => d.toLocaleDateString('en-CA');
  const AX = ff.AX || {};                           // pausing and resuming needs the player's engine

  let prefs = { ...DEFAULTS };
  let days = {};                                    // { 'YYYY-MM-DD': finished focus sessions }
  let st = load();                                  // { mode, endsAt, left, round, pausedMusic }
  const listeners = new Set();

  ff.store.get('prefs').then(v => { if (v) prefs = { ...DEFAULTS, ...v }; changed(); }).catch(() => {});
  ff.store.get('days').then(v => { if (v) days = v; changed(); }).catch(() => {});

  function load() {
    try { return { mode: 'idle', round: 0, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
    catch (e) { return { mode: 'idle', round: 0 }; }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* private mode */ } }
  function changed() { save(); listeners.forEach(fn => fn()); }
  const minutes = mode => (mode === 'focus' ? prefs.focus : mode === 'long' ? prefs.long : prefs.short);
  const running = () => st.mode !== 'idle' && st.endsAt;
  const remaining = () => (st.mode === 'idle' ? prefs.focus * 60 : running() ? Math.max(0, (st.endsAt - Date.now()) / 1000) : st.left);

  function music(on) {
    try {
      if (on && st.pausedMusic && typeof AX.play === 'function') { AX.play(); st.pausedMusic = false; }
      else if (on && prefs.playOnFocus && !ff.playing() && typeof AX.play === 'function' && ff.track()) AX.play();
      else if (!on && prefs.pauseOnBreak && ff.playing() && typeof AX.pause === 'function') { AX.pause(); st.pausedMusic = true; }
    } catch (e) { /* the player's engine changed; the timer still works */ }
  }

  function begin(mode) {
    st.mode = mode;
    st.endsAt = Date.now() + minutes(mode) * 60000;
    st.left = null;
    music(mode === 'focus');
    changed();
  }

  function finish() {
    if (st.mode === 'focus') {
      st.round = (st.round || 0) + 1;
      const today = day();
      days[today] = (days[today] || 0) + 1;
      const keep = Object.keys(days).sort().slice(-60);     // two months is plenty
      days = Object.fromEntries(keep.map(k => [k, days[k]]));
      ff.store.set('days', days).catch(() => {});
      const long = st.round % Math.max(1, prefs.every) === 0;
      ff.toast(long ? `Nice work: ${st.round} rounds. Take a long break.` : 'Focus session done. Take a breather.');
      begin(long ? 'long' : 'short');
    } else {
      ff.toast('Break over. Back to it!');
      begin('focus');
    }
  }

  function toggle() {
    if (st.mode === 'idle') return begin('focus');
    if (running()) { st.left = remaining(); st.endsAt = null; }
    else { st.endsAt = Date.now() + st.left * 1000; st.left = null; }
    changed();
  }
  function reset() { st = { mode: 'idle', round: 0 }; changed(); }

  setInterval(() => { if (running() && Date.now() >= st.endsAt) finish(); }, 1000);

  const fmt = s => { s = Math.ceil(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  function week() {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      out.push({ label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), n: days[day(d)] || 0 });
    }
    return out;
  }

  ff.page('main', {
    title: 'Focus Flow',
    icon: 'timer',
    render(el) {
      const R = 108, C = 2 * Math.PI * R;
      el.innerHTML = `
        <div class="ff">
          <div class="ff-ring">
            <svg viewBox="0 0 240 240" aria-hidden="true">
              <circle class="ff-track" cx="120" cy="120" r="${R}"/>
              <circle class="ff-bar" cx="120" cy="120" r="${R}" stroke-dasharray="${C}" transform="rotate(-90 120 120)"/>
            </svg>
            <div class="ff-mid"><div class="ff-mode"></div><div class="ff-time" role="timer" aria-live="off"></div><div class="ff-round"></div></div>
          </div>
          <div class="ff-btns">
            <button class="ff-btn ff-main"></button>
            <button class="ff-btn ff-skip">Skip</button>
            <button class="ff-btn ff-reset">Reset</button>
          </div>
          <div class="ff-week" aria-label="Focus sessions in the last 7 days"></div>
          <p class="ff-today"></p>
          <details class="ff-prefs"><summary>Timer settings</summary>
            <label>Focus <input type="number" min="1" max="180" data-k="focus"> min</label>
            <label>Short break <input type="number" min="1" max="60" data-k="short"> min</label>
            <label>Long break <input type="number" min="1" max="90" data-k="long"> min</label>
            <label>Long break every <input type="number" min="1" max="12" data-k="every"> rounds</label>
            <label class="ff-check"><input type="checkbox" data-k="pauseOnBreak"> Pause music on breaks</label>
            <label class="ff-check"><input type="checkbox" data-k="playOnFocus"> Start music when focus starts</label>
          </details>
        </div>`;
      const $ = s => el.querySelector(s);
      $('.ff-main').onclick = toggle;
      $('.ff-skip').onclick = () => { if (st.mode === 'idle') return; finish(); };
      $('.ff-reset').onclick = reset;
      el.querySelectorAll('.ff-prefs input').forEach(inp => {
        const k = inp.dataset.k;
        if (inp.type === 'checkbox') inp.checked = !!prefs[k]; else inp.value = prefs[k];
        inp.onchange = () => {
          prefs[k] = inp.type === 'checkbox' ? inp.checked : Math.max(+inp.min, Math.min(+inp.max, Math.round(+inp.value) || DEFAULTS[k]));
          if (inp.type !== 'checkbox') inp.value = prefs[k];
          ff.store.set('prefs', prefs).catch(e => ff.toast(e.message));
          changed();
        };
      });
      const draw = () => {
        const total = (st.mode === 'idle' ? prefs.focus : minutes(st.mode)) * 60;
        const left = remaining();
        el.querySelector('.ff').dataset.mode = st.mode;
        $('.ff-mode').textContent = LABEL[st.mode] + (st.mode !== 'idle' && !running() ? ' · paused' : '');
        $('.ff-time').textContent = fmt(left);
        $('.ff-round').textContent = st.round ? `Round ${st.round + (st.mode === 'focus' ? 1 : 0)}` : '';
        $('.ff-bar').style.strokeDashoffset = String(C * (1 - left / total));
        $('.ff-main').textContent = st.mode === 'idle' ? 'Start focus' : running() ? 'Pause' : 'Resume';
        const w = week(), max = Math.max(1, ...w.map(x => x.n));
        $('.ff-week').innerHTML = w.map(x => `<div class="ff-day"><div class="ff-col"><i style="height:${(x.n / max) * 100}%"></i></div><span>${ff.esc(x.label)}</span><b>${x.n || ''}</b></div>`).join('');
        const n = days[day()] || 0;
        $('.ff-today').textContent = n ? `${n} focus session${n === 1 ? '' : 's'} today, about ${n * prefs.focus} minutes.` : 'No focus sessions yet today.';
      };
      draw();
      listeners.add(draw);
      const tick = setInterval(draw, 500);
      return () => { clearInterval(tick); listeners.delete(draw); };
    },
  });

  ff.menu({ label: 'Focus Flow', icon: 'timer', run: () => ff.go('main') });
  ff.homeCard({ label: 'Focus Flow', title: 'Focus with music', sub: 'Music for work, quiet for breaks', icon: 'timer',
    color: 'linear-gradient(135deg, #b45309, #be123c 60%, #7c3aed)', run: () => ff.go('main') });
});
