// Free City Hustler — GTA 6 Intro Video, Settings/Pause UI (Images 1-3), Loadout Cards (Image 4), Barber/Clothes & Online Character Creator
(function () {
  /* ── 1. Saved Appearance & Online Voice Loader ─────────────────────────── */
  function loadSavedLook() {
    try { return JSON.parse(localStorage.getItem('fch_look') || 'null'); } catch { return null; }
  }
  function saveLook(look, voice, gender) {
    try {
      localStorage.setItem('fch_look', JSON.stringify(look));
      if (voice) localStorage.setItem('fch_voice', voice);
      if (gender) localStorage.setItem('fch_gender', gender);
    } catch {}
  }
  function applyLookToPlayer(look) {
    const G = window.__G;
    if (!G || !G.PLAYER || !look) return;
    G.PLAYER.look = Object.assign(G.PLAYER.look || {}, look);
    if (G.PS) G.PS.look = Object.assign(G.PS.look || {}, look);
  }

  /* ── 2. Start Intro Video (0s - 11s, stops before 12th second) ─────────── */
  function playIntroVideo() {
    if (document.getElementById('fch-intro')) return;
    const ov = document.createElement('div');
    ov.id = 'fch-intro';
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#05060c;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;transition:opacity 0.55s ease;';
    ov.innerHTML = `
      <video id="fch-intro-vid" autoplay muted playsinline preload="auto" style="width:100%;height:100%;object-fit:cover;display:block">
        <source src="intro.mp4" type="video/mp4">
      </video>
      <div style="position:fixed;bottom:22px;right:26px;background:rgba(10,12,22,0.72);border:1px solid rgba(255,255,255,0.22);color:#fff;padding:7px 15px;border-radius:99px;font-size:12px;font-weight:700;letter-spacing:1px;z-index:3">
        🔊 Click for Sound · Space to Skip
      </div>
    `;
    document.body.appendChild(ov);

    const vid = document.getElementById('fch-intro-vid');
    let closed = false;
    function finishIntro() {
      if (closed) return;
      closed = true;
      try { vid.pause(); } catch {}
      ov.style.opacity = '0';
      ov.style.pointerEvents = 'none';
      setTimeout(() => ov.remove(), 600);
      removeEventListener('keydown', onKey);
    }

    // Stop cleanly right at 11.0s before the 12th second
    vid.addEventListener('timeupdate', () => {
      if (vid.currentTime >= 11.0) finishIntro();
    });
    vid.addEventListener('ended', finishIntro);
    vid.addEventListener('error', () => {
      // Fallback if intro.mp4 missing
      setTimeout(finishIntro, 1500);
    });

    // Unmute on first click; second click skips
    ov.addEventListener('click', () => {
      if (vid.muted) { vid.muted = false; vid.play().catch(() => {}); }
      else finishIntro();
    });
    function onKey(e) {
      if (e.key === ' ' || e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        finishIntro();
      }
    }
    addEventListener('keydown', onKey);
    // Hard safety cap at 11.8s
    setTimeout(finishIntro, 11800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', playIntroVideo);
  else playIntroVideo();

  /* ── 3. GTA 6 Settings Menu (Images 1 & 2) ─────────────────────────────── */
  let setTab = 'gameplay';
  let selIdx = 0;

  function openGta6Settings(fromTitle, tab) {
    const G = window.__G;
    if (!G) return;
    setTab = tab || setTab || 'gameplay';
    const S = G.SETTINGS;
    const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : [];
    const pad = pads[0];
    const isPS = pad && /sony|playstation|dualsense|dualshock|054c/i.test(pad.id || '');

    const tabs = [
      ['gameplay', 'GAMEPLAY'],
      ['camera', 'CAMERA'],
      ['display', 'DISPLAY'],
      ['controller', 'CONTROLLER'],
      ['bluetooth', 'BLUETOOTH'],
      ['audio', 'AUDIO']
    ];

    let rows = [];
    if (setTab === 'gameplay') {
      rows = [
        { label: 'Auto-Aim Lock', desc: 'Locks onto nearby threats automatically when aiming.', type: 'toggle', val: !!S.autoAim, act: 'aim' },
        { label: 'Cinematic Shots', desc: 'Slow-motion camera sweeps during big takedowns and missions.', type: 'toggle', val: typeof XC201 !== 'undefined' ? !!XC201.on : true, act: 'cine' },
        { label: 'Delete Saved Progress', desc: 'Erases your local character, cash, garages, and empire.', type: 'btn', val: 'Reset', act: 'wipe' }
      ];
    } else if (setTab === 'camera') {
      const curMode = (S.tilt || 0) >= 60 && typeof XV201 !== 'undefined' && XV201.mode === 2 ? '3rd Person Chase' : (S.tilt || 0) >= 30 ? 'Street Angle' : 'Top-Down';
      rows = [
        { label: 'Camera Mode', desc: 'Switch between classic Top-Down, Street Angle, or 3rd Person Chase behind your character & vehicle.', type: 'cycle', val: curMode, act: 'cycle_cam' },
        { label: 'Camera Tilt Angle', desc: 'Tilts the horizon forward so you see buildings and streets ahead.', type: 'slider', pct: Math.round(((S.tilt ?? 30) / 70) * 100), txt: `${S.tilt ?? 30}°`, act: 'cycle_tilt' },
        { label: 'Camera Turns With Car', desc: 'Keeps your vehicle pointing up the screen while driving.', type: 'toggle', val: S.carUp !== false, act: 'carup' }
      ];
    } else if (setTab === 'display') {
      rows = [
        { label: 'Graphics Quality', desc: 'Adjusts shadow detail, reflections, and chunk streaming.', type: 'cycle', val: ['Low', 'Medium', 'High'][S.quality || 0], act: 'cycle_q' },
        { label: 'Shadows', desc: 'Real-time dynamic sun and vehicle shadows.', type: 'toggle', val: !!S.shadows, act: 'sh' },
        { label: 'Depth of Field', desc: 'Subtle cinematic blur in the distance.', type: 'slider', pct: Math.round((S.dof ?? 0.5) * 100), txt: Math.round((S.dof ?? 0.5) * 10) / 2, act: 'cycle_dof' },
        { label: 'Fullscreen', desc: 'Toggle full-screen browser display.', type: 'toggle', val: !!document.fullscreenElement, act: 'fs' }
      ];
    } else if (setTab === 'controller') {
      rows = [
        { label: 'Detected Controller', desc: 'Automatically adapts button prompts to PlayStation (✕ ○ □ △) or Xbox (A B X Y).', type: 'txt', val: pad ? (isPS ? 'PlayStation' : 'Xbox / Gamepad') : 'Keyboard & Mouse', act: '' },
        { label: 'Controller Vibration', desc: 'Haptic rumble on crashes, gunfire, and explosions.', type: 'toggle', val: S.rumble !== false, act: 'rum' }
      ];
    } else if (setTab === 'bluetooth') {
      rows = [
        { label: 'Open Mac Bluetooth Settings', desc: 'Opens macOS System Settings -> Bluetooth so you can pair your DualSense or DualShock wirelessly.', type: 'btn', val: 'Open Bluetooth', act: 'btopen' },
        { label: 'Re-Scan Controllers', desc: 'Checks for newly connected wired or wireless PlayStation / Xbox controllers.', type: 'btn', val: 'Scan Now', act: 'btscan' }
      ];
    } else if (setTab === 'audio') {
      rows = [
        { label: 'Master Sound Volume', desc: 'Adjusts gunfire, sirens, engines, and street ambience.', type: 'slider', pct: Math.round((S.volume ?? 0.7) * 100), txt: `${Math.round((S.volume ?? 0.7) * 100)}%`, act: 'cycle_vol' },
        { label: 'Radio & Music Volume', desc: 'Adjusts in-vehicle radio stations and soundtrack.', type: 'slider', pct: Math.round((S.music ?? 0.5) * 100), txt: `${Math.round((S.music ?? 0.5) * 100)}%`, act: 'cycle_mus' }
      ];
    }

    if (selIdx >= rows.length) selIdx = 0;
    const curRow = rows[selIdx] || rows[0] || { label: 'Settings', desc: '' };

    const listHTML = rows.map((r, idx) => {
      let ctrl = '';
      if (r.type === 'toggle') ctrl = `<span class="fch-g6-toggle ${r.val ? 'on' : ''}"><i></i></span>`;
      else if (r.type === 'slider') ctrl = `<span class="fch-g6-slider"><b style="width:${r.pct}%"></b></span><span>${r.txt}</span>`;
      else if (r.type === 'cycle') ctrl = `<span>‹ ${r.val} ›</span>`;
      else ctrl = `<span style="opacity:.85">${r.val}</span>`;
      return `<div class="fch-g6-item ${idx === selIdx ? 'sel' : ''}" data-a="${r.act}" data-v="${idx}"><span>${r.label}</span><span>${ctrl}</span></div>`;
    }).join('');

    const html = `
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top">
        <div class="fch-g6-brand">SETTINGS</div>
        <button class="btn small" data-a="back">✕ Back</button>
      </div>
      <div class="fch-g6-tabs">
        <span class="bumper">${isPS ? 'L1' : 'LB'}</span>
        ${tabs.map(([k, lbl]) => `<button class="${setTab === k ? 'on' : ''}" data-a="stab" data-v="${k}">${lbl}</button>`).join('')}
        <span class="bumper">${isPS ? 'R1' : 'RB'}</span>
      </div>
      <div class="fch-g6-split">
        <div class="fch-g6-list">${listHTML}</div>
        <div class="fch-g6-desc">
          <h3>${curRow.label}</h3>
          <p>${curRow.desc}</p>
        </div>
      </div>
      <div class="fch-g6-foot">
        <span>SELECT <b>${isPS ? '✕' : 'A'}</b></span>
        <span>BACK <b>${isPS ? '○' : 'B'}</b></span>
      </div>
    `;

    G.openPanel(html, {
      act(a, v) {
        if (a === 'back') { if (fromTitle) G.closePanel(); else openGta6Pause('map'); return; }
        if (a === 'stab') { selIdx = 0; openGta6Settings(fromTitle, v); return; }
        if (v !== undefined && !isNaN(+v)) selIdx = +v;
        if (a === 'aim') S.autoAim = !S.autoAim;
        else if (a === 'carup') S.carUp = S.carUp === false;
        else if (a === 'sh') S.shadows = !S.shadows;
        else if (a === 'rum') { S.rumble = S.rumble === false; if (S.rumble && typeof rumble === 'function') rumble(0.4, 0.5, 180); }
        else if (a === 'fs') { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); } catch {} }
        else if (a === 'btopen') { fetch('/api/open-bluetooth').catch(() => {}); if (typeof notify === 'function') notify('📶 Opening Mac Bluetooth Settings…', '#38e8ff', 5); }
        else if (a === 'cycle_cam') {
          if ((S.tilt || 0) < 30) { S.tilt = 45; S.carUp = true; if (typeof XV201 !== 'undefined') XV201.mode = 2; G.cam.uz = 1.3; }
          else if ((S.tilt || 0) < 60) { S.tilt = 70; S.carUp = true; if (typeof XV201 !== 'undefined') XV201.mode = 2; G.cam.uz = 1.75; }
          else { S.tilt = 0; S.carUp = false; if (typeof XV201 !== 'undefined') { XV201.mode = 0; XV201.a = 0; } G.cam.uz = 1.15; }
        }
        else if (a === 'cycle_tilt') { const ts = [0, 15, 30, 45, 60, 70]; S.tilt = ts[(ts.indexOf(S.tilt ?? 30) + 1) % ts.length]; }
        else if (a === 'cycle_q') { S.quality = ((S.quality || 0) + 1) % 3; if (typeof applyQuality === 'function') applyQuality(); }
        else if (a === 'cycle_dof') { S.dof = S.dof === 0 ? 0.5 : S.dof === 0.5 ? 1 : 0; }
        else if (a === 'cycle_vol') { S.volume = Math.round(((S.volume ?? 0.7) + 0.2) * 10) / 10; if (S.volume > 1) S.volume = 0; }
        else if (a === 'cycle_mus') { S.music = Math.round(((S.music ?? 0.5) + 0.2) * 10) / 10; if (S.music > 1) S.music = 0; }
        else if (a === 'wipe') { if (confirm('Erase your saved progress and restart?')) { localStorage.clear(); location.reload(); } return; }
        if (typeof saveSettings === 'function') saveSettings();
        openGta6Settings(fromTitle, setTab);
      }
    });
    const pnl = document.getElementById('panel');
    if (pnl) pnl.classList.add('fch-g6-panel');
  }

  /* ── 4. Barber Shop, Clothing Store & GTA Online Character Creator ────── */
  function openWardrobe(mode) {
    const G = window.__G;
    if (!G || !G.PLAYER) return;
    const locked = localStorage.getItem('fch_created') === '1';
    const L = Object.assign({ shirt: '#c0392b', pants: '#232832', hair: '#1d1814', skin: '#8d5524', hat: null, beard: false, shades: false }, G.PLAYER.look || {});
    let gender = localStorage.getItem('fch_gender') || 'm';
    let voice = localStorage.getItem('fch_voice') || (gender === 'f' ? 'Aoede' : 'Puck');
    let handle = localStorage.getItem('fch_mp_name') || '';

    const shirts = [['#c0392b', 'Vice Red'], ['#1f2937', 'Stealth Black'], ['#ff5ca8', 'Vice Pink'], ['#00b4d8', 'Ocean Cyan'], ['#f59e0b', 'Gold'], ['#f8fafc', 'Clean White'], ['#16a34a', 'Grove Green']];
    const hairs = [['#1d1814', 'Jet Black'], ['#4a3222', 'Espresso'], ['#b45309', 'Honey Fade'], ['#facc15', 'Bleach Blonde'], ['#ef4444', 'Crimson'], ['#38bdf8', 'Neon Blue']];
    const hats = [[null, 'None'], ['#111827', 'Black Cap'], ['#dc2626', 'Red Cap'], ['#f8fafc', 'White Cap'], ['#ff5ca8', 'Vice Cap']];
    const skins = [['#4a2c18', 'Deep'], ['#8d5524', 'Rich Brown'], ['#c68642', 'Bronze'], ['#e0ac69', 'Warm'], ['#f1c27d', 'Light']];
    const voices = gender === 'f' ? ['Aoede', 'Kore', 'Zephyr', 'Leda'] : ['Puck', 'Fenrir', 'Charon', 'Orus'];

    const isFirstCreate = mode === 'create' || (!locked && mode === 'online');
    const title = isFirstCreate ? '👤 CREATE YOUR CHARACTER' : mode === 'barber' ? '💈 BARBER SHOP' : mode === 'clothes' ? '👕 CLOTHING STORE' : '👤 EDIT APPEARANCE & VOICE';
    const swatch = (arr, act, cur) => arr.map(([v, n]) => `<button class="btn small ${cur === v ? 'good' : ''}" data-a="${act}" data-v="${v === null ? 'null' : v}" style="border-left:6px solid ${v || '#444'}">${n}</button>`).join(' ');

    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top">
        <div class="fch-g6-brand">${title}</div>
        <button class="btn small good" data-a="done">✔ Save & Enter</button>
      </div>
      <div style="max-height:58vh;overflow:auto;position:relative;z-index:2">
        ${(isFirstCreate || mode === 'online') ? `
          <div class="row"><span>Your Name / Handle</span><button class="btn small" data-a="name">${handle || 'Click to Set Name'}</button></div>
          <div class="row"><span>Sex ${locked ? '<span class="muted">(Locked)</span>' : ''}</span><span>
            ${locked ? `<b>${gender === 'f' ? '👩 Female' : '👨 Male'}</b>` : `
            <button class="btn small ${gender === 'm' ? 'good' : ''}" data-a="gen" data-v="m">👨 Male</button>
            <button class="btn small ${gender === 'f' ? 'good' : ''}" data-a="gen" data-v="f">👩 Female</button>`}
          </span></div>
          <div class="row"><span>Voice</span><span>${voices.map(vc => `<button class="btn small ${voice === vc ? 'good' : ''}" data-a="voc" data-v="${vc}">${vc}</button>`).join(' ')}</span></div>
        ` : ''}
        ${mode !== 'clothes' ? `
          <div class="row"><span>Haircut & Colour</span><span>${swatch(hairs, 'hair', L.hair)}</span></div>
          <div class="row"><span>Beard / Facial Hair</span><button class="btn small ${L.beard ? 'good' : ''}" data-a="beard">${L.beard ? '🧔 Beard On' : 'Clean Shaven'}</button></div>
          ${!locked ? `<div class="row"><span>Complexion / Skin Tone</span><span>${swatch(skins, 'skin', L.skin)}</span></div>` : ''}
        ` : ''}
        ${mode !== 'barber' ? `
          <div class="row"><span>Shirt / Jacket</span><span>${swatch(shirts, 'shirt', L.shirt)}</span></div>
          <div class="row"><span>Hats & Caps</span><span>${swatch(hats, 'hat', L.hat)}</span></div>
          <div class="row"><span>Sunglasses</span><button class="btn small ${L.shades ? 'good' : ''}" data-a="shades">${L.shades ? 'Wearing Shades' : 'No Shades'}</button></div>
        ` : ''}
      </div>
    `, {
      act(a, v) {
        if (a === 'done') {
          if (!handle) {
            const n = prompt('Enter your character name before entering the city:', 'Tendai');
            handle = (n && n.trim() ? n.trim() : 'Tendai').slice(0, 20);
            localStorage.setItem('fch_mp_name', handle);
          }
          localStorage.setItem('fch_created', '1');
          applyLookToPlayer(L);
          if (G.PLAYER && G.PLAYER._escapedOrange && L.shirt && L.shirt !== '#ea580c') {
            G.PLAYER._escapedOrange = false;
            if (typeof notify === 'function') notify('👕 Changed out of prison orange! Escapee heat cleared.', '#3ef0a8', 3.5);
          }
          saveLook(L, voice, gender);
          G.closePanel();
          return;
        }
        if (a === 'hair') L.hair = v;
        if (a === 'beard') L.beard = !L.beard;
        if (a === 'skin' && !locked) L.skin = v;
        if (a === 'shirt') L.shirt = v;
        if (a === 'hat') L.hat = v === 'null' ? null : v;
        if (a === 'shades') L.shades = !L.shades;
        if (a === 'gen' && !locked) { gender = v; voice = v === 'f' ? 'Aoede' : 'Puck'; }
        if (a === 'voc') voice = v;
        if (a === 'name') {
          const n = prompt('Character Name:', handle || 'Tendai');
          if (n && n.trim()) { handle = n.trim().slice(0, 20); localStorage.setItem('fch_mp_name', handle); }
        }
        applyLookToPlayer(L);
        saveLook(L, voice, gender);
        openWardrobe(mode);
      }
    });
    const pnl = document.getElementById('panel');
    if (pnl) pnl.classList.add('fch-g6-panel');
  }

  /* ── 5. GTA 6 Loadout Overlay (Image 4: Weapons | Items cards) ────────── */
  const loEl = document.createElement('div');
  loEl.id = 'fch-loadout';
  document.body.appendChild(loEl);
  let loTab = 'weapons';

  function renderLoadout() {
    const G = window.__G;
    if (!G || !G.PS || !G.WEAPONS) return;
    const cash = G.PS.money || 0;
    const L = G.PLAYER && G.PLAYER.look ? G.PLAYER.look : {};
    let cards = '';
    if (loTab === 'weapons') {
      const owned = (G.W_ORDER || Object.keys(G.WEAPONS)).filter(w => w === 'fists' || (G.PS.weapons && G.PS.weapons[w] && G.PS.weapons[w].have));
      cards = owned.map(id => {
        const W = G.WEAPONS[id] || { name: 'Fists', icon: '✊', melee: true };
        const eq = G.PS.cur === id || (!G.PS.cur && id === 'fists');
        const ammo = W.melee || id === 'fists' ? 'MELEE' : `${(G.PS.weapons[id] && G.PS.weapons[id].ammo) || 0}`;
        return `<div class="fch-lo-card ${eq ? 'eq' : ''}" data-w="${id}">
          <div class="ico">${W.icon || '🔫'}</div>
          <div class="nm">${W.name || id}</div>
          <div class="st">${eq ? 'EQUIPPED' : ammo}</div>
        </div>`;
      }).join('') + (owned.length <= 1 ? `<div class="fch-lo-card" style="opacity:.65;cursor:default"><div class="ico">🛒</div><div class="nm">No Guns Yet</div><div class="st">Visit Gun Shop</div></div>` : '');
    } else {
      cards = `
        <div class="fch-lo-card ${L.hat ? 'eq' : ''}" data-gear="hat"><div class="ico">🧢</div><div class="nm">Cap / Hat</div><div class="st">${L.hat ? 'ON' : 'OFF'}</div></div>
        <div class="fch-lo-card ${L.shades ? 'eq' : ''}" data-gear="shades"><div class="ico">🕶️</div><div class="nm">Sunglasses</div><div class="st">${L.shades ? 'ON' : 'OFF'}</div></div>
        <div class="fch-lo-card" data-gear="wardrobe"><div class="ico">👕</div><div class="nm">Wardrobe</div><div class="st">OPEN</div></div>
        <div class="fch-lo-card" data-gear="creator"><div class="ico">👤</div><div class="nm">Character</div><div class="st">EDIT</div></div>
      `;
    }
    loEl.innerHTML = `
      <div class="fch-lo-cash">$${cash.toLocaleString()}<span>LOADOUT · TAB / Q TO CLOSE</span></div>
      <div class="fch-lo-tabs">
        <button class="${loTab === 'weapons' ? 'on' : ''}" data-lt="weapons">WEAPONS</button>
        <button class="${loTab === 'items' ? 'on' : ''}" data-lt="items">ITEMS & GEAR</button>
      </div>
      <div class="fch-lo-grid">${cards}</div>
    `;
    loEl.querySelectorAll('[data-lt]').forEach(b => b.onclick = () => { loTab = b.dataset.lt; renderLoadout(); });
    loEl.querySelectorAll('[data-w]').forEach(c => c.onclick = () => {
      G.PS.cur = c.dataset.w;
      if (G.PLAYER) G.PLAYER.weapon = c.dataset.w;
      renderLoadout();
    });
    loEl.querySelectorAll('[data-gear]').forEach(c => c.onclick = () => {
      const g = c.dataset.gear;
      if (g === 'hat') { L.hat = L.hat ? null : '#ff5ca8'; applyLookToPlayer(L); saveLook(L); renderLoadout(); }
      else if (g === 'shades') { L.shades = !L.shades; applyLookToPlayer(L); saveLook(L); renderLoadout(); }
      else if (g === 'wardrobe') { loEl.classList.remove('open'); openWardrobe('clothes'); }
      else if (g === 'creator') { loEl.classList.remove('open'); openWardrobe('online'); }
    });
  }

  /* ── 6. GTA 6 Pause Hub (Image 3: MAP | BRIEF | STATS | SETTINGS | GAME | ONLINE) ─ */
  let pauseTab = 'chapters';

  function openGta6Pause(tab) {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready) return;
    pauseTab = tab || pauseTab || 'chapters';
    if (pauseTab === 'map') { G.openMap(); return; }
    if (pauseTab === 'settings') { openGta6Settings(false, 'gameplay'); return; }
    if (pauseTab === 'online') { openWardrobe('online'); return; }

    const hr = G.ENV ? G.ENV.time : 12;
    const clock = `${String(Math.floor(hr)).padStart(2, '0')}:${String(Math.floor((hr % 1) * 60)).padStart(2, '0')}`;
    const cash = G.PS ? (G.PS.money || 0) : 0;
    const handle = localStorage.getItem('fch_mp_name') || 'Hustler';

    let body = '';
    if (pauseTab === 'chapters') {
      const stData = G.xStS ? G.xStS() : null;
      const ch = stData ? (stData.ch || 0) : 0;
      const chapters = [
        ['Chapter I · Mbare Hustle', 'Mbare Yard, Harare', 'Survive your first days and build your hideout.'],
        ['Chapter II · Street Syndicate', 'Chitungwiza & CBD', 'Cross paths with the Harare Syndicate and run contracts.'],
        ['Chapter III · Southern Heat', 'Bulawayo & Highway', 'Take on Bulawayo Cobras and armoured van heists.'],
        ['Chapter IV · Eastern Highlanders', 'Mutare & Kariba', 'Control smuggling routes through Mutare & Lake Kariba.'],
        ['Chapter V · State House Endgame', 'Borrowdale, Harare', 'Breach Borrowdale State House and Zimbabwe Military Bases.']
      ];
      body = `<div class="grid">${chapters.map((c, i) => {
        const done = ch > i, active = ch === i;
        return `<div class="card ${done ? 'owned' : ''}" style="${active ? 'border-color:#ff69b4' : ''}">
          <div class="t"><span>${c[0]}</span><span class="pill ${done ? 'g' : active ? 'y' : ''}">${done ? 'DONE' : active ? 'ACTIVE' : 'NEXT'}</span></div>
          <div class="d"><b>${c[1]}</b><br>${c[2]}</div>
        </div>`;
      }).join('')}</div>`;
    } else if (pauseTab === 'places') {
      const places = Array.isArray(window.__FCH_PLACES) ? window.__FCH_PLACES : [];
      body = places.map(pl => `
        <div class="row">
          <div><b style="color:${pl.labelColor || '#fff'}">${pl.icon} ${pl.name}</b><div class="muted" style="font-size:12px">${pl.desc}</div></div>
          <button class="btn small" data-a="gpsplace" data-v="${pl.id}">📍 Set GPS</button>
        </div>
      `).join('');
    } else if (pauseTab === 'stats') {
      const st = (G.PS && G.PS.stats) || {};
      body = `
        <div class="row"><span>Cash on Hand</span><span class="money">$${cash.toLocaleString()}</span></div>
        <div class="row"><span>Wanted Level</span><span>${'⭐'.repeat(G.WANTED ? G.WANTED.level : 0) || 'Clean'}</span></div>
        <div class="row"><span>Districts Discovered</span><span>${G.PS && G.PS.found ? G.PS.found.length : 0}</span></div>
        <div class="row"><span>Vehicles Stolen</span><span>${st.cars || 0}</span></div>
      `;
    }

    const tabs = [
      ['map', 'MAP'],
      ['chapters', 'BRIEF'],
      ['places', 'PLACES & SHOPS'],
      ['stats', 'STATS'],
      ['settings', 'SETTINGS'],
      ['online', 'ONLINE']
    ];

    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top">
        <div class="fch-g6-brand">FREE CITY HUSTLER</div>
        <div class="fch-g6-meta">
          <div><b>${handle}</b> · ${clock}<br><span style="color:#3ef0a8;font-weight:800">$${cash.toLocaleString()}</span></div>
          <button class="btn small good" data-a="resume">▶ Resume</button>
          <button class="btn small" data-a="quit">Save & Exit</button>
        </div>
      </div>
      <div class="fch-g6-tabs">
        ${tabs.map(([k, lbl]) => `<button class="${pauseTab === k ? 'on' : ''}" data-a="ptab" data-v="${k}">${lbl}</button>`).join('')}
      </div>
      <div style="max-height:56vh;overflow:auto;position:relative;z-index:2">${body}</div>
    `, {
      act(a, v) {
        if (a === 'resume') G.closePanel();
        else if (a === 'quit') { G.saveGame(); G.closePanel(); G.showTitle(); }
        else if (a === 'ptab') openGta6Pause(v);
        else if (a === 'gpsplace') {
          const pl = (window.__FCH_PLACES || []).find(p => p.id === v);
          if (pl) {
            G.GAME.waypoint = [typeof pl.x === 'function' ? pl.x() : pl.x, typeof pl.y === 'function' ? pl.y() : pl.y];
            G.closePanel();
            if (typeof notify === 'function') notify(`📍 GPS set to ${pl.name}`, '#3ef0a8', 4);
          }
        }
      }
    });
    const pnl = document.getElementById('panel');
    if (pnl) pnl.classList.add('fch-g6-panel');
  }

  /* ── 7. Proximity Barber / Clothing Store Prompt & Hooks ───────────────── */
  const shopPrompt = document.createElement('div');
  shopPrompt.style.cssText = 'position:fixed;left:50%;bottom:146px;transform:translateX(-50%);background:rgba(10,13,22,0.9);color:#fff;border:1px solid #ff69b4;border-radius:99px;padding:6px 15px;font-size:12.5px;font-weight:700;z-index:42;display:none;cursor:pointer;';
  document.body.appendChild(shopPrompt);
  let nearShop = null;
  shopPrompt.onclick = () => { if (nearShop) openWardrobe(nearShop.kind); };

  setInterval(() => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    // Apply saved appearance once game starts — or prompt new player to create their Name & Avatar
    if (!G.PLAYER._lookLoaded) {
      G.PLAYER._lookLoaded = true;
      const saved = loadSavedLook();
      if (saved) applyLookToPlayer(saved);
      if (localStorage.getItem('fch_created') !== '1') {
        setTimeout(() => openWardrobe('create'), 350);
      }
    }
    const P = G.PLAYER;
    const px = P.vehicle ? P.vehicle.x : P.x, py = P.vehicle ? P.vehicle.y : P.y;
    nearShop = null;
    for (const pl of (window.__FCH_PLACES || [])) {
      if (pl.kind !== 'barber' && pl.kind !== 'clothes') continue;
      if (Math.hypot(px - pl.x(), py - pl.y()) < 85) { nearShop = pl; break; }
    }
    if (nearShop) {
      shopPrompt.innerHTML = `<b style="color:#ff69b4">[E]</b> ${nearShop.icon} Enter ${nearShop.name}`;
      shopPrompt.style.display = 'block';
    } else {
      shopPrompt.style.display = 'none';
    }
  }, 250);

  const hookTimer = setInterval(() => {
    if (!window.__G || !window.__G.pauseMenu) return;
    clearInterval(hookTimer);
    window.__openUnifiedPause = () => openGta6Pause('chapters');
    window.__G.pauseMenu = window.__openUnifiedPause;
    window.__G.settingsMenu = ft => openGta6Settings(ft, 'gameplay');
  }, 100);
  window.__fchToggleLoadout = () => {
    loEl.classList.toggle('open');
    if (loEl.classList.contains('open')) renderLoadout();
  };
  window.__fchTogglePhone = () => {
    const G = window.__G;
    const pnl = document.getElementById('panel');
    if (pnl && !pnl.classList.contains('hidden') && pnl.querySelector('.fch-phone')) {
      G && G.closePanel && G.closePanel();
    } else if (typeof window.xP86Open === 'function') {
      window.xP86Open('home');
    } else if (G && G.journalMenu) {
      G.journalMenu();
    }
  };

  addEventListener('keydown', e => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if ((e.key === 'c' || e.key === 'C')) {
      e.preventDefault();
      const S = G.SETTINGS;
      if ((S.tilt || 0) < 30) { S.tilt = 45; S.carUp = true; if (typeof XV201 !== 'undefined') XV201.mode = 2; G.cam.uz = 1.3; if (typeof notify === 'function') notify('📷 Camera: Angled Street View', '#38e8ff', 2); }
      else if ((S.tilt || 0) < 60) { S.tilt = 70; S.carUp = true; if (typeof XV201 !== 'undefined') XV201.mode = 2; G.cam.uz = 1.75; if (typeof notify === 'function') notify('📷 Camera: 3rd-Person Chase View', '#38e8ff', 2); }
      else { S.tilt = 0; S.carUp = false; if (typeof XV201 !== 'undefined') { XV201.mode = 0; XV201.a = 0; } G.cam.uz = 1.15; if (typeof notify === 'function') notify('📷 Camera: Classic Top-Down', '#38e8ff', 2); }
      if (typeof saveSettings === 'function') saveSettings();
      return;
    }
    if (e.key === 'Tab' || e.key === 'q' || e.key === 'Q') {
      e.preventDefault();
      loEl.classList.toggle('open');
      if (loEl.classList.contains('open')) renderLoadout();
      return;
    }
    if ((e.key === 'e' || e.key === 'E') && nearShop) {
      e.preventDefault();
      openWardrobe(nearShop.kind);
      return;
    }
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      if (loEl.classList.contains('open')) { e.preventDefault(); loEl.classList.remove('open'); return; }
      const titleEl = document.getElementById('title');
      const panelEl = document.getElementById('panel');
      const npcDlg = document.getElementById('npc-voice-hud');
      if (npcDlg && npcDlg.style.display === 'block') return;
      if (titleEl && !titleEl.classList.contains('hidden')) return;
      if (panelEl && !panelEl.classList.contains('hidden') && panelEl.querySelector('.fch-g6-panel, .fch-g6-top')) {
        e.preventDefault(); e.stopImmediatePropagation(); G.closePanel(); return;
      }
      if (panelEl && panelEl.classList.contains('hidden')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        openGta6Pause('chapters');
      }
    }
  }, true);
})();
