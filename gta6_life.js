// Free City Hustler — Realistic Android Smartphone + All 10 GTA 6 Life-Sim Features
(function () {
  const CONTACTS_KEY = 'fch_phone_contacts_v1';
  const SMS_KEY = 'fch_phone_sms_v1';
  const STOCKS_KEY = 'fch_stocks_v1';

  const DEFAULT_CONTACTS = [
    { name: 'Mechanic (Garages)', num: '+263 123 00111', sys: 'mechanic' },
    { name: 'Defense Lawyer', num: '+263 123 00911', sys: 'lawyer' },
    { name: 'Roadside Fuel / EV', num: '+263 123 00444', sys: 'fuel' },
    { name: 'Heist Broker', num: '+263 123 00777', sys: 'heist' }
  ];

  function loadJSON(k, fb) { try { return JSON.parse(localStorage.getItem(k) || 'null') || fb; } catch { return fb; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

  const ST = {
    tab: 'home',
    dial: '',
    followers: Number(localStorage.getItem('fch_followers') || 120),
    reels: [{ user: '@harare_live', txt: 'Welcome to Free City! Watch out for Borrowdale State House patrols.', likes: 48 }],
    stocks: [
      { sym: 'ECO', name: 'Ecoconect Mobile', price: 42, owned: 0 },
      { sym: 'DLT', name: 'Delta Corp', price: 88, owned: 0 },
      { sym: 'GLD', name: 'ZimGold ETF', price: 155, owned: 0 },
      { sym: 'TSL', name: 'VoltEV Motors', price: 210, owned: 0 },
      { sym: 'ZBTC', name: 'ZimBit Crypto', price: 420, owned: 0 }
    ],
    crouch: false,
    gymLv: Number(localStorage.getItem('fch_gym_lv') || 1),
    o2: 100,
    bizIncome: 0,
    courtOffered: false
  };
  const savedStocks = loadJSON(STOCKS_KEY, null);
  if (Array.isArray(savedStocks)) {
    for (const s of ST.stocks) {
      const m = savedStocks.find(x => x.sym === s.sym);
      if (m) s.owned = m.owned || 0;
    }
  }

  function addReel(txt) {
    ST.followers += 18 + Math.floor(Math.random() * 55);
    localStorage.setItem('fch_followers', String(ST.followers));
    ST.reels.unshift({ user: '@street_cam', txt, likes: 24 + Math.floor(Math.random() * 240) });
    if (ST.reels.length > 18) ST.reels.pop();
  }

  // Live Mini HUD Bar (Vehicle Fuel/EV, Crouch/Stealth, Underwater O2)
  const lifeHud = document.createElement('div');
  lifeHud.style.cssText = 'position:fixed;right:18px;bottom:86px;z-index:35;display:none;flex-direction:column;gap:5px;align-items:flex-end;pointer-events:none;font-family:"Segoe UI",Arial,sans-serif;font-size:11.5px;font-weight:800;';
  document.body.appendChild(lifeHud);

  function openSmartPhone(tab) {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready) return;
    if (tab) ST.tab = tab;
    const contacts = loadJSON(CONTACTS_KEY, DEFAULT_CONTACTS);
    const smsList = loadJSON(SMS_KEY, [{ from: 'Heist Broker', text: 'Tap Heists on your Android to launch a Co-Op Vault job!', ts: 'Now' }]);
    const myNum = window.__FCH_MY_PHONE || '+263 123 10000';
    const peers = window.__FCH_MP_PEERS ? Array.from(window.__FCH_MP_PEERS.values()) : [];
    const hr = G.ENV ? G.ENV.time : 12;
    const clock = `${String(Math.floor(hr)).padStart(2, '0')}:${String(Math.floor((hr % 1) * 60)).padStart(2, '0')}`;
    const bat = 72 + Math.floor(((G.ENV?.day || 1) * 7) % 27);

    let body = '';
    if (ST.tab === 'home') {
      const apps = [
        ['dialer', '📞', 'Phone', '#22c55e'],
        ['sms', '💬', 'Messages', '#3b82f6'],
        ['reels', '🎬', 'Reels', '#ec4899'],
        ['empire', '📈', 'Markets', '#f59e0b'],
        ['heist', '🏦', 'Co-Op Heist', '#ef4444'],
        ['food', '🍔', 'Food & Gym', '#10b981'],
        ['fuel', '⛽', 'Fuel / Fix', '#06b6d4'],
        ['lawyer', '⚖️', 'Lawyer', '#8b5cf6'],
        ['map', '🗺️', 'GPS Map', '#0ea5e9'],
        ['classic', '📋', 'Jobs', '#6366f1'],
        ['settings', '⚙️', 'Settings', '#64748b'],
        ['close', '🔒', 'Lock', '#334155']
      ];
      body = `
        <div style="text-align:center;padding:10px 0 4px">
          <div style="font-size:32px;font-weight:800;color:#fff;letter-spacing:1px">${clock}</div>
          <div style="font-size:11px;color:#38e8ff;font-weight:700">${myNum} · Strength Lv.${ST.gymLv}</div>
        </div>
        <div class="fch-and-grid">
          ${apps.map(([id, ic, lbl, bg]) => `<button class="fch-and-app" data-a="app_go" data-v="${id}"><i style="background:${bg}">${ic}</i><span>${lbl}</span></button>`).join('')}
        </div>`;
    } else if (ST.tab === 'dialer') {
      const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
      body = `
        <div style="background:rgba(0,0,0,0.4);border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:8px;margin-bottom:8px;text-align:center">
          <div style="font-size:10px;color:#38e8ff">My Number: ${myNum}</div>
          <input id="fch-dial-in" value="${ST.dial}" placeholder="+263 123 XXXXX" style="width:100%;background:transparent;border:0;color:#fff;font-size:18px;font-weight:800;text-align:center;outline:none;letter-spacing:1px" />
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px">
          ${keys.map(k => `<button class="btn small" data-a="dkey" data-v="${k}" style="font-size:15px;padding:8px 0">${k}</button>`).join('')}
        </div>
        <div style="display:flex;gap:6px;margin-bottom:8px">
          <button class="btn small good" data-a="dcall" style="flex:1">📞 Call</button>
          <button class="btn small" data-a="dsave" style="flex:1">💾 Save</button>
          <button class="btn small" data-a="dclr">⌫</button>
        </div>
        <div style="font-size:10.5px;font-weight:800;color:#94a3b8;margin:4px 0">CONTACTS & ONLINE PLAYERS</div>
        <div style="max-height:145px;overflow-y:auto">
          ${peers.map(p => `<div class="row" style="padding:5px"><span>🟢 ${p.name}<br><small class="muted">${p.phone || ''}</small></span><span><button class="btn small good" data-a="callpeer" data-v="${p.id}">📞</button> <button class="btn small" data-a="smspeer" data-v="${p.id}">💬</button></span></div>`).join('')}
          ${contacts.map((c, i) => `<div class="row" style="padding:5px"><span>👤 ${c.name}<br><small class="muted">${c.num}</small></span><span><button class="btn small good" data-a="callc" data-v="${i}">📞</button> <button class="btn small" data-a="smsc" data-v="${i}">💬</button></span></div>`).join('')}
        </div>`;
    } else if (ST.tab === 'sms') {
      body = `
        <div style="max-height:290px;overflow-y:auto;margin-bottom:8px">
          ${smsList.map(m => `<div class="card" style="padding:7px 9px;margin-bottom:6px"><div class="t"><span>${m.from}</span><span class="muted">${m.ts || ''}</span></div><div class="d">${m.text}</div></div>`).join('')}
        </div>
        <div style="display:flex;gap:6px;flex-direction:column">
          <input id="fch-sms-to" placeholder="To: +263 123 XXXXX or Name" style="background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);border-radius:8px;padding:6px 8px;color:#fff;font-size:12px" />
          <div style="display:flex;gap:6px">
            <input id="fch-sms-txt" placeholder="Type text message…" style="flex:1;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);border-radius:8px;padding:6px 8px;color:#fff;font-size:12px" />
            <button class="btn small good" data-a="sendsms">Send</button>
          </div>
        </div>`;
    } else if (ST.tab === 'reels') {
      body = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <span class="pill p">🔥 ${ST.followers.toLocaleString()} Followers</span>
          <button class="btn small" data-a="postreel">📸 Post Clip</button>
        </div>
        <div style="max-height:350px;overflow-y:auto">
          ${ST.reels.map(r => `<div class="card" style="padding:8px;margin-bottom:6px"><div class="t"><span>${r.user}</span><span class="pill">❤️ ${r.likes}</span></div><div class="d">${r.txt}</div></div>`).join('')}
        </div>`;
    } else if (ST.tab === 'empire') {
      body = `
        <div class="card" style="padding:8px;margin-bottom:8px;border-color:#3ef0a8">
          <div class="t"><span>🏢 Business Empire Vault</span><span class="pill g">$${ST.bizIncome}</span></div>
          <button class="btn small good" data-a="collect_biz" style="width:100%;margin-top:6px">💵 Collect Passive Income ($${ST.bizIncome})</button>
        </div>
        <div style="font-size:11px;font-weight:800;color:#38e8ff;margin-bottom:4px">📈 ZIMBABWE STOCKS & CRYPTO</div>
        ${ST.stocks.map((s, i) => `<div class="row" style="padding:5px"><span><b>${s.sym}</b> $${s.price} <small class="muted">(${s.owned})</small></span><span><button class="btn small good" data-a="buy_stk" data-v="${i}">Buy</button> <button class="btn small" data-a="sell_stk" data-v="${i}">Sell</button></span></div>`).join('')}`;
    } else if (ST.tab === 'food') {
      body = `
        <div class="card" style="padding:9px;margin-bottom:8px"><div class="t"><span>🏋️ Gym & Body</span><span class="pill p">Strength Lv.${ST.gymLv}</span></div><div class="d">Max HP: ${G.PLAYER.maxHp || 100} · Melee Bonus: +${ST.gymLv * 10}%</div><button class="btn small good" data-a="svc_gym" style="width:100%;margin-top:6px">🏋️ Train at Gym ($50 -> +10 Max HP)</button></div>
        <div class="card" style="padding:9px;margin-bottom:8px"><div class="t"><span>🍲 Sadza & Nyama Grill</span><span class="pill g">$25</span></div><div class="d">Restores +45 HP & full Stamina.</div><button class="btn small" data-a="svc_food" style="width:100%;margin-top:6px">Eat Meal ($25)</button></div>
        <div class="card" style="padding:9px"><div class="t"><span>🍔 Chicken Burger & Drink</span><span class="pill g">$18</span></div><div class="d">Quick street snack (+30 HP).</div><button class="btn small" data-a="svc_snack" style="width:100%;margin-top:6px">Buy Snack ($18)</button></div>`;
    } else if (ST.tab === 'heist') {
      body = `
        <div class="card" style="padding:10px;border-color:#ff4fd8">
          <div class="t"><span>🏦 Harare Central Vault Heist</span><span class="pill y">$25,000+</span></div>
          <div class="d">Invite online lobby teammates to join your crew, breach the vault, and split the score!</div>
          <button class="btn small" data-a="invite_heist" style="width:100%;margin-top:8px">📡 Invite Online Crew (${peers.length} online)</button>
          <button class="btn small good" data-a="svc_heist" style="width:100%;margin-top:6px">💥 Launch Vault Heist Now</button>
        </div>`;
    } else if (ST.tab === 'classic') {
      const jobList = typeof x222JobList === 'function' ? x222JobList().slice(0, 8) : [];
      body = `
        <div style="font-size:11px;font-weight:800;color:#38e8ff;margin-bottom:6px">📋 ACTIVE JOBS & CONTRACTS</div>
        ${jobList.length ? jobList.map(j => `<div class="card" style="padding:7px;margin-bottom:6px"><div class="t"><span>${j.ic || '📌'} ${j.title}</span></div><div class="d">${j.sub || ''}</div></div>`).join('') : '<div class="muted" style="font-size:12px">Explore Harare & talk to NPCs with ! for side jobs.</div>'}`;
    } else if (ST.tab === 'settings') {
      const S = G.SETTINGS || {};
      body = `
        <div style="font-size:11px;font-weight:800;color:#94a3b8;margin-bottom:8px">⚙️ PHONE & GAME QUICK SETTINGS</div>
        <div class="row" style="padding:6px"><span>Sound Vol: ${Math.round((S.volume ?? 0.7) * 100)}%</span><button class="btn small" data-a="ph_vol">Cycle</button></div>
        <div class="row" style="padding:6px"><span>Music/Radio: ${Math.round((S.music ?? 0.5) * 100)}%</span><button class="btn small" data-a="ph_mus">Cycle</button></div>
        <div class="row" style="padding:6px"><span>Auto-Aim: ${S.autoAim ? 'ON' : 'OFF'}</span><button class="btn small" data-a="ph_aim">Toggle</button></div>`;
    }

    G.openPanel(`
      <div class="x216ph fch-phone">
        <div class="fch-and-screen">
          <div class="fch-punch"></div>
          <div class="fch-status">
            <span>${clock}</span>
            <span>📶 5G · 📡 Wi-Fi · 🔋 ${bat}%</span>
          </div>
          <div style="flex:1;overflow-y:auto;padding:4px 12px 10px">${body}</div>
          <div class="fch-and-nav">
            <button data-a="and_back" title="Back">◁</button>
            <button data-a="and_home" title="Home">○</button>
            <button data-a="and_close" title="Close">▢</button>
          </div>
        </div>
      </div>
    `, {
      act(a, v) {
        if (a === 'and_close') { G.closePanel(); return; }
        if (a === 'and_home') { openSmartPhone('home'); return; }
        if (a === 'and_back') { if (ST.tab === 'home') G.closePanel(); else openSmartPhone('home'); return; }
        if (a === 'app_go') {
          if (v === 'close') { G.closePanel(); return; }
          if (v === 'map') { G.openMap(); return; }
          if (v === 'classic') { openSmartPhone('classic'); return; }
          if (v === 'settings') { openSmartPhone('settings'); return; }
          if (v === 'fuel') { handleSysCall('fuel'); return; }
          if (v === 'lawyer') { handleSysCall('lawyer'); return; }
          openSmartPhone(v); return;
        }
        if (a === 'dkey') { const inp = document.getElementById('fch-dial-in'); ST.dial = ((inp ? inp.value : ST.dial) + v).slice(0, 18); openSmartPhone('dialer'); }
        else if (a === 'dclr') { const inp = document.getElementById('fch-dial-in'); ST.dial = (inp ? inp.value : ST.dial).slice(0, -1); openSmartPhone('dialer'); }
        else if (a === 'dsave') {
          const inp = document.getElementById('fch-dial-in');
          const num = (inp ? inp.value : ST.dial).trim();
          if (!num) return;
          const nm = prompt('Contact Name:', 'Friend');
          if (!nm) return;
          contacts.unshift({ name: nm.trim().slice(0, 24), num });
          saveJSON(CONTACTS_KEY, contacts);
          openSmartPhone('dialer');
        } else if (a === 'dcall') {
          const inp = document.getElementById('fch-dial-in');
          const num = (inp ? inp.value : ST.dial).trim();
          const matchPeer = peers.find(p => p.phone === num);
          if (matchPeer && window.__FCH_MP_CALL) { window.__FCH_MP_CALL(matchPeer.id); return; }
          const matchC = contacts.find(c => c.num === num);
          if (matchC && matchC.sys) { handleSysCall(matchC.sys); return; }
          notify(`📞 Dialing ${num || '...'} — No answer`, '#38e8ff', 3);
        } else if (a === 'callpeer' && window.__FCH_MP_CALL) { window.__FCH_MP_CALL(Number(v)); }
        else if (a === 'smspeer') {
          const p = peers.find(x => String(x.id) === String(v));
          if (p) { const msg = prompt(`SMS to ${p.name}:`); if (msg && window.__FCH_MP_SMS) window.__FCH_MP_SMS(p.id, msg); }
        } else if (a === 'callc') {
          const c = contacts[Number(v)];
          if (c && c.sys) handleSysCall(c.sys); else if (c) notify(`📞 Calling ${c.name}…`, '#38e8ff', 3);
        } else if (a === 'smsc') {
          const c = contacts[Number(v)];
          if (c) { openSmartPhone('sms'); setTimeout(() => { const el = document.getElementById('fch-sms-to'); if (el) el.value = c.num; }, 20); }
        } else if (a === 'sendsms') {
          const to = (document.getElementById('fch-sms-to')?.value || '').trim();
          const txt = (document.getElementById('fch-sms-txt')?.value || '').trim();
          if (!to || !txt) return;
          const p = peers.find(x => x.phone === to || x.name.toLowerCase() === to.toLowerCase());
          if (p && window.__FCH_MP_SMS) window.__FCH_MP_SMS(p.id, txt);
          smsList.unshift({ from: `To: ${to}`, text: txt, ts: clock });
          saveJSON(SMS_KEY, smsList.slice(0, 25));
          openSmartPhone('sms');
        } else if (a === 'postreel') {
          addReel(`Just posted live from ${typeof placeName === 'function' ? placeName(G.PLAYER.x, G.PLAYER.y) : 'Harare'}! 🔥`);
          openSmartPhone('reels');
        } else if (a === 'collect_biz') {
          if (ST.bizIncome <= 0) return notify('No passive income ready yet!', '#ffc93c', 2.5);
          G.PS.money = (G.PS.money || 0) + ST.bizIncome;
          notify(`💵 Collected $${ST.bizIncome} from your Business Empire!`, '#3ef0a8', 3.5);
          ST.bizIncome = 0; openSmartPhone('empire');
        } else if (a === 'buy_stk') {
          const s = ST.stocks[Number(v)];
          if (s && (G.PS?.money || 0) >= s.price) { G.PS.money -= s.price; s.owned++; saveJSON(STOCKS_KEY, ST.stocks); openSmartPhone('empire'); }
          else notify('Not enough cash!', '#ff5a5a', 2.5);
        } else if (a === 'sell_stk') {
          const s = ST.stocks[Number(v)];
          if (s && s.owned > 0) { G.PS.money += s.price; s.owned--; saveJSON(STOCKS_KEY, ST.stocks); openSmartPhone('empire'); }
        } else if (a === 'svc_food' || a === 'svc_snack') {
          const cost = a === 'svc_food' ? 25 : 18, heal = a === 'svc_food' ? 45 : 30;
          if ((G.PS?.money || 0) < cost) return notify(`Need $${cost}!`, '#ff5a5a', 2.5);
          G.PS.money -= cost; G.PLAYER.hp = Math.min(G.PLAYER.maxHp || 100, G.PLAYER.hp + heal); G.PLAYER.stamina = 100;
          notify(`🍔 Ate meal! +${heal} HP & Full Stamina`, '#3ef0a8', 3);
        } else if (a === 'svc_gym') {
          if ((G.PS?.money || 0) < 50) return notify('Need $50!', '#ff5a5a', 2.5);
          G.PS.money -= 50; ST.gymLv++; localStorage.setItem('fch_gym_lv', String(ST.gymLv));
          G.PLAYER.maxHp = (G.PLAYER.maxHp || 100) + 10; G.PLAYER.hp = G.PLAYER.maxHp;
          notify(`🏋️ Gym Lv.${ST.gymLv}! Max HP: ${G.PLAYER.maxHp}`, '#38e8ff', 3.5);
          openSmartPhone('food');
        } else if (a === 'invite_heist') {
          if (window.__FCH_MP_INVITE_HEIST) window.__FCH_MP_INVITE_HEIST();
          notify('📡 Sent Co-Op Heist invite to all online players!', '#38e8ff', 3.5);
        } else if (a === 'svc_heist') { handleSysCall('heist'); }
        else if (a === 'ph_vol') { G.SETTINGS.volume = Math.round((((G.SETTINGS.volume ?? 0.7) + 0.2) % 1.1) * 10) / 10; if (typeof saveSettings === 'function') saveSettings(); openSmartPhone('settings'); }
        else if (a === 'ph_mus') { G.SETTINGS.music = Math.round((((G.SETTINGS.music ?? 0.5) + 0.2) % 1.1) * 10) / 10; if (typeof saveSettings === 'function') saveSettings(); openSmartPhone('settings'); }
        else if (a === 'ph_aim') { G.SETTINGS.autoAim = !G.SETTINGS.autoAim; if (typeof saveSettings === 'function') saveSettings(); openSmartPhone('settings'); }
      }
    });
    const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
  }

  function handleSysCall(sys) {
    const G = window.__G;
    if (!G || !G.PLAYER) return;
    if (sys === 'fuel') {
      if ((G.PS?.money || 0) < 35) return notify('Need $35 for Roadside Fuel/EV!', '#ff5a5a', 2.5);
      if (!G.PLAYER.vehicle) return notify('Get inside a vehicle first!', '#ffc93c', 2.5);
      G.PS.money -= 35; G.PLAYER.vehicle._fuel = 100; G.PLAYER.vehicle._flatTire = false;
      notify(G.PLAYER.vehicle.model === 'tesla' ? '⚡ Tesla Supercharged & Tires fixed!' : '⛽ Tank refueled & Tires fixed!', '#3ef0a8', 3);
    } else if (sys === 'mechanic') {
      if ((G.PS?.money || 0) < 60) return notify('Need $60 for Mobile Mechanic!', '#ff5a5a', 2.5);
      if (!G.PLAYER.vehicle) return notify('Get inside a vehicle first!', '#ffc93c', 2.5);
      G.PS.money -= 60; G.PLAYER.vehicle.hp = G.PLAYER.vehicle.maxHp || 100; G.PLAYER.vehicle._flatTire = false;
      notify('🔧 Vehicle & Tires repaired 100%!', '#3ef0a8', 3);
    } else if (sys === 'lawyer') {
      if (typeof XPR20 !== 'undefined' && XPR20.on && XPR20.on.o) {
        if ((G.PS?.money || 0) < 350) return notify('Lawyer bail fee is $350!', '#ff5a5a', 3);
        G.PS.money -= 350;
        XPR20.on.o.timer = Math.max(10, XPR20.on.o.timer * 0.45);
        notify('⚖️ Defense Lawyer met you at Chikurubi & cut your sentence by 55%!', '#3ef0a8', 4);
      } else {
        const pd = (window.__FCH_PLACES || []).find(pl => pl.kind === 'police');
        if (pd && G.GAME) G.GAME.waypoint = [pd.x(), pd.y()];
        notify('📞 Defense Lawyer: "Meet me outside Harare Central if you catch a case — no fee just to talk."', '#38e8ff', 4.5);
      }
    } else if (sys === 'heist') {
      G.closePanel();
      const P = G.PLAYER;
      const ang = Math.random() * Math.PI * 2;
      const hx = P.x + Math.cos(ang) * 750, hy = P.y + Math.sin(ang) * 750;
      if (G.GAME) G.GAME.waypoint = [hx, hy];
      window.__fchActiveHeist = { x: hx, y: hy, pay: 25000 };
      notify('📞 Heist Broker: "GPS set to the Vault! Drive there & complete the heist to get paid $25,000!"', '#ff4fd8', 5);
    }
  }

  window.__fchOpenSmartPhone = openSmartPhone;

  window.addEventListener('keydown', e => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    if (e.key === 'Control') {
      ST.crouch = !ST.crouch;
      notify(ST.crouch ? '🥷 Stealth Crouch ON (-35% damage & detection)' : '🧍 Standing', '#38e8ff', 1.8);
    }
    if (e.code === 'Space' && !G.PLAYER.vehicle && G.PLAYER.inWater) {
      ST.o2 = Math.max(0, ST.o2 - 12);
      if (Math.random() < 0.42) {
        const loot = 140 + Math.floor(Math.random() * 320);
        if (G.PS) G.PS.money = (G.PS.money || 0) + loot;
        notify(`🤿 Underwater Dive! Found sunken cache (+$${loot})!`, '#3ef0a8', 3.5);
      }
    }
  });

  setInterval(() => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    const P = G.PLAYER;
    for (const s of ST.stocks) s.price = Math.max(10, Math.round(s.price * (0.95 + Math.random() * 0.11)));
    ST.bizIncome = Math.min(8000, ST.bizIncome + 18);

    // Active Heist Completion Check (must arrive at target to earn payout)
    if (window.__fchActiveHeist && Math.hypot(P.x - window.__fchActiveHeist.x, P.y - window.__fchActiveHeist.y) < 75) {
      const h = window.__fchActiveHeist;
      window.__fchActiveHeist = null;
      if (G.PS) G.PS.money = (G.PS.money || 0) + h.pay;
      if (typeof addHeat === 'function') addHeat(22, true);
      addReel('🚨 BREAKING: Crew just hit the Harare Vault for $25,000!');
      notify(`🏦 VAULT CRACKED! +$${h.pay.toLocaleString()} — Escape the 4-Star response!`, '#ff4fd8', 5.5);
    }

    // Fuel / EV Battery + Flat Tire physics
    if (P.vehicle) {
      const v = P.vehicle;
      if (v._fuel === undefined) v._fuel = 100;
      const spd = Math.hypot(v.vx || 0, v.vy || 0);
      if (spd > 15 && v._fuel > 0) v._fuel = Math.max(0, v._fuel - 0.16);
      if (v._fuel <= 0) { v.vx *= 0.84; v.vy *= 0.84; }
      if (!v._flatTire && v.hp < (v.maxHp || 100) * 0.35 && spd > 60 && Math.random() < 0.08) {
        v._flatTire = true;
        notify('🛞 TIRE BLOWOUT! Handling degraded — call Mechanic/Fuel on Phone!', '#ff9f43', 4);
      }
      if (v._flatTire) { v.vx *= 0.92; v.vy *= 0.92; v.a += (Math.random() - 0.5) * 0.06; }
    }

    // Underwater O2 recovery
    if (!P.inWater) ST.o2 = Math.min(100, ST.o2 + 12);

    // Live Mini HUD
    const pills = [];
    if (P.vehicle) {
      const f = Math.round(P.vehicle._fuel ?? 100);
      pills.push(`<span style="background:rgba(10,14,24,0.88);border:1px solid ${f < 20 ? '#ff5a5a' : '#38e8ff'};color:#fff;padding:3px 9px;border-radius:99px">${P.vehicle.model === 'tesla' ? '⚡ EV' : '⛽ Fuel'}: ${f}%${P.vehicle._flatTire ? ' · 🛞 FLAT' : ''}</span>`);
    }
    if (ST.crouch) pills.push(`<span style="background:rgba(10,14,24,0.88);border:1px solid #3ef0a8;color:#3ef0a8;padding:3px 9px;border-radius:99px">🥷 STEALTH</span>`);
    if (P.inWater) pills.push(`<span style="background:rgba(10,14,24,0.88);border:1px solid #38e8ff;color:#38e8ff;padding:3px 9px;border-radius:99px">🤿 O2: ${ST.o2}%</span>`);
    if (pills.length) { lifeHud.innerHTML = pills.join(''); lifeHud.style.display = 'flex'; }
    else lifeHud.style.display = 'none';

    // Witness Intimidation & NPCs Filming Reels
    const armed = !!(G.PS && G.PS.cur && G.PS.cur !== 'fists');
    for (const c of (G.PEDS || [])) {
      if (!c || c.dead || c.isPlayer) continue;
      const d = Math.hypot(c.x - P.x, c.y - P.y);
      if (armed && c._callingCops && d < 110) {
        c._callingCops = false; c.state = 'flee'; c.panic = 14;
        notify('🔫 Witness intimidated — dropped the phone!', '#3ef0a8', 2.5);
      }
      if (!c._filmed && d < 140 && G.WANTED && G.WANTED.level >= 2 && Math.random() < 0.04) {
        c._filmed = true;
        addReel(`🎥 Pedestrian filmed your ${G.WANTED.level}★ chase in ${typeof placeName === 'function' ? placeName(P.x, P.y) : 'Harare'}!`);
      }
    }

    // Court & Lawyer Bail Offer when sent to Prison
    if (typeof XPR20 !== 'undefined' && XPR20.on && !ST.courtOffered) {
      ST.courtOffered = true;
      setTimeout(() => {
        if (XPR20.on && (G.PS?.money || 0) >= 350) {
          notify('⚖️ Bail Hearing: Open Phone [K] -> Lawyer ($350) to cut your Chikurubi sentence!', '#ffd166', 6);
        }
      }, 2200);
    } else if (typeof XPR20 === 'undefined' || !XPR20.on) {
      ST.courtOffered = false;
    }
  }, 1400);
})();
