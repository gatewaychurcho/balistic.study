// Free City Hustler — Instant Live Voice Conversations with Real Human Voices & Autonomous NPCs
// Press F (or V, or controller X/□) near any NPC to speak immediately.
// Uses Super Dialogue Audio Pack v1 human voice clips + Gemini Neural Male/Female Voices.
(function () {
  const TALK_R = 66;
  let nearest = null;
  let activeNpc = null;
  let listening = false;
  let recog = null;
  let currentAudio = null;

  const MALE_NAMES = ['Tatenda', 'Tinashe', 'Farai', 'Simba', 'Blessing', 'Munyaradzi', 'Tapiwa', 'Kudzi', 'Takudzwa', 'Panashe'];
  const FEMALE_NAMES = ['Chipo', 'Rumbidzai', 'Nyasha', 'Rutendo', 'Tariro', 'Vimbai', 'Anesu', 'Chiedza', 'Tendai', 'Rudo'];

  const MALE_VOICES = { gang: 'Fenrir', thug: 'Fenrir', dealer: 'Puck', police: 'Charon', corrupt_cop: 'Orus', statehouse: 'Charon', military: 'Charon', homeless: 'Orus', civ: ['Puck', 'Orus'] };
  const FEMALE_VOICES = { gang: 'Leda', thug: 'Leda', sexworker: 'Aoede', dealer: 'Leda', police: 'Kore', statehouse: 'Kore', medic: 'Kore', civ: ['Aoede', 'Zephyr'] };

  const PERSONALITIES = {
    civ: [
      'friendly neighborhood local who likes chatting and helping people with whatever they want',
      'easygoing small-town regular who knows everyone around the block',
      'curious commuter heading to work, happy to answer questions if they have time',
      'quiet local minding their own business unless they get to know you',
      'chatty local who recognizes faces around town and likes taking selfies',
      'tired worker in a hurry, a bit blunt but honest'
    ],
    gang: ['cold-blooded syndicate enforcer', 'cocky block soldier who respects cash and muscle'],
    thug: ['aggressive street thug looking for trouble or easy cash'],
    dealer: ['cautious street dealer moving product in the alleys, always watching for cops'],
    sexworker: ['bold nightlife hustler working the corner, flirty and sexy, romantic & smart'],
    homeless: ['desperate street survivor who sees everything happening in the city'],
    corrupt_cop: ['crooked Harare cop who happily takes a $40 bribe instead of arresting you'],
    police: ['strict patrol officer keeping an eye on crime'],
    medic: ['busy paramedic responding to street emergencies'],
    statehouse: ['elite Borrowdale Presidential Guard protecting the President'],
    military: ['heavily armed Zimbabwe National Army soldier guarding the base']
  };

  function npcRole(p) {
    if (p._streetRole) return p._streetRole;
    if (p.stateHouseGuard) return 'statehouse';
    if (p.kind === 'army') return 'military';
    if (p.kind === 'police' || p.kind === 'swat') return (Math.abs(p.id | 0) % 3 === 0) ? 'corrupt_cop' : 'police';
    if (p.kind === 'wolves' || p.kind === 'serpents' || p.kind === 'ravens') return 'gang';
    return 'civ';
  }

  function ensureLife(p) {
    if (p._life) { p._life.role = npcRole(p); return p._life; }
    const id = Math.abs(p.id | 0);
    const role = npcRole(p);
    const isFemale = role === 'sexworker' || role === 'medic' || !!(p.dress) || (role === 'civ' && id % 2 === 1);
    const gender = isFemale ? 'f' : 'm';
    const names = isFemale ? FEMALE_NAMES : MALE_NAMES;
    const baseName = names[id % names.length];

    let fullName = baseName;
    if (role === 'statehouse') fullName = `Guard ${baseName}`;
    else if (role === 'military') fullName = `Soldier ${baseName}`;
    else if (role === 'corrupt_cop' || role === 'police') fullName = `Officer ${baseName}`;
    else if (role === 'dealer') fullName = `${baseName} (Dealer)`;
    else if (role === 'sexworker') fullName = `${baseName} (Nightlife)`;
    else if (role === 'thug') fullName = `${baseName} (Thug)`;
    else if (role === 'homeless') fullName = `Old ${baseName}`;
    else if (role === 'medic') fullName = `Paramedic ${baseName}`;
    else if (p.kind === 'wolves') fullName = `${baseName} (Harare Syndicate)`;
    else if (p.kind === 'serpents') fullName = `${baseName} (Bulawayo Cobras)`;
    else if (p.kind === 'ravens') fullName = `${baseName} (Mutare Highlanders)`;

    const vPool = isFemale ? FEMALE_VOICES : MALE_VOICES;
    const vChoice = Array.isArray(vPool[role]) ? vPool[role][id % vPool[role].length] : (vPool[role] || (isFemale ? 'Aoede' : 'Puck'));
    const pPool = PERSONALITIES[role] || PERSONALITIES.civ;

    const loc = typeof window.placeName === 'function' ? String(window.placeName(p.x, p.y) || '') : 'Harare';
    const inWoodsOrRural = /Forest|Woods|Bush|Countryside|Outskirts|Hills|Farm/i.test(loc);
    const MOODS = ['happy', 'chill', 'excited', 'tired', 'hopeful', 'stressed', 'friendly', 'curious'];
    const DAY_EVENTS = inWoodsOrRural ? [
      'gathering firewood and wild herbs in the trees',
      'checking the trails before dusk',
      'enjoying the quiet air away from the city',
      'scouting timber and fresh water springs',
      'heading back toward the homestead'
    ] : [
      'just got paid a bonus at work',
      'had a good lunch with friends',
      'is planning a weekend braai with family',
      'just finished a shift in town',
      'is thinking about starting a small business',
      'is enjoying the breeze today'
    ];
    const JOBS = inWoodsOrRural
      ? ['Forester', 'Botanist', 'Farmer', 'Herbalist', 'Trail Guide', 'Woodworker']
      : ['Shopkeeper', 'Accountant', 'Mechanic', 'Nurse', 'Teacher', 'Driver', 'Chef', 'Freelancer'];
    const HOMES = inWoodsOrRural
      ? ['Ruwa Outskirts', 'Domboshawa', 'Mazowe Valley', 'Mukuvisi Woods']
      : ['Avondale', 'Mbare', 'Borrowdale', 'Highfield', 'Kuwadzana', 'Warren Park'];

    p._life = {
      name: fullName,
      gender,
      role,
      npcClass: (role === 'statehouse' || role === 'president') ? 'Wealthy' : (role === 'homeless' ? 'Broke' : id % 5 === 0 ? 'Rich' : 'Street'),
      voiceName: vChoice,
      personality: pPool[id % pPool.length],
      mood: MOODS[id % MOODS.length],
      dayEvent: DAY_EVENTS[(id * 3) % DAY_EVENTS.length],
      job: JOBS[id % JOBS.length],
      home: HOMES[(id * 5) % HOMES.length],
      routine: p._routine || 'going about their day',
      memory: { affinity: 0, rel: 'stranger', notes: [] },
      history: []
    };
    return p._life;
  }
  window.__ensureNpcLife = ensureLife;

  function playAudioUrl(url) {
    if (!url) return;
    try {
      if (currentAudio) { currentAudio.pause(); currentAudio = null; }
      const a = new Audio(url);
      a.volume = 1.0;
      currentAudio = a;
      a.play().catch(() => {});
    } catch {}
  }

  /* ── Minimal Live Voice HUD ──────────────────────────── */
  const style = document.createElement('style');
  style.textContent = `
    #npc-prompt {
      position: fixed; left: 50%; bottom: 108px; transform: translateX(-50%);
      background: rgba(10, 13, 22, 0.88); color: #f3f6fb;
      border: 1px solid rgba(56, 232, 255, 0.55); border-radius: 999px;
      padding: 6px 15px; font-size: 12.5px; font-weight: 700; letter-spacing: .5px;
      pointer-events: auto; cursor: pointer; z-index: 40; display: none;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.55);
    }
    #npc-prompt b { color: #38e8ff; margin-right: 5px; }
    #npc-voice-hud {
      position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%);
      width: min(540px, 92vw); background: rgba(10, 13, 22, 0.92);
      border: 1px solid rgba(255, 94, 126, 0.45); border-radius: 14px;
      padding: 12px 16px; color: #f3f6fb; z-index: 50; display: none;
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.72);
      pointer-events: auto; font-family: 'Segoe UI', Arial, sans-serif;
    }
    #npc-voice-hud .hdr { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 5px; }
    #npc-voice-hud .who { font-weight: 800; font-size: 13.5px; color: #ff5e7e; letter-spacing: .6px; text-transform: uppercase; }
    #npc-voice-hud .badge { font-size: 10.5px; padding: 2px 8px; border-radius: 99px; background: rgba(56, 232, 255, 0.14); color: #38e8ff; font-weight: 700; }
    #npc-voice-hud .badge.live { background: #38e8ff; color: #07131a; animation: pulseVoice 1s infinite; }
    #npc-voice-hud .you { font-size: 12px; color: #a6b4cc; margin-bottom: 4px; min-height: 16px; }
    #npc-voice-hud .reply { font-size: 14px; line-height: 1.42; color: #ffffff; min-height: 20px; }
    #npc-voice-hud .actbar { margin-top: 8px; display: flex; gap: 8px; flex-wrap: wrap; }
    #npc-voice-hud .hint { margin-top: 7px; font-size: 11px; color: #7b8aa3; display: flex; justify-content: space-between; }
    @keyframes pulseVoice { 0%, 100% { opacity: 1; } 50% { opacity: 0.55; } }
  `;
  document.head.appendChild(style);

  const promptEl = document.createElement('div');
  promptEl.id = 'npc-prompt';
  promptEl.onclick = () => { if (nearest) startInstantVoice(nearest); };
  document.body.appendChild(promptEl);

  const hudEl = document.createElement('div');
  hudEl.id = 'npc-voice-hud';
  hudEl.innerHTML = `
    <div class="hdr">
      <span class="who" id="npc-vh-name"></span>
      <span class="badge" id="npc-vh-state">Voice</span>
    </div>
    <div class="you" id="npc-vh-you"></div>
    <div class="reply" id="npc-vh-reply"></div>
    <div class="actbar" id="npc-vh-acts"></div>
    <form id="npc-vh-form" style="display:flex;gap:6px;margin-top:8px">
      <input id="npc-vh-input" type="text" maxlength="180" placeholder="Type a message or press [F] to speak…" style="flex:1;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);border-radius:8px;padding:6px 10px;color:#fff;font-size:12.5px;outline:none" />
      <button type="submit" class="btn small good" style="padding:5px 12px">Send</button>
    </form>
    <div class="hint">
      <span><b>[F]</b> Speak · <b>[G]</b> Grab & Rob</span>
      <span style="cursor:pointer;color:#ff5e7e" id="npc-vh-close">[Esc] Walk away</span>
    </div>
  `;
  document.body.appendChild(hudEl);

  window.addEventListener('keydown', e => {
    const ae = document.activeElement;
    if (activeNpc) {
      if (e.key === 'Escape') { closeTalk(); e.stopImmediatePropagation(); return; }
      const tin = document.getElementById('npc-text-in');
      if (tin && ae !== tin && e.key.length === 1 && !e.ctrlKey && !e.metaKey) tin.focus();
      if (ae && (ae.id === 'npc-text-in' || ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) {
        e.stopImmediatePropagation();
      } else if (e.key.toLowerCase() !== 'f') {
        e.stopImmediatePropagation();
      }
      return;
    }
    if (ae && (ae.id === 'npc-text-in' || ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) {
      if (e.key === 'Escape') { ae.blur(); return; }
      e.stopImmediatePropagation();
    }
  }, true);

  function closeTalk() {
    activeNpc = null;
    hudEl.style.display = 'none';
    if (recog && listening) { try { recog.stop(); } catch {} }
    listening = false;
  }
  document.getElementById('npc-vh-close').onclick = closeTalk;
  document.getElementById('npc-vh-form').onsubmit = e => {
    e.preventDefault();
    const inp = document.getElementById('npc-vh-input');
    const txt = inp ? inp.value.trim() : '';
    if (!txt || !activeNpc) return;
    inp.value = '';
    sendVoiceToNpc(activeNpc, txt);
  };

  function applyNpcDecision(p, data) {
    const G = window.__G;
    if (!G || !p || p.dead) return;
    const act = data.action || (data.hostile ? 'attack' : data.panic ? 'flee' : 'none');
    const actsEl = document.getElementById('npc-vh-acts');
    actsEl.innerHTML = '';

    if (act === 'attack') {
      p.target = G.PLAYER; p.state = 'attack';
      if ((p.stateHouseGuard || p.kind === 'police' || p.kind === 'swat' || p.kind === 'army') && typeof addHeat === 'function') {
        addHeat(G.WANTED && G.WANTED.level < 1 ? 7 : 2.5, true);
      }
      setTimeout(() => { if (activeNpc === p) closeTalk(); }, 1800);
    } else if (act === 'flee' || act === 'hands_up') {
      if (act === 'hands_up' && !p._robbed && G.PS) {
        p._robbed = true;
        const cash = 20 + Math.floor(Math.random() * 55);
        G.PS.money = (G.PS.money || 0) + cash;
        if (typeof notify === 'function') notify(`💵 Robbed $${cash} without killing!`, '#3ef0a8', 4);
      }
      p.panic = 10; p.fleeT = 10;
      setTimeout(() => { if (activeNpc === p) closeTalk(); }, 2000);
    } else if (act === 'call_cops') {
      if (window.__reportWitnessCrime) window.__reportWitnessCrime(p, 'street disturbance');
    } else if (act === 'give_cash') {
      if (G.PS) {
        const amt = 10 + Math.floor(Math.random() * 26);
        G.PS.money = (G.PS.money || 0) + amt;
        if (typeof notify === 'function') notify(`💵 +$${amt} from ${ensureLife(p).name}`, '#3ef0a8', 4);
      }
    } else if (act === 'ask_bribe') {
      const b = document.createElement('button');
      b.className = 'btn small good';
      b.textContent = '💵 Pay $40 Bribe (Clear Heat)';
      b.onclick = () => {
        if (G.PS && G.PS.money >= 40) {
          G.PS.money -= 40;
          if (G.WANTED) { G.WANTED.level = 0; G.WANTED.heat = 0; }
          if (typeof notify === 'function') notify('🚓 Officer took your $40 bribe — wanted cleared!', '#3ef0a8', 4);
          closeTalk();
        } else if (typeof notify === 'function') notify('Not enough cash ($40 needed)', '#ff5a5a', 3);
      };
      actsEl.appendChild(b);
    } else if (act === 'give_job' || act === 'ask_ride') {
      const pay = act === 'give_job' ? 140 : 75;
      const b = document.createElement('button');
      b.className = 'btn small good';
      b.textContent = act === 'give_job' ? `📦 Accept Street Job (+$${pay})` : `🚗 Give Ride (+$${pay})`;
      b.onclick = () => {
        if (window.__startStreetJob) window.__startStreetJob(p, act, pay);
        closeTalk();
      };
      actsEl.appendChild(b);
    } else if (act === 'follow' || act === 'ally_help') {
      p.followPlayer = true; p.target = G.PLAYER; p.idleT = 0;
      if (typeof notify === 'function') notify(`🤝 ${ensureLife(p).name} is backing you up!`, '#3ef0a8', 3.5);
    } else if (act === 'date_yes') {
      const life = ensureLife(p);
      life.memory.rel = 'partner';
      p.followPlayer = true;
      if (typeof notify === 'function') notify(`❤️ ${life.name} is now your partner!`, '#ff69b4', 4);
    } else if (act === 'jealous_fight') {
      if (typeof spawnPed === 'function') {
        const rival = spawnPed(p.x + 70, p.y + 40, 'civ');
        rival.target = G.PLAYER; rival.state = 'attack'; rival.hp = 120;
        if (typeof notify === 'function') notify('😡 Jealous partner showed up looking for a fight!', '#ff5a5a', 4);
      }
    } else if (act === 'walk_away') {
      p.idleT = 0; p.moving = 1;
      setTimeout(() => { if (activeNpc === p) closeTalk(); }, 1800);
    }
  }

  async function sendVoiceToNpc(p, spokenText) {
    if (!p || p.dead) return;
    const G = window.__G;
    const life = ensureLife(p);
    const stateEl = document.getElementById('npc-vh-state');
    const youEl = document.getElementById('npc-vh-you');
    const replyEl = document.getElementById('npc-vh-reply');

    youEl.textContent = `You: "${spokenText}"`;
    stateEl.classList.remove('live');
    stateEl.textContent = life.gender === 'f' ? '👩' : '👨';

    const P = G && G.PLAYER;
    const hr = G && G.ENV ? G.ENV.time : 12;
    const hh = String(Math.floor(hr)).padStart(2, '0');
    const mm = String(Math.floor((hr % 1) * 60)).padStart(2, '0');
    const district = (typeof placeName === 'function' && P) ? placeName(P.x, P.y) : 'Harare';
    const playerArmed = !!(P && G.PS && G.PS.cur && G.PS.cur !== 'fists');

    const playerCash = (G && G.PS && G.PS.money) || 0;
    const playerClass = playerCash >= 100000 ? 'Wealthy' : playerCash >= 15000 ? 'Rich' : playerCash >= 1500 ? 'Hustler' : 'Broke';
    const playerGender = localStorage.getItem('fch_gender') || 'm';

    // Detect if a Favour / Job panel is open for this NPC so dialogue matches 100%
    let activeFavor = '';
    const pnl = document.getElementById('panel');
    if (pnl && pnl.classList.contains('open') && /FAVOUR|HELP/i.test(pnl.textContent || '')) {
      const lines = (pnl.innerText || '').split('\n').map(s => s.trim()).filter(Boolean);
      const quote = lines.find(l => l.startsWith('“') || l.startsWith('"'));
      if (quote) activeFavor = quote.replace(/^[“"]|[”"]$/g, '');
      const giver = lines[2];
      if (giver && giver.length < 30 && !/Pays|Could|SURE/i.test(giver)) {
        life.name = giver;
        const whoEl = document.getElementById('npc-vh-who');
        if (whoEl) whoEl.textContent = life.name;
      }
    }

    try {
      const res = await fetch('/api/npc-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npcName: life.name,
          gender: life.gender,
          role: life.role,
          npcClass: life.npcClass || 'Street',
          personality: life.personality,
          mood: life.mood,
          dayEvent: life.dayEvent,
          job: life.job,
          home: life.home,
          routine: life.routine,
          district,
          timeOfDay: `${hh}:${mm}`,
          weather: (G && G.ENV && G.ENV.rain > 0.2) ? 'raining' : 'clear',
          wanted: G && G.WANTED ? G.WANTED.level : 0,
          playerArmed,
          inVehicle: !!(P && P.vehicle),
          playerCash,
          playerGender,
          playerClass,
          memory: life.memory,
          history: life.history,
          voiceName: life.voiceName,
          activeFavor,
          playerText: spokenText
        })
      });
      const data = await res.json();
      const reply = data.text || '...';
      if (data.affinityDelta) {
        life.memory.affinity = Math.max(-100, Math.min(100, (life.memory.affinity || 0) + data.affinityDelta));
        if (life.memory.affinity >= 45 && life.memory.rel !== 'partner') life.memory.rel = 'friend';
        else if (life.memory.affinity <= -25) life.memory.rel = 'enemy';
      }
      if (data.memoryNote) {
        life.memory.notes.push(data.memoryNote);
        if (life.memory.notes.length > 6) life.memory.notes.shift();
      }
      life.history.push({ who: 'Player', text: spokenText }, { who: life.name, text: reply });
      if (life.history.length > 8) life.history.splice(0, life.history.length - 8);

      stateEl.textContent = `${life.gender === 'f' ? '👩' : '👨'} ${data.mood || 'live'}`;
      replyEl.textContent = `"${reply}"`;
      p._bubble = reply.slice(0, 56);
      p._bubbleT = Date.now() + 5500;
      applyNpcDecision(p, data);
    } catch {
      replyEl.textContent = '"Hey, I\'m a bit busy right now — catch you later."';
    }
  }

  function startInstantVoice(p) {
    if (!p || p.dead) return;
    const G = window.__G;
    if (G && G.PLAYER) p.a = Math.atan2(G.PLAYER.y - p.y, G.PLAYER.x - p.x);
    activeNpc = p;
    p.moving = 0;
    p.idleT = 20;
    const life = ensureLife(p);

    document.getElementById('npc-vh-name').textContent = life.name;
    document.getElementById('npc-vh-reply').textContent = '';
    document.getElementById('npc-vh-acts').innerHTML = '';
    hudEl.style.display = 'block';
    promptEl.style.display = 'none';
    const tin = document.getElementById('npc-text-in');
    if (tin) { tin.value = ''; setTimeout(() => tin.focus(), 10); }

    const stateEl = document.getElementById('npc-vh-state');
    const youEl = document.getElementById('npc-vh-you');

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      const typed = prompt(`Say something to ${life.name}:`);
      if (typed && typed.trim()) sendVoiceToNpc(p, typed.trim());
      return;
    }

    if (listening && recog) { try { recog.stop(); } catch {} return; }

    recog = new SR();
    recog.lang = 'en-US';
    recog.interimResults = true;
    recog.maxAlternatives = 1;
    listening = true;
    stateEl.classList.add('live');
    stateEl.textContent = '🎙️ Speak';
    youEl.textContent = 'Speak into your mic…';

    let finalTxt = '';
    let lastTranscript = '';
    recog.onresult = ev => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finalTxt += t + ' ';
        else interim += t;
      }
      const shown = (finalTxt + interim).trim();
      if (shown) {
        lastTranscript = shown;
        youEl.textContent = `You: "${shown}"`;
      }
    };
    recog.onerror = ev => {
      listening = false;
      stateEl.classList.remove('live');
      stateEl.textContent = 'Click to type';
      youEl.textContent = `Mic (${ev && ev.error ? ev.error : 'blocked'}) — click here to type`;
      youEl.style.cursor = 'pointer';
      youEl.onclick = () => {
        const typed = prompt(`Say something to ${life.name}:`);
        if (typed && typed.trim()) sendVoiceToNpc(p, typed.trim());
      };
    };
    recog.onend = () => {
      listening = false;
      stateEl.classList.remove('live');
      const spoken = (finalTxt.trim() || lastTranscript).trim();
      if (spoken) sendVoiceToNpc(p, spoken);
      else stateEl.textContent = 'Press [F]';
    };
    recog.start();
  }

  addEventListener('keydown', e => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (activeNpc) {
      if (e.key === 'Escape') { closeTalk(); return; }
      if (e.key === 'f' || e.key === 'F' || e.key === 'v' || e.key === 'V') { e.preventDefault(); startInstantVoice(activeNpc); return; }
      if ((e.key === 'g' || e.key === 'G') && window.__robNpcNonLethal) { e.preventDefault(); window.__robNpcNonLethal(activeNpc); closeTalk(); return; }
      return;
    }
    if ((e.key === 'f' || e.key === 'F' || e.key === 'v' || e.key === 'V') && nearest) { e.preventDefault(); startInstantVoice(nearest); }
    if ((e.key === 'g' || e.key === 'G') && nearest && window.__robNpcNonLethal) { e.preventDefault(); window.__robNpcNonLethal(nearest); }
  });

  setInterval(() => {
    const G = window.__G;
    if (!G || !G.GAME || !G.GAME.ready || !G.PLAYER || G.PLAYER.state === 'dead' || G.PLAYER.vehicle) {
      nearest = null; promptEl.style.display = 'none';
      if (activeNpc) closeTalk();
      return;
    }
    const P = G.PLAYER;
    for (const c of G.PEDS) {
      if (c && c.followPlayer && !c.dead && c.state !== 'attack') {
        const d = Math.hypot(c.x - P.x, c.y - P.y);
        if (d > 80) { c.a = Math.atan2(P.y - c.y, P.x - c.x); c.x += Math.cos(c.a) * 18; c.y += Math.sin(c.a) * 18; }
      }
    }
    if (activeNpc) {
      activeNpc.moving = 0; activeNpc.idleT = 20;
      activeNpc.a = Math.atan2(P.y - activeNpc.y, P.x - activeNpc.x);
      if (activeNpc.dead || Math.hypot(activeNpc.x - P.x, activeNpc.y - P.y) > 170) closeTalk();
      return;
    }
    let best = null, bd = TALK_R * TALK_R;
    let remotePlayerNear = false;
    const allPeds = (G.PEDS || []).concat((G.INT && G.INT.cur && G.INT.cur.peds) || []);
    for (const c of allPeds) {
      if (!c || c.isPlayer || c.dead || c.state === 'dead' || c.vehicle || c.state === 'attack') continue;
      const d = (c.x - P.x) ** 2 + (c.y - P.y) ** 2;
      if (c.isRemotePlayer) { if (d < 95 * 95) remotePlayerNear = true; continue; }
      if (d < bd) { bd = d; best = c; }
    }
    nearest = remotePlayerNear ? null : best;
    if (nearest) {
      const key = typeof usingPad === 'function' && usingPad()
        ? (typeof padBrand === 'function' && padBrand() === 'ps' ? '□' : 'X') : 'F';
      promptEl.innerHTML = `<b>[${key}]</b> 🎙️ Talk to ${ensureLife(nearest).name} · <b>[G]</b> Rob`;
      promptEl.style.display = 'block';
    } else {
      promptEl.style.display = 'none';
    }
  }, 150);
})();
