// Free City Hustler — Zimbabwe Real-Life Street Simulation:
// 1. Kombi Drivers & Hanging Conductors (Mahwindi), Rural & CBD Routes, Passenger Refund on Arrest
// 2. Harare City Council ("Kanzuru") Yellow-Vest Officers, Illegal Parking Clamping ($80 Fine) & Tow Trucks
// 3. Extra Tesla Spawns + Car Radio HUD Indicator
(function () {
  const kombis = [];
  const council = [];
  let teslasSpawned = false;
  let clampCheckT = 0;
  let ridingKombi = null;

  const radioPill = document.createElement('button');
  radioPill.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:38;display:none;background:rgba(12,15,26,0.88);border:1px solid rgba(207,168,255,0.55);color:#e9d5ff;border-radius:99px;padding:5px 14px;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,0.5);';
  radioPill.onclick = () => { if (typeof window.__fchNextStation === 'function') window.__fchNextStation(); };
  document.body.appendChild(radioPill);

  const kombiPrompt = document.createElement('div');
  kombiPrompt.style.cssText = 'position:fixed;left:50%;bottom:225px;transform:translateX(-50%);z-index:44;display:none;background:rgba(10,13,22,0.92);border:1px solid #facc15;color:#fef08a;border-radius:99px;padding:6px 15px;font-size:12px;font-weight:800;cursor:pointer;';
  document.body.appendChild(kombiPrompt);

  function spawnKombiNear(P) {
    if (typeof spawnVeh !== 'function' || typeof spawnPed !== 'function') return null;
    const ang = Math.random() * Math.PI * 2;
    const d = 560 + Math.random() * 280;
    const kx = P.x + Math.cos(ang) * d, ky = P.y + Math.sin(ang) * d;
    const loc = typeof window.placeName === 'function' ? window.placeName(kx, ky) : '';
    if (/Forest|Woods|Bush|Hills/i.test(loc)) return null;
    const v = spawnVeh('van', kx, ky, ang + Math.PI / 2, '#f8fafc');
    if (!v) return null;
    v._isKombi = true;
    v.npc = true;
    const r = typeof window.findRejoin === 'function' ? window.findRejoin(v) : null;
    if (!r) {
      v.remove = true; v.x = -99999; v.y = -99999;
      return null;
    }
    v.ai = { mode: 'rejoin', rl: r.lane, rs: r.s, wait: 0, panic: false };
    const backDist = (v.hl || 18) + 6;
    const hwindi = spawnPed(kx - Math.cos(v.a) * backDist, ky - Math.sin(v.a) * backDist, 'civ');
    if (hwindi) {
      hwindi.keep = true;
      hwindi._isHwindi = true;
      hwindi.noCol = true;
      hwindi.isRemotePlayer = true; // skip civAI wander/flee overrides so he stays glued behind the kombi
      hwindi.state = 'stand';
      hwindi.look = Object.assign(hwindi.look || {}, { shirt: '#facc15', hat: '#1e3a8a' });
    }
    return {
      v, hwindi,
      passengers: [],
      skill: 0.25 + Math.random() * 0.7,
      loadT: 6 + Math.random() * 10,
      callCd: Date.now() + 3000 + Math.random() * 7000,
      dropT: 0,
      ambushed: false,
      fallen: false
    };
  }

  function spawnCouncilNear(P) {
    if (typeof spawnPed !== 'function') return null;
    const ang = Math.random() * Math.PI * 2;
    const d = 520 + Math.random() * 180;
    const c = spawnPed(P.x + Math.cos(ang) * d, P.y + Math.sin(ang) * d, 'civ');
    if (!c) return null;
    c.keep = true;
    c._isCouncil = true;
    // Bright yellow high-visibility reflector vest uniform
    c.look = Object.assign(c.look || {}, { shirt: '#facc15', pants: '#1e293b', hat: '#eab308' });
    return c;
  }

  function triggerKombiAmbush(k, P) {
    if (k.ambushed || !k.v || k.v.wreck) return;
    k.ambushed = true;
    setTimeout(() => { k.ambushed = false; }, 14000);
    const nearPlayer = Math.hypot(k.v.x - P.x, k.v.y - P.y) < 340;
    if (k.skill < 0.32) {
      // Driver panics and stops -> Arrested & Kombi impounded! Passengers refunded & let go!
      k.v.vx = 0; k.v.vy = 0; k.v.ai = null;
      if (ridingKombi === k) {
        ridingKombi = null;
        if (window.__G && window.__G.PS) window.__G.PS.money = (window.__G.PS.money || 0) + 2;
        if (typeof notify === 'function') notify('🚔 Kombi driver arrested & impounded! Passengers let go + $2 fare refunded.', '#3ef0a8', 4.5);
      } else if (nearPlayer && typeof notify === 'function') {
        notify('🚔 Police ambushed an illegal Kombi! Driver arrested & Kombi impounded!', '#6aa8ff', 4);
      }
    } else {
      // Driver tries to flee! Cop swings baton at windscreen -> Kombi swerves!
      k.v.a += (Math.random() < 0.5 ? 1 : -1) * (0.65 + (1 - k.skill) * 0.5);
      k.v.vx = Math.cos(k.v.a) * 230;
      k.v.vy = Math.sin(k.v.a) * 230;
      if (nearPlayer && typeof notify === 'function') {
        notify('🪵💥 Cop swung baton at Kombi windscreen! Driver swerving through traffic!', '#ff9f43', 4);
      }
      // Hanging conductor (Hwindi) might fall off on sharp swerve!
      if (k.hwindi && !k.hwindi.dead && Math.random() < 0.45) {
        k.fallen = true;
        k.hwindi.hp = Math.max(15, (k.hwindi.hp || 100) - 35);
        k.hwindi.panic = 10;
        if (nearPlayer && typeof notify === 'function') notify('😱 The Kombi conductor (Hwindi) fell off the side door!', '#ffd166', 3.5);
        setTimeout(() => { k.fallen = false; }, 5000);
      }
    }
  }

  function clampVehicle(v, officer, G) {
    if (v._clamped || v.wreck) return;
    v._clamped = true;
    v.vx = 0; v.vy = 0;
    const rudeLines = [
      'Hey! This is CBD, not a parking lot! Pay $80 clamp fee or your car gets towed!',
      'I don\'t care who you know! Pay $80 right now or the Tow Truck takes this!',
      'Illegal parking! $80 clamp removal fee — argue and watch it get impounded!'
    ];
    const line = rudeLines[Math.floor(Math.random() * rudeLines.length)];
    if (typeof notify === 'function') notify(`🚧 CITY COUNCIL: "${line}"`, '#facc15', 5.5);

    const towTimer = setTimeout(() => {
      if (!v._clamped || v.wreck) return;
      // Spawn Tow Truck & impound the car!
      if (typeof spawnVeh === 'function') {
        const tow = spawnVeh('truck', v.x - 140, v.y - 60, 0, '#facc15');
        if (tow) tow.ai = { mode: 'cruise', vmax: 160 };
      }
      if (G.PLAYER && G.PLAYER.vehicle === v && typeof exitVehicle === 'function') exitVehicle(G.PLAYER, true);
      v.x = -9999; v.y = -9999; v.remove = true;
      v._clamped = false;
      if (typeof notify === 'function') notify('🚛 TOW TRUCK IMPounded your illegally parked car!', '#ff3b5c', 5);
    }, 15000);

    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top"><div class="fch-g6-brand">🚧 HARARE CITY COUNCIL — CLAMPED</div></div>
      <div class="card" style="border-color:#facc15;margin-bottom:12px">
        <div class="t"><span>Wheel Clamp Applied</span><span class="pill y">$80 FINE</span></div>
        <div class="d">"${line}"<br><br>Pay within 15 seconds or a Tow Truck will impound your vehicle!</div>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn good" data-a="pay_clamp">💵 Pay $80 & Remove Clamp</button>
        <button class="btn" data-a="refuse_clamp" style="border-color:#ff5e7e;color:#ff9eb5">🤬 Refuse (Tow Truck Incoming)</button>
      </div>
    `, {
      act(a) {
        if (a === 'pay_clamp') {
          if ((G.PS?.money || 0) < 80) { notify('Not enough cash ($80)! Tow truck coming!', '#ff5a5a', 3); return; }
          G.PS.money -= 80;
          v._clamped = false;
          clearTimeout(towTimer);
          G.closePanel();
          notify('🔓 Clamp removed! Drive away before they catch you again.', '#3ef0a8', 3.5);
        } else {
          G.closePanel();
          notify('🚛 City Council called the Tow Truck!', '#ff9f43', 3.5);
        }
      }
    });
    const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
  }

  // Board / Exit Kombi [B]
  window.addEventListener('keydown', e => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    if (e.key && e.key.toLowerCase() === 'b' && !G.PLAYER.vehicle) {
      if (ridingKombi) {
        ridingKombi = null;
        notify('🚐 Dropped off from Kombi!', '#3ef0a8', 2.5);
        return;
      }
      const P = G.PLAYER;
      const near = kombis.find(k => k.v && !k.v.wreck && Math.hypot(k.v.x - P.x, k.v.y - P.y) < 75);
      if (near) {
        if ((G.PS?.money || 0) < 2) return notify('Kombi fare is $2!', '#ff5a5a', 2);
        G.PS.money -= 2;
        ridingKombi = near;
        notify('🚐 Boarded Kombi ($2 fare)! Press [B] anytime to drop off.', '#facc15', 3.5);
      }
    }
  });

  // Main 450ms simulation loop
  setInterval(() => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    const P = G.PLAYER;

    // Radio HUD Pill
    const inCar = P.vehicle && !P.vehicle.sp?.bike;
    if (inCar && typeof window.__fchGetStation === 'function') {
      radioPill.textContent = `📻 ${window.__fchGetStation()} · [T] Switch`;
      radioPill.style.display = 'block';
    } else {
      radioPill.style.display = 'none';
    }

    // Keep clamped vehicle immobilized
    if (P.vehicle && P.vehicle._clamped) {
      P.vehicle.vx = 0; P.vehicle.vy = 0;
    }

    // Riding Kombi sync
    if (ridingKombi) {
      if (!ridingKombi.v || ridingKombi.v.wreck) ridingKombi = null;
      else {
        P.x = ridingKombi.v.x; P.y = ridingKombi.v.y; P.vx = 0; P.vy = 0;
        if (G.cam) { G.cam.x = P.x; G.cam.y = P.y; }
      }
    }

    // Spawn extra Teslas around Harare CBD & Borrowdale once ready
    if (!teslasSpawned && typeof spawnVeh === 'function') {
      teslasSpawned = true;
      for (let i = 0; i < 4; i++) {
        const tv = spawnVeh('tesla', P.x + (Math.random() - 0.5) * 480, P.y + (Math.random() - 0.5) * 480, Math.random() * Math.PI * 2, '#f8fafc');
        if (tv) tv.parked = i % 2 === 0;
      }
    }

    const district = typeof placeName === 'function' ? placeName(P.x, P.y) : '';
    const isForestZone = /Forest|Woods|Bush|Hills/i.test(district);
    const isHighDensityOrCBD = /Harare|Mbare|Highfield|Kuwadzana|CBD|Market|Chitungwiza|Avondale|Warren/i.test(district);

    // Maintain Kombis on urban/suburb roads ONLY (never in forests!)
    for (let i = kombis.length - 1; i >= 0; i--) {
      const k = kombis[i];
      if (!k.v || k.v.wreck || k.v.remove || Math.hypot(k.v.x - P.x, k.v.y - P.y) > 950) {
        if (k.hwindi) { k.hwindi.keep = false; k.hwindi.remove = true; }
        kombis.splice(i, 1);
      }
    }
    const targetKombis = isForestZone ? 0 : (isHighDensityOrCBD ? 6 : 2);
    if (kombis.length < targetKombis) {
      const nk = spawnKombiNear(P);
      if (nk) kombis.push(nk);
    }

    // Update Kombis: keep on road lanes, organic conductor/passenger hails & drops (no scripted loops)
    let nearKombiBoard = null;
    const nowMs = Date.now();
    for (const k of kombis) {
      const v = k.v;
      if (!v || v.wreck) continue;
      if (!v.ai || v.ai.mode === 'physics') {
        const r = typeof window.findRejoin === 'function' ? window.findRejoin(v) : null;
        if (r) v.ai = { mode: 'rejoin', rl: r.lane, rs: r.s, wait: 0, panic: false };
      }
      if (!ridingKombi && !P.vehicle && Math.hypot(v.x - P.x, v.y - P.y) < 75) nearKombiBoard = k;

      // Conductor hails nearby pedestrians organically (gender-appropriate)
      if (k.hwindi && !k.hwindi.dead && !k.fallen && nowMs > k.callCd && typeof window.say === 'function') {
        const ped = (G.PEDS || []).find(p => p && !p.dead && !p.isPlayer && !p.isRemotePlayer && !p._isHwindi && !p._isCouncil && !p.vehicle && !p.hidden && Math.hypot(p.x - v.x, p.y - v.y) < 75);
        if (ped) {
          k.callCd = nowMs + 9000 + Math.random() * 12000;
          const isFem = !!ped.dress;
          const callLine = Math.random() < 0.35 ? 'Town here?' : (isFem ? 'Dhorobha here masister?' : 'Dhorobha here mkoma?');
          window.say(k.hwindi, callLine, 2.6);
          if (Math.random() < 0.4) {
            setTimeout(() => {
              if (ped.dead || v.wreck) return;
              window.say(ped, 'Yes, going to town!', 2.2);
              if (v.ai) v.ai.v = Math.min(v.ai.v || 0, 8);
              setTimeout(() => {
                if (ped.dead || v.wreck) return;
                ped.hidden = true; ped.x = -99999; ped.y = -99999;
                k.passengers.push(ped);
                k.dropT = nowMs + 7000 + Math.random() * 10000;
              }, 1100);
            }, 900);
          }
        }
      }

      // Organic passenger drop-off & fare banter
      if (k.passengers.length > 0 && k.dropT > 0 && nowMs > k.dropT && !k.dropping) {
        k.dropping = true;
        const pOut = k.passengers.shift();
        const dropMsg = ['Ndasvika', 'Ndindzikiseiwo', 'Ndakusara'][Math.floor(Math.random() * 3)];
        const hwMsg = Math.random() < 0.5 ? 'Vadzikiseiwo!' : 'Vasiyewo!';
        if (typeof window.say === 'function') window.say(v, dropMsg, 2.4);
        setTimeout(() => {
          if (k.hwindi && !k.hwindi.dead && typeof window.say === 'function') window.say(k.hwindi, hwMsg, 2.2);
        }, 900);
        setTimeout(() => {
          k.dropping = false;
          k.dropT = k.passengers.length ? Date.now() + 8000 : 0;
          if (!v.wreck) {
            if (v.ai) v.ai.v = Math.min(v.ai.v || 0, 5);
            if (pOut && !pOut.dead) {
              pOut.x = v.x + Math.cos(v.a + Math.PI / 2) * 18;
              pOut.y = v.y + Math.sin(v.a + Math.PI / 2) * 18;
              pOut.hidden = false; pOut.state = 'walk'; pOut.moving = 1;
            }
            // Cop ambush only happens when a cop spots an illegal roadside drop!
            const nearCop = (G.PEDS || []).find(c => c && !c.dead && (c.kind === 'police' || c.kind === 'swat') && Math.hypot(c.x - v.x, c.y - v.y) < 160);
            if (nearCop && Math.random() < 0.55) triggerKombiAmbush(k, P);
          }
        }, 2800);
      } else if (k.passengers.length > 0 && Math.random() < 0.015 && typeof window.say === 'function') {
        const banter = ['Ndipeiwo change yangu', 'Give me my change', 'Conductor your money is torn'][Math.floor(Math.random() * 3)];
        window.say(v, banter, 2.4);
        setTimeout(() => { if (k.hwindi && !k.hwindi.dead) window.say(k.hwindi, 'Okay', 1.8); }, 1100);
      }
    }

    if (ridingKombi) {
      kombiPrompt.innerHTML = '🚐 Riding Kombi ($2) · Press <b>[B]</b> to Drop Off';
      kombiPrompt.style.display = 'block';
    } else if (nearKombiBoard) {
      kombiPrompt.innerHTML = '🚐 <b>[B]</b> Board Kombi ($2 Cheap Transport)';
      kombiPrompt.style.display = 'block';
    } else {
      kombiPrompt.style.display = 'none';
    }

    // Maintain 4 City Council ("Kanzuru") yellow-vest officers in CBD/Town
    for (let i = council.length - 1; i >= 0; i--) {
      if (!council[i] || council[i].dead || Math.hypot(council[i].x - P.x, council[i].y - P.y) > 750) council.splice(i, 1);
    }
    if (isHighDensityOrCBD && council.length < 4) {
      const nc = spawnCouncilNear(P);
      if (nc) council.push(nc);
    }

    // Track ONLY the player's own car for Kanzuru clamping & fine notifications (never notify for other NPC cars!)
    if (P.vehicle) window.__fchLastCar = P.vehicle;
    const parkCar = P.vehicle || window.__fchLastCar;
    if (parkCar && !parkCar.remove && !parkCar._clamped && isHighDensityOrCBD && !parkCar._isKombi) {
      const spd = Math.hypot(parkCar.vx || 0, parkCar.vy || 0);
      if (spd < 8) {
        clampCheckT += 0.45;
        if (clampCheckT >= 5.5) {
          clampCheckT = 0;
          const nearKanzuru = council.find(c => c && !c.dead && Math.hypot(c.x - parkCar.x, c.y - parkCar.y) < 280);
          if (nearKanzuru) {
            nearKanzuru.x = parkCar.x + 24; nearKanzuru.y = parkCar.y + 18;
            clampVehicle(parkCar, nearKanzuru, G);
          }
        }
      } else {
        clampCheckT = 0;
      }
    } else {
      clampCheckT = 0;
    }
  }, 450);

  // Smooth 60fps Kombi Conductor (glued directly behind the kombi!) — no floating labels over Kombis or Kanzuru
  function glueKombiConductors() {
    requestAnimationFrame(glueKombiConductors);
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready) return;
    const P = G.PLAYER;
    if (ridingKombi && ridingKombi.v && !ridingKombi.v.wreck && P) {
      P.x = ridingKombi.v.x; P.y = ridingKombi.v.y; P.vx = 0; P.vy = 0; P.a = ridingKombi.v.a;
    }
    for (const k of kombis) {
      if (!k.v || k.v.wreck) continue;
      if (k.hwindi && !k.hwindi.dead && !k.fallen) {
        const backDist = (k.v.hl || 18) + 6;
        k.hwindi.x = k.v.x - Math.cos(k.v.a) * backDist;
        k.hwindi.y = k.v.y - Math.sin(k.v.a) * backDist;
        k.hwindi.a = k.v.a;
        k.hwindi.vx = 0; k.hwindi.vy = 0; k.hwindi.moving = 0;
      }
    }
  }
  requestAnimationFrame(glueKombiConductors);
})();
