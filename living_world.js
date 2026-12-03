// Free City Hustler — Living World, Close-Range Grapple Robbery, Luxury Dealership,
// Property Realty, Military/Police Enlistment, Interactive House Rooms & Car Trunk Carry.
(function () {
  let packIndex = {};
  fetch('/api/voice-pack-index').then(r => r.json()).then(d => { packIndex = d || {}; }).catch(() => {});

  function playPack(cat, gender) {
    const list = packIndex[`${cat}:${gender === 'f' ? 'f' : 'm'}`] || packIndex[`${cat}:m`] || [];
    if (!list.length) return;
    try { const a = new Audio(list[Math.floor(Math.random() * list.length)]); a.volume = 0.75; a.play().catch(() => {}); } catch {}
  }

  function speakBubble(ped, text, durSec = 3.4) {
    if (!ped || ped.dead || ped.state === 'dead' || !text) return;
    ped._bubbleUntil = Date.now() + durSec * 1000;
    if (typeof window.say === 'function') window.say(ped, String(text), durSec);
  }

  // Hook window.say so during Missions or Taxi/Kombi rides, when an NPC/driver speaks to the player,
  // the player character automatically replies in a native speech bubble based on context & goals!
  let sayHooked = false;
  let lastAutoReply = 0;
  function ensurePlayerAutoReplyHook() {
    if (sayHooked || typeof window.say !== 'function') return;
    sayHooked = true;
    const origSay = window.say;
    window.say = function (ped, text, dur) {
      origSay(ped, text, dur);
      try {
        const G = window.__G;
        if (!G || !G.PLAYER || !ped || ped === G.PLAYER || ped.isPlayer || !text) return;
        const P = G.PLAYER;
        const inMission = !!(G.OBJ && G.OBJ.cur);
        const inTaxiOrRide = !!(P.vehicle && P.vehicle.driver && P.vehicle.driver !== P);
        if (!inMission && !inTaxiOrRide) return;
        const nearPlayer = Math.hypot((ped.x || 0) - P.x, (ped.y || 0) - P.y) < 160 || inTaxiOrRide;
        if (!nearPlayer || Date.now() - lastAutoReply < 5500) return;
        lastAutoReply = Date.now();
        const missionTitle = (G.OBJ && G.OBJ.cur && G.OBJ.cur.title) ? G.OBJ.cur.title : '';
        const low = String(text).toLowerCase();
        setTimeout(() => {
          if (!P || P.state === 'dead') return;
          if (inTaxiOrRide) {
            fetch('/api/npc-chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                npcName: localStorage.getItem('fch_mp_name') || 'Passenger',
                role: 'civ',
                personality: 'focused street hustler riding in a taxi/kombi',
                playerText: `Driver said: "${text}". Reply naturally as the passenger wanting to get to your destination (${missionTitle || 'across town'}). Keep it to 1 short sentence.`,
                history: []
              })
            }).then(r => r.json()).then(d => {
              const rep = (d && d.text) ? d.text.slice(0, 90) : (/where|going|drop|fare/.test(low) ? 'Just drop me right up ahead, boss.' : 'Yeah, keep driving, we are almost there.');
              origSay(P, rep, 3.2);
            }).catch(() => {
              origSay(P, /where|going|drop|fare/.test(low) ? 'Just drop me up ahead, boss.' : 'Yeah, keep moving, I got business to handle.', 3.2);
            });
          } else {
            const quick = /\?/.test(text)
              ? (/ready|come|go|wait/.test(low) ? "I'm ready, let's get this done." : "Yeah, I hear you — I'm on it.")
              : (/careful|watch|cops|police/.test(low) ? "Got it, I'll stay sharp." : "Alright, say less. Let's move.");
            origSay(P, quick, 3.0);
          }
        }, 1350);
      } catch {}
    };
  }

  const recentIncidents = [];
  window.__fchRecordIncident = function (text, x, y) {
    if (!text) return;
    recentIncidents.push({ text: String(text), x: x || 0, y: y || 0, t: Date.now() });
    if (recentIncidents.length > 18) recentIncidents.shift();
  };

  function classifyZone(x, y, place) {
    const p = String(place || '').toLowerCase();
    if (/forest|woods|bush|countryside|outskirts|hills|farm/.test(p)) return 'forest';
    if (/lake|river|dam|water|port|beach/.test(p)) return 'water';
    if (/barracks|garrison|air base|military|kgvi|manyame|inkomo|prison/.test(p)) return 'military';
    if (/borrowdale|avondale|mount pleasant|highfield|kuwadzana|suburb/.test(p)) return 'suburb';
    if (/mbare|market|yard/.test(p)) return 'market';
    return 'cbd';
  }

  let streetSpawned = false;
  let activeJob = null;
  let trunkItems = [];

  const streetPool = [];
  const ROLE_SPECS = [
    { role: 'sexworker', target: 4, shirt: '#ec4899', hat: null, dress: true, weapon: null },
    { role: 'thug', target: 4, shirt: '#7f1d1d', hat: '#dc2626', dress: false, weapon: 'pistol' },
    { role: 'dealer', target: 3, shirt: '#1f2937', hat: '#111827', dress: false, weapon: 'pistol' },
    { role: 'homeless', target: 3, shirt: '#57534e', hat: null, dress: false, weapon: null },
    { role: 'drunk', target: 2, shirt: '#854d0e', hat: null, dress: false, weapon: null },
    { role: 'medic', target: 2, shirt: '#f8fafc', hat: '#38bdf8', dress: true, weapon: null }
  ];

  function spawnStreetArchetypes() {
    if (!window.__G || !__G.GAME || !__G.GAME.ready || typeof spawnPed !== 'function') return;
    const P = __G.PLAYER;
    if (!P) return;

    // Recycle distant or dead street NPCs so the player always sees lively streets
    for (let i = streetPool.length - 1; i >= 0; i--) {
      const n = streetPool[i];
      if (!n || n.dead || n.state === 'dead' || Math.hypot(n.x - P.x, n.y - P.y) > 760) {
        if (n) n.keep = false;
        streetPool.splice(i, 1);
      }
    }

    for (const cfg of ROLE_SPECS) {
      const cur = streetPool.filter(n => n._streetRole === cfg.role && !n.dead).length;
      for (let i = cur; i < cfg.target; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 540 + Math.random() * 220;
        const npc = spawnPed(P.x + Math.cos(ang) * dist, P.y + Math.sin(ang) * dist, 'civ');
        if (!npc) continue;
        npc._streetRole = cfg.role;
        npc.keep = true;
        npc.look = Object.assign(npc.look || {}, { shirt: cfg.shirt, hat: cfg.hat });
        if (cfg.dress) npc.dress = true;
        if (cfg.weapon) { npc.weapon = cfg.weapon; npc.ammo = 40; }
        if (window.__ensureNpcLife) window.__ensureNpcLife(npc);
        streetPool.push(npc);
      }
    }

    if (!streetSpawned) {
      streetSpawned = true;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const dist = 540 + Math.random() * 220;
        const cop = spawnPed(P.x + Math.cos(ang) * dist, P.y + Math.sin(ang) * dist, 'police');
        if (!cop) continue;
        cop.keep = true;
        cop.weapon = 'pistol'; cop.ammo = 60;
        if (window.__ensureNpcLife) window.__ensureNpcLife(cop);
      }
    }
  }

  // Witness Crime System (4s phone call before police get alerted)
  window.__reportWitnessCrime = function (witness, reason) {
    if (!witness || witness.dead || witness._callingCops) return;
    witness._callingCops = true;
    playPack('shouting', witness._life ? witness._life.gender : 'm');
    if (typeof notify === 'function') notify(`📞 ${witness._life ? witness._life.name : 'Someone'} is calling Mapurisa (${reason})!`, '#ff9f43', 3.5);
    setTimeout(() => {
      if (!witness.dead && witness.state !== 'dead') {
        if (typeof addHeat === 'function') addHeat(1.8, true);
        if (typeof notify === 'function') notify('🚓 Police alerted!', '#ff5a5a', 3.5);
      }
      witness._callingCops = false;
    }, 4000);
  };

  // Close-Range Grapple / Gunpoint Robbery ([G] within 44 units)
  let grappleState = null;
  window.__robNpcNonLethal = function (npc) {
    const G = window.__G;
    if (!G || !G.PLAYER || !npc || npc.dead || npc._robbed || npc.isRemotePlayer || grappleState) return;
    const P = G.PLAYER;
    safeBtn.style.display = (G.INT && G.INT.cur && G.INT.cur._myHome) ? 'block' : 'none';
    const dist = Math.hypot(npc.x - P.x, npc.y - P.y);
    if (dist > 44) {
      if (typeof notify === 'function') notify('Get closer (< 44m) to grab & rob!', '#ffc93c', 2.5);
      return;
    }

    // Police, SWAT & Army CANNOT be robbed — immediate resistance + automatic 2 Stars!
    if (npc.kind === 'police' || npc.kind === 'swat' || npc.kind === 'army' || npc.stateHouseGuard || npc.isPresident) {
      npc.target = P; npc.state = 'attack';
      if (typeof addHeat === 'function') addHeat(12, true);
      if (typeof notify === 'function') notify('🚨 Cannot rob Police/Army — They are fighting back!', '#ff3b5c', 4.5);
      return;
    }

    const ang = Math.atan2(npc.y - P.y, npc.x - P.x);
    P.a = ang;
    npc.moving = 0; npc.idleT = 5; npc.a = ang + Math.PI;
    npc._robbed = true;
    grappleState = { npc, t0: performance.now(), dur: 1500 };

    const life = npc._life;
    playPack('grunting', life ? life.gender : 'm');
    if (typeof notify === 'function') notify(`✊ Grabbing ${life ? life.name : 'target'}…`, '#ffc93c', 1.6);

    // Hold & grapple for 1.5s, then release with realistic fight / gun / scream-flee reaction
    const holdLoop = setInterval(() => {
      if (!grappleState || npc.dead || P.state === 'dead') { clearInterval(holdLoop); grappleState = null; return; }
      const a = Math.atan2(npc.y - P.y, npc.x - P.x);
      P.a = a; npc.a = a + Math.PI;
      npc.x = P.x + Math.cos(a) * 15;
      npc.y = P.y + Math.sin(a) * 15;
      npc.moving = 0;
    }, 30);

    setTimeout(() => {
      clearInterval(holdLoop);
      grappleState = null;
      if (npc.dead || P.state === 'dead') return;

      const cash = 25 + Math.floor(Math.random() * 65);
      if (G.PS) G.PS.money = (G.PS.money || 0) + cash;
      // Steal gun/ammo if robbing a cop (1 star) or soldier (2 stars)
      const isCop = npc.kind === 'police' || npc.kind === 'swat';
      const isSol = npc.kind === 'army' || npc.stateHouseGuard;
      if ((isCop || isSol) && G.PS && G.PS.weapons) {
        const wId = isSol ? 'rifle' : 'pistol';
        if (!G.PS.weapons[wId] || !G.PS.weapons[wId].have) G.PS.weapons[wId] = { have: true, ammo: 45, mag: 15, up: { dmg: 0, rate: 0, mag: 0, acc: 0 } };
        else G.PS.weapons[wId].ammo = (G.PS.weapons[wId].ammo || 0) + 30;
        if (typeof addHeat === 'function') addHeat(isSol ? 12 : 6, true);
        if (typeof notify === 'function') notify(`🔫 Stole ${wId.toUpperCase()} & $${cash}! (${isSol ? '2 Stars' : '1 Star'})`, '#ff9f43', 4);
      } else if (typeof notify === 'function') {
        notify(`💵 Robbed $${cash}! Let go of ${life ? life.name : 'victim'}.`, '#3ef0a8', 3.5);
      }
      if (life) {
        life.memory.affinity = Math.max(-100, (life.memory.affinity || 0) - 60);
        life.memory.rel = 'enemy';
        life.memory.notes.push('you grabbed and robbed them');
      }

      const brave = npc._streetRole === 'thug' || npc._streetRole === 'dealer' || npc.kind === 'wolves' || npc.kind === 'serpents' || npc.kind === 'ravens' || Math.random() < 0.35;
      if (brave) {
        if (!npc.weapon || npc.weapon === 'fists') { if (Math.random() < 0.45) { npc.weapon = 'pistol'; npc.ammo = 24; } }
        npc.target = P; npc.state = 'attack'; npc._fightingBack = true;
        speakBubble(npc, 'You picked the wrong one!', 3.0);
        window.__fchRecordIncident('Someone fought back against a mugger nearby', npc.x, npc.y);
        playPack('shouting', life ? life.gender : 'm');
        if (typeof notify === 'function') notify(`🤬 ${life ? life.name : 'They'} turned around to fight you!`, '#ff5a5a', 3);
      } else {
        npc.state = 'flee'; npc.moving = 1; npc.panic = 15; npc.fleeT = 15;
        speakBubble(npc, 'Help! Somebody robbed me!', 3.0);
        window.__fchRecordIncident('Someone got robbed in broad daylight nearby', npc.x, npc.y);
        playPack('shouting', life ? life.gender : 'm');
        if (Math.random() < 0.9) setTimeout(() => window.__reportWitnessCrime(npc, 'robbery victim'), 1800);
      }

      // Every nearby person (street OR inside nightclub/shop!) panics, fights back, or calls Mapurisa
      const allPeds = (G.PEDS || []).concat((G.INT && G.INT.cur && G.INT.cur.peds) || []);
      let reported = false;
      for (const other of allPeds) {
        if (!other || other === npc || other.isPlayer || other.dead) continue;
        if (Math.hypot(other.x - P.x, other.y - P.y) < 250) {
          if (other.kind === 'police' || other.kind === 'swat') {
            if (typeof addHeat === 'function') addHeat(4, true);
          } else if (other._streetRole === 'thug' || Math.random() < 0.22) {
            if (!other.weapon || other.weapon === 'fists') { if (Math.random() < 0.4) { other.weapon = 'pistol'; other.ammo = 16; } }
            other.target = P; other.state = 'attack'; other._fightingBack = true;
            speakBubble(other, 'Hey! Stop him!', 2.8);
          } else {
            other.state = 'flee'; other.moving = 1; other.panic = 14; other.fleeT = 14;
            speakBubble(other, 'Run! Robbery!', 2.6);
            if (!reported && Math.random() < 0.75) { reported = true; window.__reportWitnessCrime(other, 'witnessed robbery'); }
          }
        }
      }
    }, 1500);
  };

  // Draw visible loot drops (cash + weapons from killed NPCs) & grapple/door animations
  const lootDrops = [];
  let doorAnim = null;
  let lastVeh = null;
  let teslaSmash = 0;

  (function drawAnimationsLoop() {
    requestAnimationFrame(drawAnimationsLoop);
    const G = window.__G, hud = document.getElementById('hud');
    if (!hud || !G || !G.cam || !G.PLAYER) return;
    const ctx = hud.getContext('2d');
    if (!ctx) return;
    const S = G.cam.S || 1;
    const P = G.PLAYER;
    safeBtn.style.display = (G.INT && G.INT.cur && G.INT.cur._myHome) ? 'block' : 'none';

    // 0. Draw collectible ground loot bags (cash + weapons)
    for (let i = lootDrops.length - 1; i >= 0; i--) {
      const L = lootDrops[i];
      if (!P.vehicle && Math.hypot(L.x - P.x, L.y - P.y) < 28) {
        lootDrops.splice(i, 1);
        if (G.PS) {
          G.PS.money = (G.PS.money || 0) + L.cash;
          if (L.wep && G.PS.weapons) {
            const w = G.PS.weapons[L.wep];
            if (!w || !w.have) G.PS.weapons[L.wep] = { have: true, ammo: L.ammo, mag: 15, up: { dmg: 0, rate: 0, mag: 0, acc: 0 } };
            else w.ammo = (w.ammo || 0) + L.ammo;
          }
        }
        if (typeof notify === 'function') notify(`💰 Looted $${L.cash}${L.wep ? ` + ${L.wep.toUpperCase()} (${L.ammo} ammo)` : ''}!`, '#3ef0a8', 3.5);
        continue;
      }
      const lx = hud.width / 2 + (L.x - G.cam.x) * S;
      const ly = hud.height / 2 + (L.y - G.cam.y) * S;
      ctx.save();
      ctx.fillStyle = L.wep ? '#facc15' : '#3ef0a8';
      ctx.strokeStyle = '#090b12'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lx, ly, 6 * S, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 1. Two-arm grapple hold animation
    if (grappleState && !grappleState.npc.dead) {
      const pct = Math.min(1, (performance.now() - grappleState.t0) / grappleState.dur);
      const px = hud.width / 2 + (P.x - G.cam.x) * S;
      const py = hud.height / 2 + (P.y - G.cam.y) * S;
      const vx = hud.width / 2 + (grappleState.npc.x - G.cam.x) * S;
      const vy = hud.height / 2 + (grappleState.npc.y - G.cam.y) * S;
      const ang = Math.atan2(vy - py, vx - px);
      const nx = -Math.sin(ang) * 7 * S, ny = Math.cos(ang) * 7 * S;
      const jit = Math.sin(performance.now() * 0.04) * 2.5;

      ctx.save();
      // Left & right grabbing arms locking victim's shoulders
      ctx.strokeStyle = (P.look && P.look.shirt) || '#ff5e7e';
      ctx.lineWidth = Math.max(3, 4.5 * S);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px + nx, py + ny); ctx.lineTo(vx + nx * 0.8 + jit, vy + ny * 0.8);
      ctx.moveTo(px - nx, py - ny); ctx.lineTo(vx - nx * 0.8 - jit, vy - ny * 0.8);
      ctx.stroke();
      // Hands on shoulders
      ctx.fillStyle = (P.look && P.look.skin) || '#8d5524';
      ctx.beginPath();
      ctx.arc(vx + nx * 0.8 + jit, vy + ny * 0.8, 3.2 * S, 0, Math.PI * 2);
      ctx.arc(vx - nx * 0.8 - jit, vy - ny * 0.8, 3.2 * S, 0, Math.PI * 2);
      ctx.fill();
      // Progress ring
      ctx.strokeStyle = '#ff5e7e'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(vx, vy, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct); ctx.stroke();
      ctx.restore();
    }

    // 2. Tiny swinging car door animation when entering a parked car
    if (doorAnim) {
      const t = (performance.now() - doorAnim.t0) / 480;
      if (t >= 1) { doorAnim = null; }
      else {
        const v = doorAnim.veh;
        const sx = hud.width / 2 + (v.x - G.cam.x) * S;
        const sy = hud.height / 2 + (v.y - G.cam.y) * S;
        const openAng = Math.sin(t * Math.PI) * 1.05;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate((v.a || 0) - openAng);
        ctx.strokeStyle = v.col || '#e2e8f0';
        ctx.lineWidth = Math.max(2.5, 3.2 * S);
        ctx.beginPath();
        ctx.moveTo(4 * S, -10 * S);
        ctx.lineTo(-10 * S, -18 * S);
        ctx.stroke();
        ctx.restore();
      }
    }
  })();

  window.__startStreetJob = function (npc, type, pay) {
    const G = window.__G;
    if (!G || !G.PLAYER) return;
    const P = G.PLAYER;
    safeBtn.style.display = (G.INT && G.INT.cur && G.INT.cur._myHome) ? 'block' : 'none';
    const ang = Math.random() * Math.PI * 2;
    const dist = 650 + Math.random() * 750;
    const tx = P.x + Math.cos(ang) * dist, ty = P.y + Math.sin(ang) * dist;
    G.GAME.waypoint = [tx, ty];
    activeJob = { type, pay, tx, ty, title: type === 'ask_ride' ? 'Drop off passenger' : 'Deliver street package' };
    if (typeof notify === 'function') notify(`📍 ${activeJob.title} — Follow pink GPS marker for $${pay}!`, '#38e8ff', 5);
  };

  /* ── Venue Panels: Dealership, Realty, Career, Bar/Club, House Rooms & Trunk ─ */
  function openDealership() {
    const G = window.__G;
    const cars = [
      ['lambo', 'Lamborghini Aventador', 340000, '#ef4444', 'V12 Exotic Supercar'],
      ['rolls', 'Rolls-Royce Phantom', 280000, '#111827', 'Ultra-Luxury Executive Limo'],
      ['benz', 'Mercedes-Benz S-Class', 165000, '#cbd5e1', 'German Luxury Saloon'],
      ['tesla', 'Tesla Model S Plaid', 95000, '#e2e8f0', 'Electric Supercar (Owner Unlocked)'],
      ['heli', 'Civilian Helicopter', 26000, '#1d3c78', 'Fly anywhere across Zimbabwe'],
      ['armyheli', 'Military Attack Helicopter', 95000, '#4b5a3a', 'Armed Gunship Helicopter'],
      ['cruiser', 'Luxury Cabin Cruiser', 20000, '#f4f6f7', 'Lake Kariba & River Boat'],
      ['sports', 'Sports Coupe', 12000, '#38bdf8', 'Street Tuner'],
      ['suv', 'Armoured SUV', 5500, '#1f2937', 'Heavy 4x4']
    ];
    let insured = null;
    try { insured = JSON.parse(localStorage.getItem('fch_insured_veh_v1') || 'null'); } catch {}
    const cash = (G.PS && G.PS.money) || 0;
    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top"><div class="fch-g6-brand">🏎️ HARARE LUXURY & AIRCRAFT MOTORS</div><button class="btn small" data-a="close">✕</button></div>
      <div class="muted" style="margin-bottom:10px">Cash: <b style="color:#3ef0a8">$${cash.toLocaleString()}</b> — Cars, Helicopters & Insurance Recovery!</div>
      ${insured ? `<div class="row" style="border:1px solid #38e8ff;border-radius:8px;padding:8px;margin-bottom:8px"><div><b>🛡️ Insurance Recovery: ${G.VEH[insured.model]?.name || insured.model}</b><div class="muted" style="font-size:12px">Lost or blown up? Respawn your personal ride right outside!</div></div><button class="btn small good" data-a="recover">$150 Recover</button></div>` : ''}
      ${cars.map(([m, nm, pr, col, d]) => `<div class="row"><div><b>${nm}</b><div class="muted" style="font-size:12px">${d}</div></div><button class="btn small ${cash >= pr ? 'good' : 'dis'}" data-a="buycar" data-v="${m}:${pr}:${col}">$${pr.toLocaleString()}</button></div>`).join('')}
    `, {
      act(a, v) {
        if (a === 'close') { G.closePanel(); return; }
        if (a === 'recover' && insured) {
          if ((G.PS?.money || 0) < 150) return notify('Need $150 insurance fee!', '#ff5a5a', 2.5);
          G.PS.money -= 150;
          const P = G.PLAYER;
    safeBtn.style.display = (G.INT && G.INT.cur && G.INT.cur._myHome) ? 'block' : 'none';
          const rec = spawnVeh(insured.model, P.x + 65, P.y + 35, 0, insured.col);
          if (rec) rec._bought = true;
          G.closePanel();
          notify(`🛡️ Recovered your ${G.VEH[insured.model]?.name || insured.model}!`, '#3ef0a8', 4);
          return;
        }
        if (a === 'buycar') {
          const [m, prStr, col] = v.split(':');
          const pr = Number(prStr);
          if (G.PS && G.PS.money >= pr && typeof spawnVeh === 'function') {
            G.PS.money -= pr;
            const P = G.PLAYER;
    safeBtn.style.display = (G.INT && G.INT.cur && G.INT.cur._myHome) ? 'block' : 'none';
            // Find an open unblocked spot (never spawn on top of a building!)
            let sx = P.x + 65, sy = P.y + 35;
            if (typeof window.pointBlocked === 'function') {
              for (let rad = 55; rad <= 260; rad += 35) {
                let found = false;
                for (let k = 0; k < 12; k++) {
                  const a0 = (k / 12) * Math.PI * 2;
                  const tx = P.x + Math.cos(a0) * rad, ty = P.y + Math.sin(a0) * rad;
                  if (!window.pointBlocked(tx, ty)) { sx = tx; sy = ty; found = true; break; }
                }
                if (found) break;
              }
            }
            const bought = spawnVeh(m, sx, sy, 0, col);
            if (bought) bought._bought = true;
            try {
              localStorage.setItem('fch_insured_veh_v1', JSON.stringify({ model: m, col }));
              if (m === 'heli' || m === 'armyheli') {
                localStorage.setItem('fch_heli_v1', JSON.stringify({ model: m, col }));
              } else {
                const gar = JSON.parse(localStorage.getItem('fch_garage_v1') || '[]');
                gar.unshift({ model: m, col });
                localStorage.setItem('fch_garage_v1', JSON.stringify(gar.slice(0, 3)));
              }
            } catch {}
            G.closePanel();
            if (typeof notify === 'function') notify(`🏎️ Purchased ${G.VEH[m].name}! Saved to Borrowdale Garage/Helipad & parked in open space.`, '#3ef0a8', 4.5);
          }
        }
      }
    });
    const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
  }

  function openRealty() {
    const G = window.__G;
    const cash = (G.PS && G.PS.money) || 0;
    const owned = (G.PS && G.PS.ownedProps) || [];
    const props = [
      ['mbare_room', 'Mbare Hustler Flat', 2500, 'Basic Kitchen, Bed & Closet'],
      ['avondale_apt', 'Avondale Executive Apartment', 28000, 'Modern Lounge, TV, Kitchen & Garage'],
      ['borrowdale_villa', 'Borrowdale Mansion & Pool', 180000, 'Wealthy Status, Full Rooms, Helipad Access'],
      ['bulawayo_club', 'Bulawayo Nightclub (Income)', 65000, 'Pays $1,200 passive income every game day']
    ];
    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top"><div class="fch-g6-brand">🏘️ ZIMBABWE REALTY</div><button class="btn small" data-a="close">✕</button></div>
      <div class="muted" style="margin-bottom:10px">Cash: <b style="color:#3ef0a8">$${cash.toLocaleString()}</b> — Higher net worth unlocks wealthy status!</div>
      ${props.map(([id, nm, pr, d]) => {
        const has = owned.includes(id);
        return `<div class="row"><div><b>${nm}</b><div class="muted" style="font-size:12px">${d}</div></div><button class="btn small ${has ? 'good' : cash >= pr ? '' : 'dis'}" data-a="buyprop" data-v="${id}:${pr}">${has ? '✔ OWNED' : '$' + pr.toLocaleString()}</button></div>`;
      }).join('')}
    `, {
      act(a, v) {
        if (a === 'close') { G.closePanel(); return; }
        if (a === 'buyprop') {
          const [id, prStr] = v.split(':');
          const pr = Number(prStr);
          G.PS.ownedProps = G.PS.ownedProps || [];
          if (!G.PS.ownedProps.includes(id) && G.PS.money >= pr) {
            G.PS.money -= pr;
            G.PS.ownedProps.push(id);
            openRealty();
            if (typeof notify === 'function') notify('🏠 Property deed signed!', '#3ef0a8', 4);
          }
        }
      }
    });
    const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
  }

  const VAULT_KEY = 'fch_vault_v1';
  const V_SALT = 'ZIM_FCH_91_ANTIGRAVITY';
  function fnvHash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }
  function encVault(obj) {
    const raw = JSON.stringify(obj);
    let out = '';
    for (let i = 0; i < raw.length; i++) out += String.fromCharCode(raw.charCodeAt(i) ^ V_SALT.charCodeAt(i % V_SALT.length));
    return btoa(unescape(encodeURIComponent(out))) + '.' + fnvHash(raw + V_SALT);
  }
  function decVault() {
    try {
      const s = localStorage.getItem(VAULT_KEY);
      if (!s || !s.includes('.')) return null;
      const [b64, sig] = s.split('.');
      const x = decodeURIComponent(escape(atob(b64)));
      let raw = '';
      for (let i = 0; i < x.length; i++) raw += String.fromCharCode(x.charCodeAt(i) ^ V_SALT.charCodeAt(i % V_SALT.length));
      if (fnvHash(raw + V_SALT) !== sig) return null;
      return JSON.parse(raw);
    } catch { return null; }
  }
  function saveVault(v) { try { localStorage.setItem(VAULT_KEY, encVault(v)); } catch {} }

  function openCareer(kind) {
    const G = window.__G;
    const isMil = kind === 'military';
    const cur = G.PS && G.PS.career;
    if (isMil && cur === 'army') {
      G.openPanel(`
        <div class="fch-g6-palms"></div>
        <div class="fch-g6-top"><div class="fch-g6-brand">🎖️ ACTIVE DUTY SOLDIER</div><button class="btn small" data-a="close">✕</button></div>
        <div class="card" style="margin-bottom:12px;border-color:#3ef0a8">
          <div class="t"><span>Zimbabwe National Army — Active Duty</span><span class="pill g">SOLDIER MODE</span></div>
          <div class="d">Your civilian record is clean (0★). Complete soldier missions or resign here to return to civilian free-roam.</div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <button class="btn good" data-a="mil_msn">🎯 Start Soldier Mission (+$1,500)</button>
          <button class="btn" data-a="mil_quit" style="border-color:#ff5e7e;color:#ff9eb5">🚪 Quit Military (Return to Civilian)</button>
        </div>
      `, {
        act(a) {
          if (a === 'close') { G.closePanel(); return; }
          if (a === 'mil_msn') {
            G.closePanel();
            const P = G.PLAYER;
    safeBtn.style.display = (G.INT && G.INT.cur && G.INT.cur._myHome) ? 'block' : 'none';
            const ang = Math.random() * Math.PI * 2;
            const tx = P.x + Math.cos(ang) * 700, ty = P.y + Math.sin(ang) * 700;
            G.GAME.waypoint = [tx, ty];
            activeJob = { type: 'soldier_patrol', pay: 1500, tx, ty, title: 'Army Border Patrol & Sweep' };
            notify('🎖️ SOLDIER MISSION: Patrol the marked sector ($1,500)!', '#3ef0a8', 4.5);
          } else if (a === 'mil_quit') {
            G.PS.career = null;
            G.PLAYER.look = Object.assign(G.PLAYER.look || {}, { shirt: '#1f2937', hat: null });
            G.closePanel();
            notify('🚪 Discharged from Military — back to civilian free-roam.', '#ffc93c', 4);
          }
        }
      });
      const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
      return;
    }

    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top"><div class="fch-g6-brand">${isMil ? '🎖️ ZIMBABWE NATIONAL ARMY' : '🚓 ZRP POLICE ENLISTMENT'}</div><button class="btn small" data-a="close">✕</button></div>
      <div class="card" style="margin-bottom:12px">
        <div class="t"><span>${isMil ? 'Military Enlistment & Boot Camp Drill' : 'Police Force Application'}</span><span class="pill ${cur === (isMil ? 'army' : 'police') ? 'g' : 'y'}">${cur === (isMil ? 'army' : 'police') ? 'ACTIVE' : 'OPEN'}</span></div>
        <div class="d">${isMil ? 'Pass the Running & Target Shooting drill! Acceptance clears your Wanted Stars to 0, equips Camo Army uniform, and unlocks Soldier Missions.' : 'Pass the training drill to earn your uniform, rifle, armor, and official clearance!'}</div>
      </div>
      <button class="btn good" data-a="train">▶ Start Running & Shooting Drill</button>
    `, {
      act(a) {
        if (a === 'close') { G.closePanel(); return; }
        if (a === 'train') {
          if (isMil) {
            let hits = 0;
            const renderDrill = () => {
              G.openPanel(`
                <div class="fch-g6-palms"></div>
                <div class="fch-g6-top"><div class="fch-g6-brand">🎯 ARMY SHOOTING & SPRINT DRILL (${hits}/5)</div><button class="btn small" data-a="close">✕</button></div>
                <div class="muted" style="margin-bottom:10px">Hit all 5 targets to pass Military Selection!</div>
                <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;padding:20px 0">
                  <button class="btn good" data-a="hit_tgt" style="font-size:18px;padding:12px 22px">🎯 SHOOT TARGET #${hits + 1}</button>
                </div>
              `, {
                act(b) {
                  if (b === 'close') { G.closePanel(); return; }
                  if (b === 'hit_tgt') {
                    hits++;
                    if (hits >= 5) {
                      G.PS.career = 'army';
                      if (G.WANTED) { G.WANTED.level = 0; G.WANTED.heat = 0; }
                      G.PLAYER.hp = G.PLAYER.maxHp || 100; G.PLAYER.armor = 100;
                      if (G.PS.weapons) G.PS.weapons.rifle = { have: true, ammo: 240, mag: 30, up: { dmg: 0, rate: 0, mag: 0, acc: 0 } };
                      G.PS.cur = 'rifle'; G.PLAYER.weapon = 'rifle';
                      G.PLAYER.look = Object.assign(G.PLAYER.look || {}, { shirt: '#3f6212', pants: '#365314', hat: '#365314' });
                      G.closePanel();
                      notify('🎖️ PASSED! Wanted cleared to 0★, Camo Army Uniform equipped — Welcome Soldier!', '#3ef0a8', 5);
                    } else renderDrill();
                  }
                }
              });
              const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
            };
            renderDrill();
            return;
          }
          G.PS.career = 'police';
          if (G.WANTED) { G.WANTED.level = 0; G.WANTED.heat = 0; }
          G.PLAYER.hp = G.PLAYER.maxHp || 100; G.PLAYER.armor = 100;
          if (G.PS.weapons) G.PS.weapons.rifle = { have: true, ammo: 180, mag: 30, up: { dmg: 0, rate: 0, mag: 0, acc: 0 } };
          G.PS.cur = 'rifle'; G.PLAYER.weapon = 'rifle';
          G.PLAYER.look = Object.assign(G.PLAYER.look || {}, { shirt: '#1e3a8a', hat: '#172554' });
          G.closePanel();
          if (typeof notify === 'function') notify('🚓 Enlisted in ZRP Police! Clearance & Rifle granted.', '#3ef0a8', 5);
        }
      }
    });
    const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
  }

  const safeBtn = document.createElement('button');
  safeBtn.style.cssText = 'position:fixed;top:64px;right:18px;z-index:45;display:none;background:linear-gradient(135deg,#1e293b,#0f172a);border:1px solid #3ef0a8;color:#3ef0a8;border-radius:99px;padding:7px 14px;font-weight:800;font-size:12px;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,0.6);';
  safeBtn.textContent = '🔐 Open Home Safe & Stash';
  safeBtn.onclick = () => {
    const G = window.__G;
    if (!G || !G.PS) return;
    if (typeof window.stashMenu === 'function' && G.BASES && G.BASES[0]) { window.stashMenu(G.BASES[0]); return; }
    // Fallback interactive Home Safe panel
    const safeBal = Number(localStorage.getItem('fch_home_safe_v1') || 0);
    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top"><div class="fch-g6-brand">🔐 HOME SAFE & STASH</div><button class="btn small" data-a="close">✕</button></div>
      <div class="card" style="margin-bottom:12px"><div class="t"><span>Safe Balance</span><span class="pill g">$${safeBal.toLocaleString()}</span></div><div class="d">Cash inside your home safe is 100% protected if you get wasted or busted.</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn small good" data-a="dep500">Deposit $500</button>
        <button class="btn small good" data-a="dep5000">Deposit $5,000</button>
        <button class="btn small" data-a="with500">Withdraw $500</button>
        <button class="btn small" data-a="withall">Withdraw All</button>
      </div>
    `, {
      act(a) {
        if (a === 'close') { G.closePanel(); return; }
        let cur = Number(localStorage.getItem('fch_home_safe_v1') || 0);
        if (a === 'dep500' && G.PS.money >= 500) { G.PS.money -= 500; cur += 500; }
        else if (a === 'dep5000' && G.PS.money >= 5000) { G.PS.money -= 5000; cur += 5000; }
        else if (a === 'with500' && cur >= 500) { cur -= 500; G.PS.money += 500; }
        else if (a === 'withall' && cur > 0) { G.PS.money += cur; cur = 0; }
        localStorage.setItem('fch_home_safe_v1', String(cur));
        safeBtn.click();
      }
    });
    const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
  };
  document.body.appendChild(safeBtn);

  function openHouseRooms() {
    const G = window.__G;
    if (!G || !G.INT) return;
    if (typeof window.intDoors === 'function') window.intDoors();
    const doors = (G.INT && G.INT.doors) || [];
    const d = doors.find(q => !q.dead && (q.xk === 'flats' || q.xk === 'house')) || doors.find(q => !q.dead && q.kind === 'home');
    if (d && typeof window.intEnter === 'function') {
      window.intEnter(d);
      setTimeout(() => {
        if (G.INT && G.INT.cur) {
          G.INT.cur._myHome = true;
          // Unlock ALL rooms in your house (no knocking or lockpicking!)
          if (Array.isArray(G.INT.cur.flats)) {
            for (const f of G.INT.cur.flats) { f.open = true; f.locked = false; }
          }
          // Remove random roommates/strangers from your own home
          if (Array.isArray(G.INT.cur.peds)) G.INT.cur.peds.length = 0;
          // Spawn your loyal Pet Dog inside your house!
          if (typeof window.spawnAnimal === 'function' && G.PLAYER) {
            const dog = window.spawnAnimal('dog', G.PLAYER.x + 18, G.PLAYER.y + 18);
            if (dog) { dog.owner = G.PLAYER; dog.keep = true; }
          }
        }
      }, 60);
      if (typeof window.notify === 'function') notify('🏠 Welcome home! All rooms unlocked, Safe ready & your Dog is here!', '#3ef0a8', 4);
      return;
    }
    if (typeof window.notify === 'function') notify('🏠 Home safehouse saved & ready!', '#3ef0a8', 3);
  }

  function openBarLounge(pl) {
    const G = window.__G;
    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top"><div class="fch-g6-brand">${pl.icon} ${pl.name}</div><button class="btn small" data-a="close">✕</button></div>
      <div class="muted" style="margin-bottom:10px">Order drinks, chill with locals, or meet someone inside.</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn small good" data-a="drink">🍺 Buy Drink ($15)</button>
        <button class="btn small" data-a="vip">🍾 VIP Bottle ($100)</button>
      </div>
    `, {
      act(a) {
        if (a === 'close') { G.closePanel(); return; }
        if (a === 'drink' && G.PS && G.PS.money >= 15) { G.PS.money -= 15; G.PLAYER.hp = Math.min(G.PLAYER.maxHp || 100, G.PLAYER.hp + 25); if (typeof notify === 'function') notify('🍺 Cheers! +25 HP', '#3ef0a8', 3); }
        if (a === 'vip' && G.PS && G.PS.money >= 100) { G.PS.money -= 100; G.PLAYER.hp = G.PLAYER.maxHp || 100; if (typeof notify === 'function') notify('🍾 VIP treatment! Locals notice your status.', '#ff69b4', 4); }
      }
    });
    const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
  }

  // Venue prompt ([E]) & House ([H]) & Car Trunk ([K])
  const vPrompt = document.createElement('div');
  vPrompt.style.cssText = 'position:fixed;left:50%;bottom:182px;transform:translateX(-50%);background:rgba(10,13,22,0.92);color:#fff;border:1px solid #38e8ff;border-radius:99px;padding:6px 15px;font-size:12.5px;font-weight:700;z-index:42;display:none;cursor:pointer;';
  document.body.appendChild(vPrompt);
  let nearVenue = null;
  vPrompt.onclick = () => triggerVenue();

  function triggerVenue() {
    if (!nearVenue) return;
    if (nearVenue.kind === 'dealership') openDealership();
    else if (nearVenue.kind === 'realty') openRealty();
    else if (nearVenue.kind === 'military') openCareer('military');
    else if (nearVenue.kind === 'police') openCareer('police');
    else if (nearVenue.kind === 'bar' || nearVenue.kind === 'club') openBarLounge(nearVenue);
    else if (nearVenue.kind === 'base') openHouseRooms();
    else if (nearVenue.kind === 'house_sale') {
      const G = window.__G;
      const owned = (G.PS && G.PS.ownedProps) || [];
      if (owned.includes(nearVenue.id)) { openHouseRooms(); return; }
      const pr = nearVenue.price || 25000;
      G.openPanel(`
        <div class="fch-g6-palms"></div>
        <div class="fch-g6-top"><div class="fch-g6-brand">🏡 ${nearVenue.name}</div><button class="btn small" data-a="close">✕</button></div>
        <div class="card" style="margin-bottom:12px"><div class="t"><span>Buy Home & Safehouse</span><span class="pill g">$${pr.toLocaleString()}</span></div><div class="d">${nearVenue.desc}</div></div>
        <button class="btn good" data-a="buyh">🏠 Buy Property ($${pr.toLocaleString()})</button>
      `, {
        act(a) {
          if (a === 'close') { G.closePanel(); return; }
          if (a === 'buyh') {
            if ((G.PS?.money || 0) < pr) return notify(`Need $${pr.toLocaleString()}!`, '#ff5a5a', 3);
            G.PS.money -= pr;
            if (!G.PS.ownedProps) G.PS.ownedProps = [];
            G.PS.ownedProps.push(nearVenue.id);
            G.closePanel();
            notify(`🏡 Bought ${nearVenue.name}! Press [E] anytime to enter your safehouse.`, '#3ef0a8', 4.5);
          }
        }
      });
      const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
    }
  }

  addEventListener('keydown', e => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const P = G.PLAYER;
    safeBtn.style.display = (G.INT && G.INT.cur && G.INT.cur._myHome) ? 'block' : 'none';
    if ((e.key === 'e' || e.key === 'E') && P && P.vehicle && P.vehicle._teslaLocked) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (typeof notify === 'function') notify('🔒 Antitheft mode is installed Tesla doors are LOCKED! Mash [SPACE] to smash the window!', '#ff5a5a', 2.5);
      return;
    }
    if ((e.key === ' ' || e.key === 'f' || e.key === 'F') && P && P.vehicle && P.vehicle._teslaLocked) {
      e.preventDefault();
      teslaSmash++;
      if (typeof spawnParticle === 'function') {
        for (let i = 0; i < 6; i++) spawnParticle('debris', P.vehicle.x, P.vehicle.y, (Math.random() - 0.5) * 90, (Math.random() - 0.5) * 90, 1.2);
      }
      if (teslaSmash >= 4) {
        P.vehicle._teslaLocked = false;
        P.vehicle._windowSmashed = true;
        teslaSmash = 0;
        if (typeof notify === 'function') notify('💥 Window smashed! — press [E] to jump out!', '#3ef0a8', 4);
      } else {
        if (typeof notify === 'function') notify(`💥 Cracking window (${teslaSmash}/4)…`, '#ffc93c', 1.2);
      }
      return;
    }
    if ((e.key === 'e' || e.key === 'E') && nearVenue) { e.preventDefault(); triggerVenue(); }
    if (e.key === 'h' || e.key === 'H') { e.preventDefault(); openHouseRooms(); }
    if (e.key === 'k' || e.key === 'K') {
      if (P.vehicle) {
        if (typeof notify === 'function') notify(`🚗 Trunk: ${trunkItems.length} item(s) stored`, '#38e8ff', 3);
      } else {
        trunkItems.push({ item: 'Cash Stash / Package', t: Date.now() });
        if (typeof notify === 'function') notify(`📦 Stored item in trunk (${trunkItems.length} total)`, '#3ef0a8', 3);
      }
    }
  });

  setInterval(() => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    spawnStreetArchetypes();

    const P = G.PLAYER;
    safeBtn.style.display = (G.INT && G.INT.cur && G.INT.cur._myHome) ? 'block' : 'none';
    const px = P.vehicle ? P.vehicle.x : P.x, py = P.vehicle ? P.vehicle.y : P.y;
    const hr = G.ENV ? G.ENV.time : 12;

    // Detect entering a parked/NPC car -> window smash shards + door opening animation + Tesla anti-theft lock
    if (P.vehicle && P.vehicle !== lastVeh) {
      const v = P.vehicle;
      if (!v._bought) {
        doorAnim = { veh: v, t0: performance.now() };
        if (Math.hypot(v.vx || 0, v.vy || 0) < 25 && typeof spawnParticle === 'function') {
          for (let i = 0; i < 7; i++) spawnParticle('debris', v.x, v.y, (Math.random() - 0.5) * 80, (Math.random() - 0.5) * 80, 1);
          if (typeof notify === 'function' && v.model !== 'tesla') notify('💥 Smashed window & hotwired car!', '#ffc93c', 2.2);
        }
        if (v.model === 'tesla' && !v._windowSmashed && !v.owned && !v._bought) {
          v._teslaLocked = true;
          teslaSmash = 0;
          if (typeof notify === 'function') notify('🔒 Antitheft mode is installed! Tesla doors LOCKED — autopilot taking you to Police! Mash [SPACE] to smash window!', '#ff5a5a', 6);
        }
        // Collect armor, guns & ammo from Police / SWAT / Military cars scaled by tier & wanted level!
        if (!v._gunLooted && v.sp && (v.sp.police || v.sp.swat || v.sp.army || v.sp.apc)) {
          v._gunLooted = true;
          const stars = (G.WANTED && G.WANTED.level) || 0;
          const isArmy = !!(v.sp.army || v.sp.apc);
          const isSwat = !!v.sp.swat;
          const armorAdd = isArmy ? 100 : isSwat ? 60 : (stars >= 3 ? 40 : 25);
          const wId = isArmy ? 'rifle' : isSwat ? 'smg' : (stars >= 2 ? 'shotgun' : 'pistol');
          const ammoAdd = isArmy ? 90 : isSwat ? 45 : 24;
          P.armor = Math.min(100, (P.armor || 0) + armorAdd);
          if (G.PS && G.PS.weapons) {
            if (!G.PS.weapons[wId] || !G.PS.weapons[wId].have) G.PS.weapons[wId] = { have: true, ammo: ammoAdd, mag: 12, up: { dmg: 0, rate: 0, mag: 0, acc: 0 } };
            else G.PS.weapons[wId].ammo = (G.PS.weapons[wId].ammo || 0) + ammoAdd;
            if (typeof notify === 'function') notify(`🛡️ +${armorAdd} Armor & 🔫 ${wId.toUpperCase()} (+${ammoAdd} ammo) from ${v.sp.name}!`, '#facc15', 4.5);
          }
        }
      }
    }
    lastVeh = P.vehicle || null;

    // Smooth 60ms Tesla Road-Following Autopilot is handled in its dedicated loop below

    nearVenue = null;
    for (const pl of (window.__FCH_PLACES || [])) {
      if (!['dealership', 'realty', 'military', 'police', 'bar', 'club', 'base', 'house_sale'].includes(pl.kind)) continue;
      if (Math.hypot(px - pl.x(), py - pl.y()) < 95) { nearVenue = pl; break; }
    }
    if (nearVenue) {
      const disp = typeof window.xPlaceDisplay === 'function' ? window.xPlaceDisplay(nearVenue) : nearVenue;
      vPrompt.innerHTML = `<b style="color:#38e8ff">[E]</b> ${disp.icon} ${disp.name}`;
      vPrompt.style.display = 'block';
    } else {
      vPrompt.style.display = 'none';
    }

    if (activeJob && Math.hypot(px - activeJob.tx, py - activeJob.ty) < 65) {
      if (G.PS) G.PS.money = (G.PS.money || 0) + activeJob.pay;
      if (typeof addXP === 'function') addXP(50, 'Street Hustle');
      if (typeof notify === 'function') notify(`✅ ${activeJob.title} complete! +$${activeJob.pay}`, '#3ef0a8', 4.5);
      G.GAME.waypoint = null; activeJob = null;
    }

    for (const c of G.PEDS) {
      if (!c || c.isPlayer) continue;
      // Bumping into or blocking an NPC can trigger a realistic fistfight
      if (!P.vehicle && !c.dead && c.state !== 'attack' && c.state !== 'flee' && !c.followPlayer && !c._bumpCD) {
        const dP = Math.hypot(c.x - P.x, c.y - P.y);
        if (dP < 16) {
          c._bumpT = (c._bumpT || 0) + 0.5;
          if (c._bumpT >= 1.5 && (c._streetRole === 'thug' || c._streetRole === 'drunk' || Math.random() < 0.35)) {
            c._bumpCD = 1; c.target = P; c.state = 'attack'; c._fightingBack = true;
            playPack('shouting', c._life ? c._life.gender : 'm');
            if (typeof notify === 'function') notify(`🤬 ${c._life ? c._life.name : 'Local'}: "Watch where the fuck you're walking!"`, '#ff9f43', 3);
          }
        } else { c._bumpT = 0; }
      }
      // If a fighter is losing badly OR player pulls a gun on them, they may panic & run screaming
      if (c._fightingBack && !c.dead && c.state === 'attack') {
        const playerHasGun = !!(G.PS && G.PS.cur && G.PS.cur !== 'fists' && (!c.weapon || c.weapon === 'fists'));
        const lowHp = c.hp < (c.maxHp || 100) * 0.42;
        if ((lowHp || playerHasGun) && Math.random() < 0.35) {
          c._fightingBack = false; c.state = 'flee'; c.target = null; c.panic = 14; c.fleeT = 14;
          playPack('shouting', c._life ? c._life.gender : 'm');
        }
      }
      if (c._life) {
        if (hr >= 6 && hr < 10) c._life.routine = 'commuting to work';
        else if (hr >= 12 && hr < 14) c._life.routine = 'on lunch break, calling a friend';
        else if (hr >= 17 && hr < 21) c._life.routine = 'heading home to family';
        else if (hr >= 22 || hr < 5.5) {
          c._life.routine = c._streetRole === 'sexworker' || c._streetRole === 'dealer' ? 'working the late night block' : 'tucked at home sleeping';
          // Most ordinary citizens go home to sleep at night (except nightlife, thugs, cops)
          if (c._streetRole === 'civ' && !c.keep && Math.random() < 0.08) c.remove = true;
        }
        else c._life.routine = 'handling daily business';
      }
      if ((c.dead || c.state === 'dead') && !c._funeralDone) {
        c._funeralDone = true;
        if (Math.hypot(c.x - P.x, c.y - P.y) < 650) {
          const wep = c.weapon && c.weapon !== 'fists' ? c.weapon : (c.kind === 'police' ? 'pistol' : c.kind === 'army' || c.stateHouseGuard ? 'rifle' : null);
          lootDrops.push({ x: c.x, y: c.y, cash: 25 + Math.floor(Math.random() * 75), wep, ammo: wep ? 35 : 0 });
        }
        if (Math.hypot(c.x - P.x, c.y - P.y) < 380) {
          playPack('death', c._life ? c._life.gender : 'm');
          for (const m of G.PEDS) {
            if (m && m !== c && !m.isPlayer && !m.dead && Math.hypot(m.x - c.x, m.y - c.y) < 160) {
              m.moving = 0; m.idleT = 6; m.a = Math.atan2(c.y - m.y, c.x - m.x);
            }
          }
        }
      }
      // Prevent NPCs from standing frozen in the middle of the road!
      if (!c.isRemotePlayer && !c._isHwindi && !c._inConvo && !c.dead && c.state !== 'attack' && c.state !== 'swim') {
        const onRd = typeof window.onRoadSurface === 'function' && window.onRoadSurface(c.x, c.y, -2);
        if (onRd && (c.moving < 0.1 || c.state === 'idle' || c.state === 'stand')) {
          c.state = 'walk'; c.moving = 1; c.idleT = 0;
          c.x += Math.cos(c.a) * 6; c.y += Math.sin(c.a) * 6;
        }
        if (P.vehicle && onRd && Math.hypot(c.x - P.vehicle.x, c.y - P.vehicle.y) < 70 && Math.hypot(P.vehicle.vx || 0, P.vehicle.vy || 0) > 25) {
          c.state = 'flee'; c.fleeT = 2.2; c.moving = 1;
          if (Math.random() < 0.22) speakBubble(c, 'Whoa, watch where you are driving!', 2.2);
        }
      }
      if (!c.dead && c._streetRole !== 'medic' && !c._sick && Math.random() < 0.00025) {
        c._sick = true; c.moving = 0; c.idleT = 10;
        const medic = G.PEDS.find(m => m && m._streetRole === 'medic' && !m.dead);
        if (medic) medic._patient = c;
      }
      const distToPlayer = Math.hypot(c.x - P.x, c.y - P.y);
      if (!c._filmed && !c.dead && c._life && distToPlayer < 120 && (!c._recogCd || Date.now() > c._recogCd)) {
        c._recogCd = Date.now() + 20000;
        const pName = localStorage.getItem('fch_mp_name') || 'Hustler';
        if (P._escapedOrange) {
          if (Math.random() < 0.55) {
            speakBubble(c, `Escaped prisoner in orange! I'm calling Mapurisa!`, 3.6);
            if (typeof addHeat === 'function' && G.WANTED && G.WANTED.level < 3) addHeat(18, true);
            c.state = 'flee'; c.panic = 12;
          } else {
            speakBubble(c, `Hey, you're in prison clothes — go change fast before they see you!`, 3.6);
          }
        } else if (c._life.memory.affinity <= -35) {
          if (c.weapon && c.weapon !== 'fists') {
            speakBubble(c, `You again?!`, 3.2);
            c.target = P; c.state = 'attack';
          } else {
            speakBubble(c, `OMG it's ${pName}! Run!!`, 3.2);
            c.state = 'flee'; c.panic = 14;
          }
        } else if (c._life.memory.affinity >= 35) {
          speakBubble(c, `Good to see you, ${pName}!`, 3.2);
        }
      }
      if (c._streetRole === 'medic' && c._patient) {
        const pt = c._patient;
        if (pt.dead) c._patient = null;
        else {
          const d = Math.hypot(pt.x - c.x, pt.y - c.y);
          if (d > 30) { c.a = Math.atan2(pt.y - c.y, pt.x - c.x); c.x += Math.cos(c.a) * 16; c.y += Math.sin(c.a) * 16; }
          else { pt._sick = false; pt.hp = pt.maxHp || 100; c._patient = null; }
        }
      }
    }

    ensurePlayerAutoReplyHook();
    // Borrowdale Mansion Clearing (remove trees), Boat behind it, H-Helipad & 3-Car Garage (fair for all players — must be earned/bought!)
    if (!window.__fchGarageSpawned && typeof spawnVeh === 'function' && typeof LX === 'function') {
      window.__fchGarageSpawned = true;
      const bx = LX(8920), by = LY(2280);
      // Clear any trees blocking Borrowdale Mansion, H-Helipad & 3-Car Garage
      if (G.WORLD && Array.isArray(G.WORLD.trees)) {
        G.WORLD.trees = G.WORLD.trees.filter(t => Math.hypot((t.x || 0) - bx, (t.y || 0) - by) > 210);
      }
      // Spawn boat behind Borrowdale Mansion
      spawnVeh('boat', bx, by - 135, 0, '#f8fafc');

      // Encrypted vault — only spawns vehicles the player actually bought and stored
      const vault = decVault() || { garage: [], heli: null };
      if (Array.isArray(vault.garage)) {
        vault.garage.slice(0, 3).forEach((item, idx) => {
          const cv = spawnVeh(item.model, bx - 52 + idx * 52, by + 68, 0, item.col);
          if (cv) cv._bought = true;
        });
      }
      if (vault.heli && vault.heli.model) {
        const hv = spawnVeh(vault.heli.model, bx + 65, by - 45, 0, vault.heli.col);
        if (hv) hv._bought = true;
      }
    }

    // Fire Truck Dispatch for burning vehicles (spawns offscreen and drives in to extinguish!)
    for (const bv of (G.VEHICLES || [])) {
      if (!bv || bv.remove || bv._fireDispatched || !(bv.fire > 0 || bv.burn > 0)) continue;
      bv._fireDispatched = true;
      window.__fchRecordIncident('A vehicle caught fire in the street nearby', bv.x, bv.y);
      if (typeof spawnVeh === 'function') {
        const ang = Math.random() * Math.PI * 2;
        const fx = bv.x + Math.cos(ang) * 680, fy = bv.y + Math.sin(ang) * 680;
        const ft = spawnVeh('truck', fx, fy, ang + Math.PI, '#dc2626');
        if (ft) {
          ft.siren = true; ft.keep = true; ft._isFireTruck = true;
          const r = typeof window.findRejoin === 'function' ? window.findRejoin(ft) : null;
          if (r) ft.ai = { mode: 'rejoin', rl: r.lane, rs: r.s, wait: 0, panic: false };
          if (typeof notify === 'function' && Math.hypot(bv.x - P.x, bv.y - P.y) < 550) {
            notify('🚒 Fire Brigade dispatched to put out a burning vehicle!', '#ff9f43', 3.5);
          }
          const ftLoop = setInterval(() => {
            if (!ft || ft.wreck || ft.remove || !bv || bv.remove) { clearInterval(ftLoop); return; }
            const d = Math.hypot(bv.x - ft.x, bv.y - ft.y);
            if (d < 95) {
              bv.fire = 0; bv.burn = 0; ft.siren = false;
              if (typeof spawnPed === 'function') {
                const ff = spawnPed(ft.x + 18, ft.y + 18, 'civ');
                if (ff) { ff.look = Object.assign(ff.look || {}, { shirt: '#dc2626', hat: '#facc15' }); speakBubble(ff, 'Fire is out! Area clear.', 2.8); }
              }
              clearInterval(ftLoop);
            }
          }, 800);
        }
      }
    }

    // Situation-coherent panic speech: fleeing NPCs react to the actual chaos around them
    for (const c of (G.PEDS || [])) {
      if (!c || c.dead || c.isPlayer || c.isRemotePlayer || c._inConvo) continue;
      if ((c.state === 'flee' || c.panic > 0) && (!c._panicSayCd || Date.now() > c._panicSayCd)) {
        c._panicSayCd = Date.now() + 5500;
        const nearFire = (G.VEHICLES || []).some(v => v && (v.fire > 0 || v.burn > 0) && Math.hypot(v.x - c.x, v.y - c.y) < 220);
        const copsActive = G.WANTED && G.WANTED.level >= 1;
        const panicLine = nearFire
          ? 'Get back, that car is burning!'
          : copsActive
          ? 'Gunfire and cops everywhere — run!'
          : 'Watch out! Get off the street!';
        speakBubble(c, panicLine, 2.6);
      }
    }

    // Autonomous AI Civilization Conversations (unscripted, zone-aware, multi-turn with natural endings)
    if (!window.__fchNpcConvoT || Date.now() > window.__fchNpcConvoT) {
      window.__fchNpcConvoT = Date.now() + 4500;
      const nowMs = Date.now();
      const nearby = (G.PEDS || []).filter(c => c && !c.dead && !c.isPlayer && !c.isRemotePlayer && !c.vehicle && !c._inConvo && c.state !== 'flee' && c.state !== 'attack' && !(c.panic > 0) && (!c._bubbleUntil || c._bubbleUntil < nowMs) && Math.hypot(c.x - P.x, c.y - P.y) < 420);
      const DREAMS = ['pay off my rent', 'save for my kids school', 'get a quiet farm plot', 'fix my old car', 'just enjoy life', 'learn a new trade', 'travel outside the city', 'stay out of trouble'];
      const PERS = ['warm and curious', 'ambitious and restless', 'blunt and practical', 'funny and laid-back', 'cautious and observant', 'philosophical', 'protective and loyal'];
      const INTELLECTS = ['sharp analytical thinker', 'everyday practical thinker', 'simple blunt thinker', 'streetwise observer', 'deep philosophical thinker'];
      const enrichLife = ped => {
        if (window.__ensureNpcLife) window.__ensureNpcLife(ped);
        ped._life = ped._life || { name: 'Citizen', gender: ped.dress ? 'f' : 'm', job: 'Local worker', mood: 'chill', memory: { affinity: 0, rel: 'stranger', notes: [] } };
        if (ped._life.hunger === undefined) ped._life.hunger = Math.floor(Math.random() * 55);
        if (ped._life.cash === undefined) ped._life.cash = Math.floor(8 + Math.random() * 90);
        if (!ped._life.dream) ped._life.dream = DREAMS[Math.floor(Math.random() * DREAMS.length)];
        if (!ped._life.personality) ped._life.personality = PERS[Math.floor(Math.random() * PERS.length)];
        if (!ped._life.intellect) ped._life.intellect = INTELLECTS[Math.floor(Math.random() * INTELLECTS.length)];
        if (!ped._life.age) ped._life.age = 20 + Math.floor(Math.random() * 34);
        ped._life.skillXp = (ped._life.skillXp || 0) + 1;
        return ped._life;
      };

      const a = nearby[Math.floor(Math.random() * nearby.length)];
      const b = a && nearby.find(o => o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 130);
      if (a && b) {
        const lA = enrichLife(a), lB = enrichLife(b);
        lA.hunger = Math.min(100, lA.hunger + 3);
        lB.hunger = Math.min(100, lB.hunger + 3);
        a._inConvo = true; b._inConvo = true;
        a.moving = 0; b.moving = 0; a.idleT = 14; b.idleT = 14;
        a.a = Math.atan2(b.y - a.y, b.x - a.x); b.a = Math.atan2(a.y - b.y, a.x - b.x);

        const place = typeof window.placeName === 'function' ? window.placeName(a.x, a.y) : 'Harare';
        const zoneType = classifyZone(a.x, a.y, place);
        const hr = G.GAME && G.GAME.time ? Math.floor((G.GAME.time % 1440) / 60) : 14;
        const timeOfDay = hr < 6 ? 'late night' : hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : hr < 21 ? 'evening' : 'night';
        const weather = (G.GAME && G.GAME.rain > 0.2) ? 'raining' : 'clear';
        const localIncidents = recentIncidents.filter(inc => nowMs - inc.t < 90000 && Math.hypot(inc.x - a.x, inc.y - a.y) < 700).map(inc => inc.text);
        const crimeWave = (G.WANTED && G.WANTED.level >= 2) || localIncidents.length > 0;

        fetch('/api/npc-converse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            a: { name: lA.name, age: lA.age, gender: lA.gender, job: lA.job, personality: lA.personality, intellect: lA.intellect, mood: lA.mood, cash: lA.cash, hunger: lA.hunger, dream: lA.dream, rel: lA.rel || 'acquaintance', affinity: lA.affinity || 0 },
            b: { name: lB.name, age: lB.age, gender: lB.gender, job: lB.job, personality: lB.personality, intellect: lB.intellect, mood: lB.mood, cash: lB.cash, hunger: lB.hunger, dream: lB.dream },
            world: { place, zoneType, weather, timeOfDay, recentIncidents: localIncidents, crimeWave },
            room: localStorage.getItem('fch_mp_room') || 'harare'
          })
        }).then(r => r.json()).then(res => {
          const turns = Array.isArray(res.turns) && res.turns.length ? res.turns : [{ who: 'a', text: 'Stay safe out here.' }, { who: 'b', text: 'You too, catch you later.' }];
          let delay = 0;
          turns.forEach((turn, idx) => {
            const speaker = turn.who === 'b' ? b : a;
            const listener = speaker === a ? b : a;
            const durSec = Math.max(2.6, Math.min(4.2, 1.8 + turn.text.length * 0.035));
            setTimeout(() => {
              if (!speaker.dead && !listener.dead) {
                speaker.a = Math.atan2(listener.y - speaker.y, listener.x - speaker.x);
                speakBubble(speaker, turn.text, durSec);
              }
            }, delay);
            delay += Math.round(durSec * 780);
          });
          setTimeout(() => {
            a._inConvo = false; b._inConvo = false;
            if (!a.dead && !b.dead) {
              const out = res.outcome || 'part_ways';
              if (out === 'argue_fight') {
                a.target = b; a.state = 'attack';
                window.__fchRecordIncident(`Two locals got into a heated fight in ${place}`, a.x, a.y);
              } else {
                if (out === 'start_venture' || out === 'invent') {
                  lA.cash += 65; lB.cash += 65;
                }
                if (out === 'hang_out' || out === 'date' || out === 'become_friends') {
                  b.a = a.a;
                } else {
                  a.a = Math.random() * Math.PI * 2;
                  b.a = a.a + Math.PI * 0.85;
                }
                a.moving = 1; a.idleT = 0;
                b.moving = 1; b.idleT = 0;
              }
            }
          }, delay + 1400);
        }).catch(() => {
          a._inConvo = false; b._inConvo = false;
          if (!a.dead) { a.moving = 1; a.idleT = 0; }
          if (!b.dead) { b.moving = 1; b.idleT = 0; }
        });
      }
    }

    // Traffic Bump / Road Rage Reactions
    if (P.vehicle) {
      const pv = P.vehicle, pspd = Math.hypot(pv.vx || 0, pv.vy || 0);
      if (pspd > 25) {
        for (const ov of (G.VEHICLES || [])) {
          if (!ov || ov === pv || ov.remove || ov._rageCd > Date.now()) continue;
          if (Math.hypot(ov.x - pv.x, ov.y - pv.y) < 34) {
            ov._rageCd = Date.now() + 12000;
            const r = Math.random();
            if (r < 0.28) {
              notify('🤬 Driver yelled: "Watch where you\'re driving, idiot!" and sped off.', '#ffc93c', 3);
              window.__fchRecordIncident('A reckless driver nearly caused a crash nearby', ov.x, ov.y);
            } else if (r < 0.56) {
              const ang = Math.atan2(pv.y - ov.y, pv.x - ov.x);
              ov.vx = Math.cos(ang) * 240; ov.vy = Math.sin(ang) * 240;
              notify('💥 Road Rage! The other driver is ramming you back!', '#ff9f43', 3.5);
              window.__fchRecordIncident('Road rage collision happened on the street nearby', ov.x, ov.y);
            } else if (r < 0.82 && typeof spawnPed === 'function') {
              const drv = spawnPed(ov.x + 18, ov.y + 18, 'civ');
              if (drv) {
                drv.keep = true; drv.target = P; drv.state = 'attack';
                speakBubble(drv, 'Get out of the car right now!', 3.5);
                window.__fchRecordIncident('A furious driver hopped out to fight someone nearby', ov.x, ov.y);
                notify('🥊 Driver hopped out to fight you for bumping their car!', '#ff5e7e', 3.5);
              }
            }
          }
        }
      }
    }
  }, 500);

  // Smooth 16ms Tesla Road-Following Autopilot (overrides player steering so stolen Teslas drive straight to Police!)
  setInterval(() => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER || !G.PLAYER.vehicle || !G.PLAYER.vehicle._teslaLocked) return;
    const P = G.PLAYER, tv = P.vehicle;
    const pds = (G.WORLD && G.WORLD.shops || []).filter(s => s.type === 'police').map(s => ({ x: s.x, y: s.y }));
    const pdMain = (window.__FCH_PLACES || []).find(pl => pl.kind === 'police');
    if (pdMain) pds.push({ x: pdMain.x(), y: pdMain.y() });
    let bestPd = pds[0] || { x: typeof LX === 'function' ? LX(6390) : tv.x, y: typeof LY === 'function' ? LY(3450) : tv.y };
    let bestD = Infinity;
    for (const pd of pds) { const dd = Math.hypot(pd.x - tv.x, pd.y - tv.y); if (dd < bestD) { bestD = dd; bestPd = pd; } }

    let wpX = bestPd.x, wpY = bestPd.y;
    if (typeof window.fchRoadRoute === 'function') {
      const rt = window.fchRoadRoute(tv.x, tv.y, bestPd.x, bestPd.y);
      if (rt && rt.length > 1) {
        const nxt = rt.find(pt => Math.hypot(pt[0] - tv.x, pt[1] - tv.y) > 48) || rt[rt.length - 1];
        wpX = nxt[0]; wpY = nxt[1];
      }
    }
    let desired = Math.atan2(wpY - tv.y, wpX - tv.x);
    for (const ov of (G.VEHICLES || [])) {
      if (!ov || ov === tv || ov.remove) continue;
      const od = Math.hypot(ov.x - tv.x, ov.y - tv.y);
      if (od < 90) {
        const oa = Math.atan2(ov.y - tv.y, ov.x - tv.x);
        const diff = Math.atan2(Math.sin(oa - desired), Math.cos(oa - desired));
        if (Math.abs(diff) < 0.75) desired += diff > 0 ? -0.7 : 0.7;
      }
    }
    if (typeof window.pointBlocked === 'function' && window.pointBlocked(tv.x + Math.cos(desired) * 38, tv.y + Math.sin(desired) * 38)) {
      const altL = desired - 0.85, altR = desired + 0.85;
      desired = !window.pointBlocked(tv.x + Math.cos(altL) * 42, tv.y + Math.sin(altL) * 42) ? altL : altR;
    }
    const turn = Math.atan2(Math.sin(desired - tv.a), Math.cos(desired - tv.a));
    tv.a += Math.max(-0.08, Math.min(0.08, turn * 0.25));
    const spd = Math.abs(turn) > 0.65 ? 115 : 195;
    tv.vx = Math.cos(tv.a) * spd;
    tv.vy = Math.sin(tv.a) * spd;
    tv.inSteer = Math.max(-1, Math.min(1, turn * 2.2));
    tv.thr = 0.9; tv.brk = 0; tv.hb = 0;

    if (bestD < 160 && !tv._copsWaiting && typeof window.spawnPed === 'function') {
      tv._copsWaiting = true;
      for (let i = 0; i < 3; i++) {
        const c = window.spawnPed(bestPd.x + (i - 1) * 22, bestPd.y + 18, 'police');
        if (c) { c.keep = true; c.target = P; }
      }
    }
    if (bestD < 75) {
      tv._teslaLocked = false;
      tv.vx = 0; tv.vy = 0;
      if (typeof window.notify === 'function') window.notify('🚓 Tesla delivered you to Police! BUSTED — 4 minutes in Chikurubi!', '#ff3b5c', 5);
      if (typeof window.xJail === 'function') window.xJail(4, [bestPd.x, bestPd.y]);
    }
  }, 16);

  // Dedicated transparent overlay canvas for NPC speech bubbles & Borrowdale H-Helipad (never cleared by #hud!)
  const bubCv = document.createElement('canvas');
  bubCv.id = 'fch-bubbles-cv';
  bubCv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:27;';
  document.body.appendChild(bubCv);

  function drawBubbles() {
    requestAnimationFrame(drawBubbles);
    const G = window.__G;
    const dpr = window.devicePixelRatio || 1;
    const cw = Math.round(window.innerWidth * dpr), ch = Math.round(window.innerHeight * dpr);
    if (bubCv.width !== cw || bubCv.height !== ch) { bubCv.width = cw; bubCv.height = ch; }
    const ctx = bubCv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);
    if (!G || !G.GAME || !G.GAME.ready || !G.cam || typeof window.worldToScreen !== 'function') return;

    const now = Date.now();
    ctx.save(); ctx.scale(dpr, dpr);
    // Draw Borrowdale Mansion H-Helipad & 3-Car Garage bays on ground
    if (typeof window.LX === 'function') {
      const bx = window.LX(8920), by = window.LY(2280);
      const [hsx, hsy] = window.worldToScreen(bx + 65, by - 45);
      if (hsx > -100 && hsy > -100 && hsx < window.innerWidth + 100 && hsy < window.innerHeight + 100) {
        ctx.save();
        ctx.fillStyle = 'rgba(15,23,42,0.75)'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(hsx, hsy, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.font = '900 16px Arial'; ctx.fillStyle = '#facc15'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('H', hsx, hsy);
        for (let b = 0; b < 3; b++) {
          const [gsx, gsy] = window.worldToScreen(bx - 52 + b * 52, by + 68);
          ctx.fillStyle = 'rgba(15,23,42,0.65)'; ctx.strokeStyle = '#38e8ff'; ctx.lineWidth = 2;
          ctx.strokeRect(gsx - 16, gsy - 24, 32, 48);
          ctx.font = '800 9px Arial'; ctx.fillStyle = '#38e8ff';
          ctx.fillText(`BAY ${b + 1}`, gsx, gsy + 30);
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }
  requestAnimationFrame(drawBubbles);
})();
