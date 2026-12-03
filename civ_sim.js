// Free City Hustler — Emergent AI Civilization, Farmers, Builders & Civic Mind
// Citizens, farmers, engineers, and the mayor observe real conditions (rain, floods, needs),
// organize tasks, invent solutions, and evolve together using AI — synced across all browsers.
(function () {
  const CIV_KEY = 'fch_civ_sim_v2';
  let sim = { day: 1, pop: 1840, lastThinkAt: 0, buildings: [], inventions: [], activeIssue: null };
  try {
    const raw = JSON.parse(localStorage.getItem(CIV_KEY) || 'null');
    if (raw && typeof raw === 'object') sim = Object.assign(sim, raw);
  } catch {}
  function saveSim() { try { localStorage.setItem(CIV_KEY, JSON.stringify(sim)); } catch {} }

  let restored = false;
  function syncBuildingsFromServer() {
    const srv = window.__FCH_CIV_STATE;
    const list = (srv && Array.isArray(srv.buildings) && srv.buildings.length) ? srv.buildings : sim.buildings;
    if (!window.__G || !__G.GAME || !__G.GAME.ready || !Array.isArray(window.__FCH_PLACES)) return;
    if (srv && typeof srv.pop === 'number') sim.pop = srv.pop;
    if (srv && srv.activeIssue !== undefined) sim.activeIssue = srv.activeIssue;
    const P = __G.PLAYER;
    for (const b of list) {
      if (!b || !b.id || window.__FCH_PLACES.some(p => p.id === b.id)) continue;
      const bx = typeof b.x === 'number' ? b.x : Math.round((P ? P.x : 6400) + (Math.random() - 0.5) * 520);
      const by = typeof b.y === 'number' ? b.y : Math.round((P ? P.y : 3200) + (Math.random() - 0.5) * 520);
      window.__FCH_PLACES.push({
        id: b.id, name: b.name, desc: `Built by citizens on Day ${b.day || 1}`,
        icon: b.icon || '🏗️', color: '#3ef0a8', labelColor: '#bbf7d0',
        x: () => bx, y: () => by, kind: 'community'
      });
    }
    restored = true;
  }

  let thinking = false;
  setInterval(() => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    syncBuildingsFromServer();

    const curDay = Math.floor(G.ENV?.day || 1);
    const hr = G.ENV ? G.ENV.time : 12;
    const district = typeof window.placeName === 'function' ? window.placeName(G.PLAYER.x, G.PLAYER.y) : 'Harare';
    const isRural = /Countryside|Farm|Field|Province|Forest|Woods/i.test(district);
    const isSundayMorning = (curDay % 7 === 0) && hr >= 8 && hr <= 11.5;

    // Every ~45s or on a new day, let the AI Civilization Mind observe conditions and evolve organically
    const now = Date.now();
    if (!thinking && (curDay > sim.day || now - sim.lastThinkAt > 55000)) {
      thinking = true;
      sim.day = curDay;
      sim.lastThinkAt = now;
      const weather = (G.GAME.rain > 0.2 || G.ENV?.rain > 0.2) ? 'heavy rain' : 'clear';
      fetch('/api/civ-think', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context: `Day ${curDay}, ${hr.toFixed(1)}h, Weather: ${weather}, Area: ${district}` })
      }).then(r => r.json()).then(res => {
        thinking = false;
        if (!res || !res.ok) return;
        if (res.civState) window.__FCH_CIV_STATE = res.civState;
        syncBuildingsFromServer();
        if (res.detail && typeof window.notify === 'function') {
          const col = res.action === 'new_issue' ? '#ffd166' : res.action === 'resolve_issue' ? '#3ef0a8' : '#38e8ff';
          window.notify(`${res.icon || '🌍'} ${res.title || 'City Life'}: ${res.detail}`, col, 5);
        }
        saveSim();
      }).catch(() => { thinking = false; });
    }

    // Authentic contextual routines (rural farmers, Sunday worship, civic volunteers)
    for (const c of (G.PEDS || [])) {
      if (!c || c.dead || c.isPlayer || c.isRemotePlayer || !c._life) continue;
      if (sim.activeIssue && Math.random() < 0.08) c._life.routine = `helping with civic effort: ${sim.activeIssue.slice(0, 48)}`;
      else if (isSundayMorning && c._streetRole === 'civ') c._life.routine = 'heading to church service with family';
      else if (isRural && hr >= 6 && hr < 17 && c._streetRole === 'civ') c._life.routine = 'farming, tending crops, or gathering firewood';
    }
  }, 4000);
})();
