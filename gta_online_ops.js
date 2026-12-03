// Free City Hustler — GTA Online Interaction Menu [I], CEO/MC Business Supply Runs & Raids,
// Passive Mode, Mental State Meter & Personal Vehicle Delivery
(function () {
  const ST = {
    ceo: localStorage.getItem('fch_ceo') === '1',
    passive: false,
    mental: Number(localStorage.getItem('fch_mental') || 0), // 0-100
    supplyStock: Number(localStorage.getItem('fch_supply_stock') || 25),
    activeRun: null // { title, tx, ty, pay, kind }
  };

  const badge = document.createElement('div');
  badge.style.cssText = 'position:fixed;right:18px;bottom:122px;z-index:35;display:none;flex-direction:column;gap:4px;align-items:flex-end;pointer-events:none;font-family:"Segoe UI",Arial,sans-serif;font-size:11px;font-weight:800;';
  document.body.appendChild(badge);

  function saveMental() { try { localStorage.setItem('fch_mental', String(Math.round(ST.mental))); } catch {} }

  function startRun(title, pay, kind) {
    const G = window.__G;
    if (!G || !G.PLAYER) return;
    const P = G.PLAYER;
    const ang = Math.random() * Math.PI * 2;
    const dist = 620 + Math.random() * 680;
    const tx = P.x + Math.cos(ang) * dist, ty = P.y + Math.sin(ang) * dist;
    G.GAME.waypoint = [tx, ty];
    ST.activeRun = { title, tx, ty, pay, kind };
    G.closePanel();
    if (typeof window.notify === 'function') window.notify(`💼 ${title} — Follow pink GPS marker for $${pay.toLocaleString()}!`, '#38e8ff', 5);
  }

  function openInteractionMenu() {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    const mentalLabel = ST.mental >= 70 ? '🔴 PSYCHO' : ST.mental >= 35 ? '🟠 UNSTABLE' : '🟢 CLEAN';
    const ownedCount = (G.PS && Array.isArray(G.PS.ownedProps) && G.PS.ownedProps.length) || 0;

    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top"><div class="fch-g6-brand">⚡ INTERACTION MENU [I]</div><button class="btn small" data-a="close">✕</button></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;font-size:12px">
        <span class="pill ${ST.mental >= 70 ? 'r' : ST.mental >= 35 ? 'y' : 'g'}">Mental State: ${mentalLabel} (${Math.round(ST.mental)}%)</span>
        <span class="pill p">📦 Business Stock: ${ST.supplyStock}%</span>
        <span class="pill">🏢 Properties: ${ownedCount}</span>
      </div>
      <div class="grid">
        <div class="card">
          <div class="t"><span>💼 CEO / MC Organization</span><span class="pill ${ST.ceo ? 'g' : 'y'}">${ST.ceo ? 'ACTIVE CEO' : 'UNREGISTERED'}</span></div>
          <div class="d">Register as CEO to launch VIP Work, Supply Runs & defend Business Raids.</div>
          <button class="btn small good" data-a="toggle_ceo" style="margin-top:8px">${ST.ceo ? 'Resign CEO' : 'Register as CEO ($0)'}</button>
        </div>
        <div class="card">
          <div class="t"><span>🚚 Business Supply Run</span><span class="pill g">+$1,800</span></div>
          <div class="d">Resupply your owned bars, clubs & properties (+30% Stock & cash payout).</div>
          <button class="btn small" data-a="supply_run" style="margin-top:8px">Launch Supply Run</button>
        </div>
        <div class="card">
          <div class="t"><span>🎯 CEO VIP Work: Sightseer</span><span class="pill y">+$4,200</span></div>
          <div class="d">High-speed package pickup across Harare for VIP CEO payout.</div>
          <button class="btn small" data-a="vip_work" style="margin-top:8px">Start VIP Work</button>
        </div>
        <div class="card">
          <div class="t"><span>🛡️ Passive Mode</span><span class="pill ${ST.passive ? 'g' : ''}">${ST.passive ? 'ON' : 'OFF'}</span></div>
          <div class="d">Protect yourself from player/street griefing while cruising.</div>
          <button class="btn small" data-a="toggle_passive" style="margin-top:8px">${ST.passive ? 'Disable Passive' : 'Enable Passive Mode'}</button>
        </div>
        <div class="card">
          <div class="t"><span>🚘 Request Personal Ride</span><span class="pill">DELIVERY</span></div>
          <div class="d">Deliver your insured Rolls-Royce / Garage car right to your street.</div>
          <button class="btn small good" data-a="req_car" style="margin-top:8px">Deliver Vehicle ($50)</button>
        </div>
        <div class="card">
          <div class="t"><span>🦺 Quick Armor & Snacks</span><span class="pill g">GEAR</span></div>
          <div class="d">Equip Heavy Armor (+50) or eat Snack (+35 HP) immediately.</div>
          <div style="display:flex;gap:6px;margin-top:8px">
            <button class="btn small" data-a="q_armor">🦺 Armor ($120)</button>
            <button class="btn small" data-a="q_snack">🍫 Snack ($20)</button>
          </div>
        </div>
      </div>
    `, {
      act(a) {
        if (a === 'close') { G.closePanel(); return; }
        if (a === 'toggle_ceo') {
          ST.ceo = !ST.ceo; localStorage.setItem('fch_ceo', ST.ceo ? '1' : '0');
          if (typeof window.notify === 'function') window.notify(ST.ceo ? '💼 You are now CEO of Harare Syndicate!' : 'Resigned from CEO.', '#3ef0a8', 3.5);
          openInteractionMenu();
        } else if (a === 'supply_run') {
          if (!ST.ceo) return window.notify && window.notify('Register as CEO first!', '#ffc93c', 2.5);
          startRun('MC/CEO Supply Run', 1800, 'supply');
        } else if (a === 'vip_work') {
          if (!ST.ceo) return window.notify && window.notify('Register as CEO first!', '#ffc93c', 2.5);
          startRun('CEO VIP Sightseer', 4200, 'vip');
        } else if (a === 'toggle_passive') {
          ST.passive = !ST.passive;
          window.__fchPassiveMode = ST.passive;
          if (typeof window.notify === 'function') window.notify(ST.passive ? '🛡️ Passive Mode ENABLED' : '⚔️ Passive Mode DISABLED', '#38e8ff', 3);
          openInteractionMenu();
        } else if (a === 'req_car') {
          if ((G.PS?.money || 0) < 50) return window.notify && window.notify('Need $50!', '#ff5a5a', 2.5);
          let ins = null;
          try { ins = JSON.parse(localStorage.getItem('fch_insured_veh_v1') || 'null'); } catch {}
          const model = (ins && ins.model) || 'rolls';
          const col = (ins && ins.col) || '#111827';
          G.PS.money -= 50;
          if (typeof window.spawnVeh === 'function') {
            const v = window.spawnVeh(model, G.PLAYER.x + 55, G.PLAYER.y + 30, 0, col);
            if (v) v._bought = true;
          }
          G.closePanel();
          if (typeof window.notify === 'function') window.notify(`🚘 Mechanic delivered your ${G.VEH[model]?.name || model} nearby!`, '#3ef0a8', 3.5);
        } else if (a === 'q_armor') {
          if ((G.PS?.money || 0) < 120) return window.notify && window.notify('Need $120!', '#ff5a5a', 2.5);
          G.PS.money -= 120; G.PLAYER.armor = Math.min(100, (G.PLAYER.armor || 0) + 50);
          if (typeof window.notify === 'function') window.notify('🦺 Equipped +50 Body Armor!', '#38e8ff', 2.5);
        } else if (a === 'q_snack') {
          if ((G.PS?.money || 0) < 20) return window.notify && window.notify('Need $20!', '#ff5a5a', 2.5);
          G.PS.money -= 20; G.PLAYER.hp = Math.min(G.PLAYER.maxHp || 100, G.PLAYER.hp + 35);
          if (typeof window.notify === 'function') window.notify('🍫 Ate snack (+35 HP)!', '#3ef0a8', 2.5);
        }
      }
    });
    const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
  }

  window.__fchOpenInteractionMenu = openInteractionMenu;

  window.addEventListener('keydown', e => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key && e.key.toLowerCase() === 'i') {
      const pnl = document.getElementById('panel');
      if (pnl && !pnl.classList.contains('hidden')) window.__G?.closePanel?.();
      else openInteractionMenu();
    }
  });

  // Periodic loop: Supply Run / Raid completion, Mental State tracking & Passive Mode protection
  setInterval(() => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    const P = G.PLAYER;

    // Mental state rises with Wanted / Violence and decays slowly when clean
    if (G.WANTED && G.WANTED.level > 0) {
      ST.mental = Math.min(100, ST.mental + G.WANTED.level * 1.4);
      saveMental();
    } else if (ST.mental > 0) {
      ST.mental = Math.max(0, ST.mental - 0.5);
      saveMental();
    }

    if (ST.passive) {
      P.hp = Math.max(P.hp || 100, P.maxHp || 100);
    }

    // Active CEO/MC Run arrival
    if (ST.activeRun) {
      const px = P.vehicle ? P.vehicle.x : P.x, py = P.vehicle ? P.vehicle.y : P.y;
      if (Math.hypot(px - ST.activeRun.tx, py - ST.activeRun.ty) < 75) {
        const r = ST.activeRun;
        ST.activeRun = null;
        if (G.PS) G.PS.money = (G.PS.money || 0) + r.pay;
        if (r.kind === 'supply') {
          ST.supplyStock = Math.min(100, ST.supplyStock + 30);
          localStorage.setItem('fch_supply_stock', String(ST.supplyStock));
        }
        G.GAME.waypoint = null;
        if (typeof window.notify === 'function') window.notify(`✅ ${r.title} complete! +$${r.pay.toLocaleString()}`, '#3ef0a8', 4.5);
      }
    }

    // Occasional Business Raid when CEO with high stock
    if (ST.ceo && ST.supplyStock >= 70 && !ST.activeRun && Math.random() < 0.008) {
      ST.supplyStock = Math.max(20, ST.supplyStock - 25);
      const ang = Math.random() * Math.PI * 2;
      const rx = P.x + Math.cos(ang) * 420, ry = P.y + Math.sin(ang) * 420;
      G.GAME.waypoint = [rx, ry];
      ST.activeRun = { title: 'Defend Business Raid', tx: rx, ty: ry, pay: 3200, kind: 'raid' };
      if (typeof window.notify === 'function') window.notify('🚨 BUSINESS RAID! Rival Syndicate is hitting your stock — Go defend for $3,200!', '#ff3b5c', 5.5);
    }

    const pills = [];
    if (ST.passive) pills.push('<span style="background:rgba(10,14,24,0.88);border:1px solid #38e8ff;color:#38e8ff;padding:3px 9px;border-radius:99px">🛡️ PASSIVE</span>');
    if (ST.mental >= 35) pills.push(`<span style="background:rgba(10,14,24,0.88);border:1px solid ${ST.mental >= 70 ? '#ef4444' : '#f59e0b'};color:${ST.mental >= 70 ? '#ef4444' : '#f59e0b'};padding:3px 9px;border-radius:99px">${ST.mental >= 70 ? '🔴 PSYCHO' : '🟠 UNSTABLE'}</span>`);
    if (pills.length) { badge.innerHTML = pills.join(''); badge.style.display = 'flex'; }
    else badge.style.display = 'none';
  }, 1500);
})();
