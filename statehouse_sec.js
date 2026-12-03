// Fortified Borrowdale State House (President Tendai Moyo), Presidential Motorcade,
// Zimbabwe Military Bases, Career Enlistment & Key City Venues
(function () {
  const SH_X = () => (window.__SH_SITE ? window.__SH_SITE.x : (typeof LX === 'function' ? LX(8400) : 0));
  const SH_Y = () => (window.__SH_SITE ? window.__SH_SITE.y : (typeof LY === 'function' ? LY(2640) : 0));

  window.__FCH_PLACES = [
    { id: 'statehouse', name: 'STATE HOUSE (Walled Compound)', desc: 'President Tendai Moyo Residence — Walled Compound, Guards, 5-Star Breach', icon: '🏛️', color: '#ff3b5c', labelColor: '#ffb3c1', x: SH_X, y: SH_Y, kind: 'fortified' },
    { id: 'gallery', name: 'NATIONAL ART GALLERY', desc: 'Historic Art Museum & Gardens (Harare)', icon: '🖼️', color: '#a855f7', labelColor: '#e9d5ff', x: () => (typeof LX === 'function' ? LX(8458) : 0), y: () => (typeof LY === 'function' ? LY(2592) : 0), kind: 'museum' },
    { id: 'kgvi', name: 'KGVI MILITARY BARRACKS', desc: 'Forest Army HQ Outskirts — [E] Apply, Train & Soldier Missions', icon: '🎖️', color: '#ff7b29', labelColor: '#ffd2a6', x: () => (typeof LX === 'function' ? LX(11400) : 0), y: () => (typeof LY === 'function' ? LY(7600) : 0), kind: 'military' },
    { id: 'manyame', name: 'MANYAME AIR BASE', desc: 'Rural Military Airfield — Armed Patrols & Aircraft', icon: '✈️', color: '#ff7b29', labelColor: '#ffd2a6', x: () => (typeof LX === 'function' ? LX(1500) : 0), y: () => (typeof LY === 'function' ? LY(8200) : 0), kind: 'military' },
    { id: 'inkomo', name: 'INKOMO GARRISON', desc: 'Deep Forest Army Base — Fortified Checkpoint', icon: '🛡️', color: '#ff7b29', labelColor: '#ffd2a6', x: () => (typeof LX === 'function' ? LX(-3200) : 0), y: () => (typeof LY === 'function' ? LY(6500) : 0), kind: 'military' },
    { id: 'chikurubi', name: 'CHIKURUBI PRISON', desc: 'Maximum Security Prison East Harare', icon: '⛓️', color: '#a855f7', labelColor: '#e9d5ff', x: () => (typeof LX === 'function' ? LX(9550) : 0), y: () => (typeof LY === 'function' ? LY(3200) : 0), kind: 'fortified' },
    { id: 'harare_pd', name: 'HARARE CENTRAL POLICE', desc: 'ZRP HQ — [E] Apply to Join Police Force', icon: '🚓', color: '#38bdf8', labelColor: '#bae6fd', x: () => (typeof LX === 'function' ? LX(6390) : 0), y: () => (typeof LY === 'function' ? LY(3450) : 0), kind: 'police' },
    { id: 'dealer_cars', name: 'HARARE LUXURY MOTORS', desc: 'Buy Rolls-Royce, Lamborghini, Mercedes-Benz & Sports Cars', icon: '🏎️', color: '#facc15', labelColor: '#fef08a', x: () => (typeof LX === 'function' ? LX(6650) : 0), y: () => (typeof LY === 'function' ? LY(3150) : 0), kind: 'dealership' },
    { id: 'dealer_byo', name: 'BULAWAYO AUTO DEALER', desc: 'Luxury & Street Cars South', icon: '🏎️', color: '#facc15', labelColor: '#fef08a', x: () => (typeof LX === 'function' ? LX(5168) : 0), y: () => (typeof LY === 'function' ? LY(16350) : 0), kind: 'dealership' },
    { id: 'dealer_mut', name: 'MUTARE MOTORS', desc: 'Highland Car Sales', icon: '🏎️', color: '#facc15', labelColor: '#fef08a', x: () => (typeof LX === 'function' ? LX(19376) : 0), y: () => (typeof LY === 'function' ? LY(15370) : 0), kind: 'dealership' },
    { id: 'realty', name: 'ZIMBABWE REALTY', desc: 'Buy Houses, Safehouses & Commercial Properties', icon: '🏘️', color: '#3ef0a8', labelColor: '#bbf7d0', x: () => (typeof LX === 'function' ? LX(6280) : 0), y: () => (typeof LY === 'function' ? LY(3100) : 0), kind: 'realty' },
    { id: 'bar_harare', name: 'AVONDALE BAR & LOUNGE', desc: 'Drinks, Music, Meet Locals & Nightlife', icon: '🍸', color: '#fb7185', labelColor: '#fecdd3', x: () => (typeof LX === 'function' ? LX(6120) : 0), y: () => (typeof LY === 'function' ? LY(3040) : 0), kind: 'bar' },
    { id: 'bar_cbd', name: 'MEIKLES HOTEL & BAR', desc: 'Luxury Hotel, Lounge & VIP Drinks (Harare CBD)', icon: '🏨', color: '#fb7185', labelColor: '#fecdd3', x: () => (typeof LX === 'function' ? LX(6440) : 0), y: () => (typeof LY === 'function' ? LY(3380) : 0), kind: 'bar' },
    { id: 'bar_borrow', name: 'BORROWDALE RAINBOW HOTEL', desc: 'Upscale Hotel, Bar & Lounge', icon: '🏨', color: '#fb7185', labelColor: '#fecdd3', x: () => (typeof LX === 'function' ? LX(7820) : 0), y: () => (typeof LY === 'function' ? LY(2680) : 0), kind: 'bar' },
    { id: 'bar_mbare', name: 'MBARE TAVERN & GRILL', desc: 'Street Bar, Cold Beer & Hustlers', icon: '🍺', color: '#fb7185', labelColor: '#fecdd3', x: () => (typeof LX === 'function' ? LX(5480) : 0), y: () => (typeof LY === 'function' ? LY(3920) : 0), kind: 'bar' },
    { id: 'bar_byo', name: 'BULAWAYO GRAND HOTEL & BAR', desc: 'Hotel, Lounge & Nightlife', icon: '🏨', color: '#fb7185', labelColor: '#fecdd3', x: () => (typeof LX === 'function' ? LX(5080) : 0), y: () => (typeof LY === 'function' ? LY(16280) : 0), kind: 'bar' },
    { id: 'bar_mut', name: 'MUTARE MOUNTAIN INN & BAR', desc: 'Hotel, Drinks & Entertainment', icon: '🏨', color: '#fb7185', labelColor: '#fecdd3', x: () => (typeof LX === 'function' ? LX(19280) : 0), y: () => (typeof LY === 'function' ? LY(15320) : 0), kind: 'bar' },
    { id: 'bar_vf', name: 'VICTORIA FALLS HOTEL & LOUNGE', desc: 'Resort Hotel & Sunset Bar', icon: '🏨', color: '#fb7185', labelColor: '#fecdd3', x: () => (typeof LX === 'function' ? LX(-5820) : 0), y: () => (typeof LY === 'function' ? LY(13520) : 0), kind: 'bar' },
    { id: 'club_harare', name: 'HARARE VIP NIGHTCLUB', desc: 'Nightlife, VIP Lounge & Entertainment', icon: '💃', color: '#e879f9', labelColor: '#f5d0fe', x: () => (typeof LX === 'function' ? LX(6540) : 0), y: () => (typeof LY === 'function' ? LY(3520) : 0), kind: 'club' },
    { id: 'club_byo', name: 'BULAWAYO NIGHTCLUB', desc: 'Drinks, Music & VIP', icon: '💃', color: '#e879f9', labelColor: '#f5d0fe', x: () => (typeof LX === 'function' ? LX(5220) : 0), y: () => (typeof LY === 'function' ? LY(16410) : 0), kind: 'club' },
    { id: 'mbare', name: 'MBARE YARD (Hideout)', desc: 'Starter House, Kitchen, Lounge, Bedroom & Garage', icon: '🏠', color: '#3ef0a8', labelColor: '#bbf7d0', x: () => (typeof LX === 'function' ? LX(5600) : 0), y: () => (typeof LY === 'function' ? LY(3850) : 0), kind: 'base' },
    { id: 'bulawayo', name: 'BULAWAYO', desc: 'Southern City — Bulawayo Cobras Turf', icon: '🌆', color: '#ffc93c', labelColor: '#fef08a', x: () => (typeof LX === 'function' ? LX(5168) : 0), y: () => (typeof LY === 'function' ? LY(16350) : 0), kind: 'city' },
    { id: 'mutare', name: 'MUTARE', desc: 'Eastern Highlands — Mutare Highlanders Turf', icon: '⛰️', color: '#ffc93c', labelColor: '#fef08a', x: () => (typeof LX === 'function' ? LX(19376) : 0), y: () => (typeof LY === 'function' ? LY(15370) : 0), kind: 'city' },
    { id: 'vicfalls', name: 'VICTORIA FALLS', desc: 'Western Resort & Smuggling Waters', icon: '🌊', color: '#38e8ff', labelColor: '#cffafe', x: () => (typeof LX === 'function' ? LX(-5877) : 0), y: () => (typeof LY === 'function' ? LY(13565) : 0), kind: 'city' },
    { id: 'barber_harare', name: 'BARBER (Harare CBD)', desc: 'Fresh Cuts, Fades & Hair Colour', icon: '💈', color: '#f472b6', labelColor: '#fbcfe8', x: () => (typeof LX === 'function' ? LX(6220) : 0), y: () => (typeof LY === 'function' ? LY(3280) : 0), kind: 'barber' },
    { id: 'barber_bulawayo', name: 'BARBER (Bulawayo)', desc: 'Cuts, Braids & Styling', icon: '💈', color: '#f472b6', labelColor: '#fbcfe8', x: () => (typeof LX === 'function' ? LX(5100) : 0), y: () => (typeof LY === 'function' ? LY(16300) : 0), kind: 'barber' },
    { id: 'clothes_harare', name: 'BINCO CLOTHING (Harare)', desc: 'Shirts, Jackets, Pants, Hats & Shades', icon: '👕', color: '#c084fc', labelColor: '#e9d5ff', x: () => (typeof LX === 'function' ? LX(6520) : 0), y: () => (typeof LY === 'function' ? LY(3320) : 0), kind: 'clothes' },
    { id: 'clothes_mutare', name: 'SUBURBAN CLOTHING (Mutare)', desc: 'Streetwear, Suits & Accessories', icon: '👕', color: '#c084fc', labelColor: '#e9d5ff', x: () => (typeof LX === 'function' ? LX(19320) : 0), y: () => (typeof LY === 'function' ? LY(15420) : 0), kind: 'clothes' },
    { id: 'bank_cbd', name: 'CBZ BANK (Harare CBD)', desc: 'Main Bank & Vault — Deposit, Withdraw & Safe Storage', icon: '🏦', color: '#3ef0a8', labelColor: '#bbf7d0', x: () => (typeof LX === 'function' ? LX(6360) : 0), y: () => (typeof LY === 'function' ? LY(3340) : 0), kind: 'bank' },
    { id: 'bank_avondale', name: 'STANBIC BANK (Avondale)', desc: 'Branch & ATM Services', icon: '🏦', color: '#3ef0a8', labelColor: '#bbf7d0', x: () => (typeof LX === 'function' ? LX(6060) : 0), y: () => (typeof LY === 'function' ? LY(2990) : 0), kind: 'bank' },
    { id: 'bank_borrowdale', name: 'FBC BANK (Borrowdale)', desc: 'Private Wealth & Safe Deposits', icon: '🏦', color: '#3ef0a8', labelColor: '#bbf7d0', x: () => (typeof LX === 'function' ? LX(7910) : 0), y: () => (typeof LY === 'function' ? LY(2640) : 0), kind: 'bank' },
    { id: 'bank_byo', name: 'STEWARD BANK (Bulawayo)', desc: 'Bulawayo CBD Bank', icon: '🏦', color: '#3ef0a8', labelColor: '#bbf7d0', x: () => (typeof LX === 'function' ? LX(5190) : 0), y: () => (typeof LY === 'function' ? LY(16280) : 0), kind: 'bank' },
    { id: 'bank_mutare', name: 'ZB BANK (Mutare)', desc: 'Mutare Main Street Bank', icon: '🏦', color: '#3ef0a8', labelColor: '#bbf7d0', x: () => (typeof LX === 'function' ? LX(19340) : 0), y: () => (typeof LY === 'function' ? LY(15330) : 0), kind: 'bank' },
    { id: 'house_avondale', name: 'AVONDALE VILLA (For Sale)', desc: 'Buy Home & Safehouse ($28,000)', icon: '🏡', color: '#3ef0a8', labelColor: '#bbf7d0', price: 28000, x: () => (typeof LX === 'function' ? LX(6020) : 0), y: () => (typeof LY === 'function' ? LY(2920) : 0), kind: 'house_sale' },
    { id: 'house_borrowdale', name: 'BORROWDALE MANSION (For Sale)', desc: 'Buy Luxury Mansion & Helipad ($180,000)', icon: '🏡', color: '#3ef0a8', labelColor: '#bbf7d0', price: 180000, x: () => (typeof LX === 'function' ? LX(8920) : 0), y: () => (typeof LY === 'function' ? LY(2280) : 0), kind: 'house_sale' },
    { id: 'house_borrowdale_north', name: 'BORROWDALE RIDGE SAFEHOUSE (For Sale)', desc: 'Buy Quiet Borrowdale Safehouse & Garage ($95,000)', icon: '🏡', color: '#3ef0a8', labelColor: '#bbf7d0', price: 95000, x: () => (typeof LX === 'function' ? LX(9450) : 0), y: () => (typeof LY === 'function' ? LY(1960) : 0), kind: 'house_sale' },
    { id: 'house_highfield', name: 'HIGHFIELD HOUSE (For Sale)', desc: 'Buy Starter Suburb Safehouse ($6,500)', icon: '🏡', color: '#3ef0a8', labelColor: '#bbf7d0', price: 6500, x: () => (typeof LX === 'function' ? LX(5180) : 0), y: () => (typeof LY === 'function' ? LY(4150) : 0), kind: 'house_sale' },
    { id: 'house_kuwadzana', name: 'KUWADZANA SAFEHOUSE (For Sale)', desc: 'Buy West Suburb Home ($9,500)', icon: '🏡', color: '#3ef0a8', labelColor: '#bbf7d0', price: 9500, x: () => (typeof LX === 'function' ? LX(4520) : 0), y: () => (typeof LY === 'function' ? LY(3350) : 0), kind: 'house_sale' },
    { id: 'house_byo', name: 'BULAWAYO LODGE (For Sale)', desc: 'Buy Southern City Safehouse ($32,000)', icon: '🏡', color: '#3ef0a8', labelColor: '#bbf7d0', price: 32000, x: () => (typeof LX === 'function' ? LX(5280) : 0), y: () => (typeof LY === 'function' ? LY(16120) : 0), kind: 'house_sale' },
    { id: 'house_mutare', name: 'MUTARE COTTAGE (For Sale)', desc: 'Buy Highlands Safehouse ($24,000)', icon: '🏡', color: '#3ef0a8', labelColor: '#bbf7d0', price: 24000, x: () => (typeof LX === 'function' ? LX(19180) : 0), y: () => (typeof LY === 'function' ? LY(15220) : 0), kind: 'house_sale' }
  ];

  window.xPlaceDisplay = function (pl) {
    if (!pl || pl.kind !== 'house_sale') return pl;
    const owned = window.__G && window.__G.PS && Array.isArray(window.__G.PS.ownedProps) && window.__G.PS.ownedProps.includes(pl.id);
    if (!owned) return pl;
    return Object.assign({}, pl, {
      name: pl.name.replace(/\s*\(For Sale\)/i, ' (My Safehouse)'),
      desc: 'Your Owned Home & Safehouse — [E] Enter 3D Interior',
      icon: '🏠',
      color: '#38e8ff',
      labelColor: '#bae6fd'
    });
  };

  const PERIMETER_R = 185 * (typeof WS === 'number' ? WS : 1.5);
  const INNER_R = 130 * (typeof WS === 'number' ? WS : 1.5);
  const MIL_R = 190 * (typeof WS === 'number' ? WS : 1.5);
  let spawned = false;
  let warnTimer = 0;
  let trespassTimer = 0;
  let parkTimer = 0;
  let presidentPed = null;
  let motorcadeCars = [];
  let motorcadeTimer = 45;
  const guards = [];
  const milSoldiers = [];

  function spawnFortifiedUnit(cx, cy, ox, oy, kind, isSH) {
    const g = spawnPed(cx + ox, cy + oy, kind);
    g.weapon = 'rifle'; g.ammo = 999;
    g.hp = isSH ? 230 : 190; g.maxHp = g.hp; g.armor = isSH ? 110 : 85;
    g.keep = true;
    if (isSH) g.stateHouseGuard = true;
    g.homeX = cx + ox; g.homeY = cy + oy;
    return g;
  }

  function ensureGuards() {
    if (!window.__G || !__G.GAME || !__G.GAME.ready) return;
    if (typeof spawnPed !== 'function' || typeof PEDS === 'undefined') return;
    // Keep guards & President present in PEDS (re-attach if culled when player was far away)
    const cx = SH_X(), cy = SH_Y();
    if (!spawned) {
      spawned = true;
      const sh = window.__SH_SITE || {};
      const gx = sh.out ? sh.out[0] : cx;
      const gy = sh.out ? sh.out[1] : cy - 165;
      // 4 guards outside/at the gate + 4 guards inside the State House yard
      const shOffsets = [
        [gx - cx - 28, gy - cy], [gx - cx + 28, gy - cy],
        [-75, -120], [75, -120],
        [-115, 20], [115, 20], [-60, 130], [60, 130]
      ];
      for (const [ox, oy] of shOffsets) guards.push(spawnFortifiedUnit(cx, cy, ox, oy, 'guard', true));

      presidentPed = spawnPed(cx, cy, 'civ');
      presidentPed.isPresident = true;
      presidentPed._streetRole = 'president';
      presidentPed.keep = true;
      presidentPed.hp = 260; presidentPed.maxHp = 260; presidentPed.armor = 100;
      presidentPed.weapon = 'pistol'; presidentPed.ammo = 120;
      presidentPed.look = Object.assign(presidentPed.look || {}, { shirt: '#111827', hat: null });
      presidentPed._life = {
        name: 'President Tendai Moyo', gender: 'm', role: 'president', npcClass: 'Wealthy',
        voiceName: 'Charon', personality: 'powerful, arrogant Zimbabwean President guarded by elite troops',
        routine: 'inside Borrowdale State House', memory: { affinity: 0, rel: 'stranger', notes: [] }, history: []
      };

      for (const pl of window.__FCH_PLACES) {
        if (pl.kind !== 'military') continue;
        const mx = pl.x(), my = pl.y();
        for (const [ox, oy] of [[-95, -80], [95, -80], [-95, 80], [95, 80]]) {
          const s = spawnFortifiedUnit(mx, my, ox, oy, 'army', false);
          s.baseId = pl.id;
          milSoldiers.push(s);
        }
      }
    } else {
      for (const g of guards) if (g && !g.dead && !PEDS.includes(g)) PEDS.push(g);
      for (const s of milSoldiers) if (s && !s.dead && !PEDS.includes(s)) PEDS.push(s);
      if (presidentPed && !presidentPed.dead && !PEDS.includes(presidentPed)) PEDS.push(presidentPed);
    }
  }

  let convoyHeli = null;
  let convoyAlerted = false;
  let lastConvoyPeriod = '';
  const convoyGunners = [];

  function spawnPresidentialMotorcade() {
    if (typeof spawnVeh !== 'function' || !window.__G || !__G.PLAYER) return;
    const P = __G.PLAYER;
    const G = window.__G;
    let sx = SH_X() - 420, sy = SH_Y() + 340, sa = 0;
    const lanes = G.WORLD && G.WORLD.lanes;
    if (Array.isArray(lanes) && lanes.length) {
      let bestL = null, bestD = Infinity;
      for (const L of lanes) {
        if (!L || !L.pts || L.pts.length < 2) continue;
        const mx = L.pts[0][0], my = L.pts[0][1];
        const d = Math.hypot(mx - P.x, my - P.y);
        // Spawn offscreen (>580 units away) so the convoy drives into view naturally
        if (d > 580 && d < 1400 && d < bestD) { bestD = d; bestL = L; }
      }
      if (bestL) {
        sx = bestL.pts[0][0]; sy = bestL.pts[0][1];
        sa = Math.atan2(bestL.pts[1][1] - sy, bestL.pts[1][0] - sx);
      }
    }
    motorcadeCars = [];
    convoyAlerted = false;
    convoyHeli = null;
    // Exact 16-vehicle Presidential Convoy formation (front -> back)
    const specs = [
      { model: 'bike', col: '#1e3a8a', off: 480, siren: true },
      { model: 'bike', col: '#1e3a8a', off: 435, siren: true },
      { model: 'police', col: '#1e3a8a', off: 380, siren: true },
      { model: 'police', col: '#1e3a8a', off: 325, siren: true },
      { model: 'suv', col: '#0b0f19', off: 270, siren: false },
      { model: 'suv', col: '#0b0f19', off: 215, siren: false },
      { model: 'suv', col: '#0b0f19', off: 160, siren: false },
      { model: 'rolls', col: '#09090b', off: 105, siren: false, vip: true },
      { model: 'rolls', col: '#09090b', off: 50, siren: false, vip: true },
      { model: 'rolls', col: '#09090b', off: -5, siren: false, vip: true },
      { model: 'ambulance', col: '#f8fafc', off: -60, siren: true },
      { model: 'suv', col: '#0b0f19', off: -115, siren: false },
      { model: 'suv', col: '#0b0f19', off: -170, siren: false },
      { model: 'suv', col: '#0b0f19', off: -225, siren: false },
      { model: 'truck', col: '#2d3a27', off: -285, siren: false, armyTruck: true },
      { model: 'police', col: '#1e3a8a', off: -345, siren: true },
      { model: 'police', col: '#1e3a8a', off: -400, siren: true }
    ];
    for (const sp of specs) {
      const vx = sx + Math.cos(sa) * sp.off, vy = sy + Math.sin(sa) * sp.off;
      const v = spawnVeh(sp.model, vx, vy, sa, sp.col);
      if (v) {
        v.siren = sp.siren;
        v.isMotorcade = true;
        v.isVipRolls = !!sp.vip;
        v.isArmyTruck = !!sp.armyTruck;
        v.keep = true;
        v.xgo = true;
        if (sp.vip) {
          v.bulletproof = true; v.noBurn = true; v.noExplode = true;
          v.hp = v.maxHp = 999999;
        }
        if (typeof toLaneMode === 'function') {
          try { toLaneMode(v); } catch {}
        }
        v.ai = Object.assign(v.ai || {}, { cruise: 265, v: 235 });
        motorcadeCars.push(v);
      }
    }
    if (motorcadeCars.length && typeof notify === 'function') {
      notify('🚨 PRESIDENTIAL CONVOY IN MOTION — Fast moving! All vehicles & kombis must clear the road!', '#ff9eb5', 5);
    }
  }

  function tick() {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    ensureGuards();

    const P = G.PLAYER;
    if (!P || P.state === 'dead') { trespassTimer = 0; parkTimer = 0; return; }
    const px = P.vehicle ? P.vehicle.x : P.x;
    const py = P.vehicle ? P.vehicle.y : P.y;
    const speed = P.vehicle ? Math.hypot(P.vehicle.vx || 0, P.vehicle.vy || 0) : 0;
    const cx = SH_X(), cy = SH_Y();
    const dist = Math.hypot(px - cx, py - cy);
    const hasClearance = G.PS && (G.PS.career === 'army' || G.PS.career === 'police' || G.PS.career === 'president' || G.PS.isPresident);

    if (warnTimer > 0) warnTimer -= 0.25;

    // 1 President = 1 Convoy on the whole map, passing ONLY twice a day (Morning 07:30-08:30 & Night 19:30-20:30)
    const hr = G.ENV ? G.ENV.time : 12;
    const day = Math.floor(G.ENV ? (G.ENV.day || 1) : 1);
    const period = (hr >= 7.5 && hr <= 8.5) ? `${day}:am` : (hr >= 19.5 && hr <= 20.5) ? `${day}:pm` : '';
    if (period && period !== lastConvoyPeriod && !motorcadeCars.length) {
      lastConvoyPeriod = period;
      spawnPresidentialMotorcade();
    }
    if (motorcadeCars.length && motorcadeCars.every(mv => !mv || mv.remove || Math.hypot(mv.x - px, mv.y - py) > 2600)) {
      motorcadeCars = [];
    }
    for (const mv of motorcadeCars) {
      if (!mv || mv.remove) continue;
      // 3 Presidential Rolls-Royces NEVER burn, explode, or stop until reaching State House
      if (mv.isVipRolls) {
        mv.fire = 0; mv.wreck = false; mv.hp = mv.maxHp || 999999;
        if (mv.ai) mv.ai.cruise = 275;
      }
      // Rule: ALL NPC vehicles (including kombis!) must pull aside & yield when the Presidential Convoy approaches
      if (Array.isArray(G.VEHICLES)) {
        for (const ov of G.VEHICLES) {
          if (!ov || ov === mv || ov.isMotorcade || ov.remove || (ov.driver && ov.driver.isPlayer)) continue;
          const dOv = Math.hypot(ov.x - mv.x, ov.y - mv.y);
          if (dOv < 320) {
            if (ov.ai) { ov.ai.offT = 26; ov.ai.v = Math.min(ov.ai.v || 0, 10); }
            ov.vx = (ov.vx || 0) * 0.6; ov.vy = (ov.vy || 0) * 0.6;
          }
        }
      }
      // Nearby pedestrians flee off the road instinctively
      if (Array.isArray(G.PEDS)) {
        for (const q of G.PEDS) {
          if (!q || q.isPlayer || q.isRemotePlayer || q.dead) continue;
          if (Math.hypot(q.x - mv.x, q.y - mv.y) < 135 && q.state !== 'attack') {
            q.state = 'flee'; q.panic = 6; q.fleeT = 4;
          }
        }
      }
      const md = Math.hypot(px - mv.x, py - mv.y);
      const playerBlocking = md < 72 && speed < 45;
      const playerAttacking = md < 140 && (mv.hp < mv.maxHp || (G.PS && G.PS.cur && G.PS.cur !== 'fists'));
      if ((playerBlocking || playerAttacking) && !convoyAlerted) {
        convoyAlerted = true;
        if (typeof addHeat === 'function' && G.WANTED && G.WANTED.level < 5) addHeat(30, true);
        if (typeof notify === 'function') notify('🚨 CONVOY INTERCEPTED! Escort going ballistic — Backup Gunship Helicopter arriving in 5s!', '#ff3b5c', 5.5);
        // Army truck troops shoot to kill the blocker/attacker
        const armyT = motorcadeCars.find(c => c.isArmyTruck) || mv;
        for (let i = 0; i < 4; i++) {
          const sol = spawnFortifiedUnit(armyT.x, armyT.y, (i - 1.5) * 20, 22, 'army', true);
          if (sol) { sol.target = P; sol.state = 'attack'; convoyGunners.push(sol); }
        }
        // Summon backup overhead Helicopter within 5 seconds
        setTimeout(() => {
          const vip = motorcadeCars.find(c => c.isVipRolls) || motorcadeCars[0];
          if (!vip || typeof spawnVeh !== 'function') return;
          convoyHeli = spawnVeh('heli', vip.x - 120, vip.y - 120, 0, '#1e3a8a');
          if (convoyHeli) {
            convoyHeli.z = 120; convoyHeli.keep = true; convoyHeli.isMotorcade = true;
            const gunner = spawnFortifiedUnit(vip.x, vip.y, 0, 0, 'army', true);
            if (gunner) { gunner.target = P; gunner.state = 'attack'; convoyGunners.push(gunner); }
            if (typeof notify === 'function') notify('🚁 PRESIDENTIAL BACKUP HELICOPTER ON STATION!', '#ff3b5c', 4.5);
          }
        }, 4500);
      }
    }
    if (convoyHeli && !convoyHeli.wreck) {
      const vip = motorcadeCars.find(c => c.isVipRolls) || motorcadeCars[0];
      if (vip) {
        convoyHeli.x += (vip.x - convoyHeli.x) * 0.12;
        convoyHeli.y += (vip.y - convoyHeli.y) * 0.12;
        convoyHeli.z = 120;
      }
    }

    // President Tendai Moyo killed -> Choose $1,000,000,000 OR Become Successor
    if (presidentPed && (presidentPed.dead || presidentPed.state === 'dead') && !presidentPed._bountyPaid) {
      presidentPed._bountyPaid = true;
      G.openPanel(`
        <div class="fch-g6-palms"></div>
        <div class="fch-g6-top"><div class="fch-g6-brand">🏛️ PRESIDENTIAL SUCCESSION</div></div>
        <div class="card" style="margin-bottom:14px">
          <div class="t"><span>President Tendai Moyo Has Fallen</span><span class="pill y">CHOOSE YOUR FATE</span></div>
          <div class="d">You breached State House and eliminated the President. Seize the treasury or claim the presidency of Zimbabwe!</div>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap">
          <button class="btn good" data-a="pres_cash">💵 Take $1,000,000,000 ($1B)</button>
          <button class="btn" data-a="pres_role" style="border-color:#ff69b4;color:#ff9ed2">👑 Become President (Successor)</button>
        </div>
      `, {
        act(a) {
          if (a === 'pres_cash') {
            if (G.PS) G.PS.money = (G.PS.money || 0) + 1000000000;
            if (typeof addHeat === 'function') addHeat(35, true);
            G.closePanel();
            if (typeof notify === 'function') notify('💵 +$1,000,000,000! 5-STAR MANHUNT!', '#3ef0a8', 6);
          } else if (a === 'pres_role') {
            if (G.PS) { G.PS.isPresident = true; G.PS.career = 'president'; }
            if (G.WANTED) { G.WANTED.level = 0; G.WANTED.heat = 0; }
            for (const g of guards) { if (!g.dead) { g.state = 'idle'; g.target = null; } }
            G.closePanel();
            if (typeof notify === 'function') notify('👑 You are now PRESIDENT OF ZIMBABWE! Full State House & Military command!', '#ff69b4', 6);
          }
        }
      });
      const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
    }

    // Car-ram-able State House Gate
    const sh = window.__SH_SITE;
    if (sh && sh.gateGrp && !sh.gateGrp.dead && sh.gatePt && P.vehicle && speed > 50) {
      const gd = Math.hypot(px - sh.gatePt[0], py - sh.gatePt[1]);
      if (gd < 38) {
        sh.gateGrp.dead = true;
        if (sh.gate) sh.gate.dead = true;
        if (typeof SFX !== 'undefined' && SFX.crash) SFX.crash(0.9);
        if (typeof addHeat === 'function') addHeat(35, true);
        for (const g of guards) if (!g.dead) { g.target = P; g.state = 'attack'; }
        if (typeof notify === 'function') notify('💥 STATE HOUSE GATE SMASHED! 5 STARS — All Presidential Guards & Army alerted!', '#ff3b5c', 5.5);
      }
    }

    // State House Breach & No-Parking Rule + Reinforcements if fighting guards
    const underAttack = guards.some(g => g && !g.dead && (g.hp < g.maxHp || g.state === 'attack'));
    if (underAttack && guards.filter(g => g && !g.dead).length < 12 && Math.random() < 0.08) {
      const rx = (Math.random() - 0.5) * 140, ry = (Math.random() - 0.5) * 140;
      const reinf = spawnFortifiedUnit(cx, cy, rx, ry, 'army', true);
      if (reinf) { reinf.target = P; reinf.state = 'attack'; guards.push(reinf); }
    }
    if (!hasClearance && dist < PERIMETER_R) {
      if (warnTimer <= 0 && trespassTimer < 0.5 && typeof notify === 'function') {
        notify('⚠️ STATE HOUSE (President Tendai Moyo) — Keep driving! No stopping or entering!', '#ff9eb5', 3.5);
        warnTimer = 8;
      }
      const isParked = P.vehicle && speed < 15;
      const onFoot = !P.vehicle;
      if (dist < INNER_R || isParked || onFoot) {
        parkTimer += 0.25;
        if (parkTimer >= 2.2) {
          if (typeof addHeat === 'function' && G.WANTED && G.WANTED.level < 5) {
            addHeat(30, true);
            if (typeof notify === 'function') notify('🚨 STATE HOUSE BREACH — 5 STARS! Presidential Guard engaging!', '#ff3b5c', 5);
          }
          for (const g of guards) if (!g.dead) { g.target = P; g.state = 'attack'; }
        }
      } else {
        parkTimer = Math.max(0, parkTimer - 0.15);
      }
    } else {
      parkTimer = 0;
    }

    // Military Base Breach Check (unless enlisted in Army)
    if (!hasClearance) {
      for (const pl of window.__FCH_PLACES) {
        if (pl.kind !== 'military') continue;
        const md = Math.hypot(px - pl.x(), py - pl.y());
        if (md < MIL_R) {
          if (warnTimer <= 0 && typeof notify === 'function') {
            notify(`🎖️ ${pl.name} — Restricted Military Zone! Press [E] at gate to Apply or Leave!`, '#ffb067', 3.5);
            warnTimer = 9;
          }
          if (md < MIL_R * 0.55) {
            if (typeof addHeat === 'function' && G.WANTED && G.WANTED.level < 4) addHeat(18, true);
            for (const s of milSoldiers) if (s.baseId === pl.id && !s.dead) { s.target = P; s.state = 'attack'; }
          }
        }
      }
    }

    // Keep civilian NPCs away from State House; chase, arrest, or shoot NPC trespassers
    for (const c of G.PEDS) {
      if (!c || c.isPlayer || c.dead || c.stateHouseGuard || c.isPresident || c._arrested) continue;
      const cd = Math.hypot(c.x - cx, c.y - cy);
      if (cd < 235 && cd >= 165) {
        const outA = Math.atan2(c.y - cy, c.x - cx);
        c.a = outA; c.x += Math.cos(outA) * 18; c.y += Math.sin(outA) * 18;
        c.panic = Math.max(c.panic || 0, 5); c.moving = 1;
      } else if (cd < 165) {
        const armedOrFighting = c.state === 'attack' || (c.weapon && c.weapon !== 'fists');
        if (armedOrFighting) {
          for (const g of guards) if (!g.dead) { g.target = c; g.state = 'attack'; }
        } else {
          c._arrested = true; c.moving = 0; c.idleT = 12; c.panic = 8;
          if (typeof notify === 'function' && Math.hypot(px - cx, py - cy) < 420) {
            notify('🚔 State House Guard arrested an NPC trespasser!', '#6aa8ff', 3);
          }
          setTimeout(() => { if (!c.dead) { c.x = cx; c.y = cy + 250; c._arrested = false; } }, 4500);
        }
      }
    }
  }

  setInterval(tick, 250);
})();
