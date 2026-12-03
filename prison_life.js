// Free City Hustler — Chikurubi Prison Sandbox:
// Gain Favors, Create & Lead Prison Gangs, Fight/Kill Rival Gangs, and Execute Escape Plans
(function () {
  const ST = {
    favor: 0,
    gangName: '',
    allies: [],
    rivals: [],
    plan: null, // { id, step, maxStep, label }
    contraband: 0
  };

  function inPrison() {
    return typeof XPR20 !== 'undefined' && !!XPR20.on;
  }

  // Floating Prison Ops pill when inside Chikurubi Prison
  const btn = document.createElement('button');
  btn.id = 'fch-prison-btn';
  btn.style.cssText = 'position:fixed;top:68px;left:50%;transform:translateX(-50%);z-index:48;display:none;background:linear-gradient(135deg,#2a1628,#141826);color:#ffd166;border:1px solid rgba(255,209,102,0.55);border-radius:999px;padding:7px 16px;font-weight:800;font-size:12px;letter-spacing:.6px;cursor:pointer;box-shadow:0 8px 28px rgba(0,0,0,0.65);';
  btn.innerHTML = '⛓️ PRISON OPS [O] · Favors · Gangs · Escape';
  document.body.appendChild(btn);

  function spawnPrisonUnit(kind, name, col, hostile) {
    const J = XPR20.on;
    if (!J || typeof xPrPed !== 'function') return null;
    const S = XPR20.site;
    const base = (S && S.pts && S.pts.court) ? [S.cx || J.peds[0]?.x || PLAYER.x, S.cy || J.peds[0]?.y || PLAYER.y] : [PLAYER.x, PLAYER.y];
    const q = xPrPed(J, [PLAYER.x + (Math.random() - 0.5) * 90, PLAYER.y + (Math.random() - 0.5) * 90], { shirt: '#e67e22', pants: '#c05621', band: col }, Math.random() * 5);
    if (!q) return null;
    q.hp = q.maxHp = 110;
    q.weapon = Math.random() < 0.5 ? 'knife' : 'fists';
    q.prisonRole = kind;
    q._prisonName = name;
    if (hostile) {
      q.state = 'attack';
      q.target = PLAYER;
      q.kind = 'wolves';
    } else {
      q.kind = 'guard';
      q.keep = true;
    }
    return q;
  }

  function openPrisonOps() {
    const G = window.__G;
    if (!G || !inPrison()) return;
    const planHTML = ST.plan
      ? `<div class="card" style="border-color:#3ef0a8;margin-bottom:10px">
           <div class="t"><span>🗺️ Active Plan: ${ST.plan.label}</span><span class="pill g">Step ${ST.plan.step}/${ST.plan.maxStep}</span></div>
           <div class="d">${ST.plan.desc}</div>
           <button class="btn small good" data-a="step_plan" style="margin-top:8px">▶ Execute Next Step</button>
         </div>`
      : '';
    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top"><div class="fch-g6-brand">⛓️ CHIKURUBI PRISON SANDBOX</div><button class="btn small" data-a="close">✕ Close</button></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;font-size:12px">
        <span class="pill y">⭐ Favors: ${ST.favor}/100</span>
        <span class="pill">🚬 Contraband: ${ST.contraband}</span>
        <span class="pill p">🏴 Gang: ${ST.gangName || 'None'} (${ST.allies.filter(a => a && !a.dead).length} homies)</span>
      </div>
      ${planHTML}
      <div class="grid">
        <div class="card">
          <div class="t"><span>🤝 Gain Prison Favors</span><span class="pill y">+FAVOR</span></div>
          <div class="d">Run contraband from workshops or settle yard scores to earn respect & smokes.</div>
          <button class="btn small" data-a="do_favor" style="margin-top:8px">Run Yard Favor (+20 Favor)</button>
        </div>
        <div class="card">
          <div class="t"><span>🏴 Create / Grow Prison Gang</span><span class="pill p">CREW</span></div>
          <div class="d">${ST.gangName ? `Lead "${ST.gangName}" — recruit armed yard inmates to back you up.` : 'Start your own prison gang and recruit loyal inmates.'}</div>
          <button class="btn small" data-a="make_gang" style="margin-top:8px">${ST.gangName ? '+ Recruit Homie' : 'Create Prison Gang'}</button>
        </div>
        <div class="card">
          <div class="t"><span>🔪 Fight & Kill Rival Gang</span><span class="pill r">WAR</span></div>
          <div class="d">Challenge Block B Vipers in the yard! Kill rivals for shivs, cash & +30 Favor.</div>
          <button class="btn small" data-a="fight_rival" style="margin-top:8px;border-color:#ff5e7e;color:#ff9eb5">Start Rival Gang War</button>
        </div>
        <div class="card">
          <div class="t"><span>🕳️ Escape Plan A: Workshop Tunnel</span><span class="pill g">STEALTH</span></div>
          <div class="d">3-Step Plan: Grab tools -> Distract guards -> Cut south fence & break out!</div>
          <button class="btn small good" data-a="plan_tunnel" style="margin-top:8px">Start Tunnel Plan</button>
        </div>
        <div class="card">
          <div class="t"><span>💵 Escape Plan B: Bribe Gate Guard</span><span class="pill y">BRIBE</span></div>
          <div class="d">Pay $600 + 25 Favor to have a crooked guard unlock the main gate for you.</div>
          <button class="btn small" data-a="plan_bribe" style="margin-top:8px">Bribe Guard ($600)</button>
        </div>
        <div class="card">
          <div class="t"><span>🚚 Escape Plan C: Laundry Truck Riot</span><span class="pill r">FORCE</span></div>
          <div class="d">2-Step Plan: Need a Gang -> Riot in the yard -> Hijack gate getaway!</div>
          <button class="btn small" data-a="plan_riot" style="margin-top:8px">Start Riot Breakout</button>
        </div>
      </div>
    `, {
      act(a) {
        if (a === 'close') { G.closePanel(); return; }
        if (a === 'do_favor') {
          ST.favor = Math.min(100, ST.favor + 20);
          ST.contraband += 2;
          if (G.PS) G.PS.money = (G.PS.money || 0) + 45;
          if (typeof notify === 'function') notify('🤝 Favor completed! +20 Prison Favor, +2 Contraband, +$45', '#ffd166', 3.5);
          openPrisonOps();
        } else if (a === 'make_gang') {
          if (!ST.gangName) {
            const nm = prompt('Name your Prison Gang:', 'Chikurubi Kings');
            if (!nm || !nm.trim()) return;
            ST.gangName = nm.trim().slice(0, 24);
          }
          const homie = spawnPrisonUnit('ally', `${ST.gangName} Homie`, '#ff4fd8', false);
          if (homie) ST.allies.push(homie);
          if (typeof notify === 'function') notify(`🏴 ${ST.gangName}: New inmate recruited to fight beside you!`, '#ff69b4', 3.5);
          openPrisonOps();
        } else if (a === 'fight_rival') {
          for (let i = 0; i < 3; i++) {
            const r = spawnPrisonUnit('rival', 'Block B Viper', '#ef4444', true);
            if (r) ST.rivals.push(r);
          }
          for (const h of ST.allies) {
            if (h && !h.dead && ST.rivals[0]) { h.target = ST.rivals[0]; h.state = 'attack'; }
          }
          if (G.PS && G.PS.weapons && G.PS.weapons.knife) { G.PS.weapons.knife.have = true; G.PS.cur = 'knife'; }
          G.closePanel();
          if (typeof notify === 'function') notify('🔪 PRISON GANG WAR! Block B Vipers attacking — kill them to earn +30 Favor!', '#ff3b5c', 4.5);
        } else if (a === 'plan_tunnel') {
          ST.plan = { id: 'tunnel', step: 1, maxStep: 3, label: 'Workshop Fence Cut', desc: 'Step 1: Acquire Wirecutters from Workshop contraband.' };
          openPrisonOps();
        } else if (a === 'plan_bribe') {
          if (ST.favor < 25) { if (typeof notify === 'function') notify('Need at least 25 Prison Favor first!', '#ffb067', 3); return; }
          if ((G.PS?.money || 0) < 600) { if (typeof notify === 'function') notify('Need $600 cash for the guard!', '#ffb067', 3); return; }
          G.PS.money -= 600;
          G.closePanel();
          if (typeof xPrOut === 'function') xPrOut('escape');
        } else if (a === 'plan_riot') {
          if (!ST.gangName || ST.allies.filter(x => x && !x.dead).length < 1) {
            if (typeof notify === 'function') notify('Create a Prison Gang & recruit at least 1 homie first!', '#ffb067', 3.5);
            return;
          }
          ST.plan = { id: 'riot', step: 1, maxStep: 2, label: 'Laundry Truck Riot', desc: 'Step 1: Signal your gang to start a distraction in the yard.' };
          openPrisonOps();
        } else if (a === 'step_plan' && ST.plan) {
          if (ST.plan.id === 'tunnel') {
            if (ST.plan.step === 1) {
              ST.plan.step = 2;
              ST.plan.desc = 'Step 2: Slip past the guard tower (requires 20+ Favor or 1 Contraband).';
              if (typeof notify === 'function') notify('🔧 Acquired Workshop Wirecutters!', '#3ef0a8', 3);
              openPrisonOps();
            } else if (ST.plan.step === 2) {
              if (ST.favor < 20 && ST.contraband < 1) {
                if (typeof notify === 'function') notify('Need 20 Favor or 1 Contraband to distract guards!', '#ffb067', 3);
                return;
              }
              ST.plan.step = 3;
              ST.plan.desc = 'Step 3: Cut the south fence & sprint to the getaway car!';
              openPrisonOps();
            } else {
              ST.plan = null;
              G.closePanel();
              if (typeof xPrOut === 'function') xPrOut('escape');
            }
          } else if (ST.plan.id === 'riot') {
            if (ST.plan.step === 1) {
              ST.plan.step = 2;
              ST.plan.desc = 'Step 2: Yard is in chaos! Slip onto the supply truck & escape!';
              if (typeof notify === 'function') notify('🔥 Yard Riot triggered! Guards distracted — hit Step 2 to escape!', '#ff9eb5', 3.5);
              openPrisonOps();
            } else {
              ST.plan = null;
              G.closePanel();
              if (typeof xPrOut === 'function') xPrOut('escape');
            }
          }
        }
      }
    });
    const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
  }

  btn.onclick = openPrisonOps;
  window.addEventListener('keydown', e => {
    if (e.key && e.key.toLowerCase() === 'o' && inPrison()) {
      const tag = (document.activeElement?.tagName || '').toUpperCase();
      if (tag !== 'INPUT' && tag !== 'TEXTAREA') openPrisonOps();
    }
  });

  setInterval(() => {
    const active = inPrison();
    btn.style.display = active ? 'block' : 'none';
    if (!active) { ST.rivals = []; ST.allies = []; ST.plan = null; return; }
    // Reward killing rival gangsters in prison
    for (let i = ST.rivals.length - 1; i >= 0; i--) {
      const r = ST.rivals[i];
      if (!r || r.dead || r.state === 'dead') {
        ST.rivals.splice(i, 1);
        ST.favor = Math.min(100, ST.favor + 15);
        ST.contraband += 1;
        if (window.__G?.PS) window.__G.PS.money = (window.__G.PS.money || 0) + 60;
        if (typeof notify === 'function') notify('💀 Rival Viper defeated! +15 Favor, +$60, +1 Contraband', '#3ef0a8', 3);
      }
    }
    // Keep gang allies fighting rivals
    for (const h of ST.allies) {
      if (!h || h.dead) continue;
      if (ST.rivals.length && (!h.target || h.target.dead)) {
        h.target = ST.rivals[0]; h.state = 'attack';
      }
    }
  }, 400);

  // Autonomous AI Prison Inmate Conversations (unscripted, grounded in Chikurubi Prison life)
  let lastPrisonChat = 0;
  setInterval(() => {
    if (!inPrison() || Date.now() - lastPrisonChat < 9000) return;
    const J = XPR20.on;
    const peds = (J && Array.isArray(J.peds)) ? J.peds.filter(p => p && !p.dead && !p.isPlayer && !p._inConvo) : [];
    if (peds.length < 2) return;
    const a = peds[0], b = peds.find(o => o !== a && Math.hypot(o.x - a.x, o.y - a.y) < 150);
    if (!b) return;
    lastPrisonChat = Date.now();
    a._inConvo = true; b._inConvo = true;
    fetch('/api/npc-converse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        a: { name: a._prisonName || 'Inmate', job: 'Prisoner', personality: 'guarded survivor', mood: 'tense', cash: 10, hunger: 55, dream: 'get out of Chikurubi' },
        b: { name: b._prisonName || 'Inmate', job: 'Prisoner', personality: 'streetwise', mood: 'alert', cash: 15, hunger: 45, dream: 'control the yard' },
        world: { place: 'Chikurubi Maximum Security Prison', zoneType: 'military', weather: 'clear', timeOfDay: 'day', recentIncidents: ST.plan ? [`Rumors of ${ST.plan.label}`] : [] }
      })
    }).then(r => r.json()).then(res => {
      const turns = Array.isArray(res.turns) ? res.turns : [];
      let delay = 0;
      turns.forEach(t => {
        const sp = t.who === 'b' ? b : a;
        setTimeout(() => { if (!sp.dead && typeof window.say === 'function') window.say(sp, t.text, 3.0); }, delay);
        delay += 2400;
      });
      setTimeout(() => { a._inConvo = false; b._inConvo = false; }, delay + 800);
    }).catch(() => { a._inConvo = false; b._inConvo = false; });
  }, 4500);
})();
