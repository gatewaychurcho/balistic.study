// Free City Hustler — GTA Online Multiplayer:
// Unique Phone Numbers, Proximity Voice (450m), Long-Distance Phone Calls, SMS & GPS Location Sharing
(function () {
  const style = document.createElement('style');
  style.textContent = `
    #mp-box {
      position: fixed; left: 14px; bottom: 14px; width: min(350px, 90vw);
      background: rgba(8, 6, 18, 0.88); backdrop-filter: blur(14px) saturate(1.4);
      border: 1px solid rgba(0, 230, 255, 0.28); border-radius: 12px;
      padding: 8px 10px; color: #dde8f0; z-index: 45;
      font-size: 12px; font-family: 'Segoe UI', Arial, sans-serif;
      box-shadow: 0 8px 30px rgba(0,0,0,0.65); pointer-events: auto;
    }
    #mp-box.minimised { width: auto !important; padding: 5px 10px !important; border-radius: 99px !important; }
    #mp-box.minimised #mp-log, #mp-box.minimised #mp-form, #mp-box.minimised #mp-name-btn { display: none; }
    #mp-box.minimised #mp-hdr { margin-bottom: 0; gap: 6px; }
    #mp-hdr { display: flex; align-items: center; gap: 6px; margin-bottom: 6px; cursor: pointer; user-select: none; flex-wrap: nowrap; }
    #mp-status { font-weight: 800; color: #00e6ff; letter-spacing: .4px; font-size: 10.5px; text-transform: uppercase; white-space: nowrap; flex: 1 0 auto; }
    #mp-status .dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #00e6ff; margin-right: 5px; }
    #mp-status.offline .dot { background: #666; }
    .mp-pill { background: rgba(255,80,160,0.16); border: 1px solid rgba(255,80,160,0.45); color: #ff9ed8; border-radius: 20px; padding: 2px 7px; font-size: 10px; font-weight: 700; cursor: pointer; white-space: nowrap; }
    .mp-pill.live { background: #3ef0a8; border-color: #3ef0a8; color: #061a12; }
    #mp-log { max-height: 105px; overflow-y: auto; margin-bottom: 7px; line-height: 1.4; }
    #mp-log .sys { color: #ffc94d; font-style: italic; font-size: 11px; }
    #mp-log .msg .nm { color: #ff6ec7; font-weight: 700; }
    #mp-log .msg .me { color: #3ff2a8; font-weight: 700; }
    #mp-form { display: flex; gap: 6px; }
    #mp-input { flex: 1; background: rgba(255,255,255,0.07); border: 1px solid rgba(255,255,255,0.14); border-radius: 8px; padding: 5px 9px; color: #fff; font-size: 12px; outline: none; }
    #mp-send { background: linear-gradient(135deg, #ff3fa0, #ff7a3f); border: 0; border-radius: 8px; color: #fff; font-weight: 800; padding: 5px 12px; font-size: 11px; cursor: pointer; }
    #mp-call-bar {
      position: fixed; top: 18px; left: 50%; transform: translateX(-50%);
      background: rgba(10, 14, 24, 0.95); border: 1px solid #3ef0a8; border-radius: 14px;
      padding: 10px 16px; color: #fff; z-index: 80; display: none; align-items: center; gap: 10px;
      box-shadow: 0 14px 40px rgba(0,0,0,0.75); font-family: 'Segoe UI', Arial, sans-serif; font-size: 13px;
    }
  `;
  document.head.appendChild(style);

  let myPhone = localStorage.getItem('fch_phone');
  if (!myPhone || myPhone.startsWith('+263 77')) {
    myPhone = `+263 123 ${10000 + Math.floor(Math.random() * 89999)}`;
    localStorage.setItem('fch_phone', myPhone);
  }
  window.__FCH_MY_PHONE = myPhone;

  const box = document.createElement('div');
  box.id = 'mp-box';
  box.className = 'minimised';
  box.innerHTML = `
    <div id="mp-hdr">
      <span id="mp-status" class="offline"><span class="dot"></span>1</span>
      <button id="mp-mic-btn" class="mp-pill" title="Proximity Voice (450m)">🎙️</button>
      <button id="mp-name-btn" class="mp-pill">You</button>
      <span id="mp-toggle">▾</span>
    </div>
    <div id="mp-log"><div class="sys">Connected to Free City Online</div></div>
    <form id="mp-form">
      <input id="mp-input" type="text" maxlength="160" placeholder="Press T to chat…" autocomplete="off" />
      <button id="mp-send" type="submit">SEND</button>
    </form>
  `;
  document.body.appendChild(box);

  const callBar = document.createElement('div');
  callBar.id = 'mp-call-bar';
  document.body.appendChild(callBar);

  const logEl    = document.getElementById('mp-log');
  const statusEl = document.getElementById('mp-status');
  const inputEl  = document.getElementById('mp-input');
  const nameBtn  = document.getElementById('mp-name-btn');
  const micBtn   = document.getElementById('mp-mic-btn');
  const dirBtn   = document.getElementById('mp-dir-btn');
  const toggleEl = document.getElementById('mp-toggle');
  const roomSel  = document.getElementById('mp-room');

  let ws = null, myId = null;
  let myName = localStorage.getItem('fch_mp_name') || '';
  const peers = new Map();
  const peerPeds = new Map();
  const peerVehs = new Map();
  const rtcPeers = new Map();
  const audioEls = new Map();
  let localStream = null, micOn = false, activeCallPeer = null;
  let minimised = true;
  const ICE_CFG = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c])); }
  function addLine(html, cls) {
    const d = document.createElement('div');
    if (cls) d.className = cls;
    d.innerHTML = html; logEl.appendChild(d);
    while (logEl.children.length > 50) logEl.removeChild(logEl.firstChild);
    logEl.scrollTop = logEl.scrollHeight;
  }
  function setStatus(text, online) { statusEl.innerHTML = `<span class="dot"></span>${text}`; statusEl.className = online ? '' : 'offline'; }

  function getOrCreateRtc(peerId) {
    if (rtcPeers.has(peerId)) return rtcPeers.get(peerId);
    const pc = new RTCPeerConnection(ICE_CFG);
    if (localStream) for (const tr of localStream.getTracks()) pc.addTrack(tr, localStream);
    pc.onicecandidate = ev => { if (ev.candidate && ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'rtc-ice', to: peerId, candidate: ev.candidate })); };
    pc.ontrack = ev => {
      let a = audioEls.get(peerId);
      if (!a) { a = document.createElement('audio'); a.autoplay = true; audioEls.set(peerId, a); }
      a.srcObject = ev.streams[0];
    };
    rtcPeers.set(peerId, pc);
    return pc;
  }
  async function callPeerRtc(peerId) {
    const pc = getOrCreateRtc(peerId);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'rtc-offer', to: peerId, sdp: pc.localDescription }));
  }

  async function ensureMic() {
    if (localStream) return true;
    try {
      localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micOn = true; micBtn.classList.add('live'); micBtn.textContent = '🎙️ Live';
      return true;
    } catch {
      addLine('Mic permission denied.', 'sys');
      return false;
    }
  }

  micBtn.onclick = async e => {
    e.stopPropagation();
    if (!micOn) {
      if (await ensureMic()) {
        for (const [pid] of peers) callPeerRtc(pid).catch(() => {});
        addLine('Proximity voice ON (hear players within 450m).', 'sys');
      }
    } else {
      micOn = false;
      if (localStream) { for (const t of localStream.getTracks()) t.stop(); localStream = null; }
      micBtn.classList.remove('live'); micBtn.textContent = '🎙️ Prox';
      addLine('Proximity voice muted.', 'sys');
    }
  };

  function showCallBar(html) { callBar.innerHTML = html; callBar.style.display = 'flex'; }
  function hideCallBar() { callBar.style.display = 'none'; callBar.innerHTML = ''; }

  function openDirectory() {
    const G = window.__G;
    if (!G || !G.openPanel) return;
    const rows = Array.from(peers.values()).map(pl => `
      <div class="row">
        <div><b>${esc(pl.name || `Player ${pl.id}`)}</b><div class="muted" style="font-size:11.5px">📞 ${esc(pl.phone || '+263 77 ...')}</div></div>
        <div style="display:flex;gap:6px">
          <button class="btn small good" data-a="call" data-v="${pl.id}">📞 Call</button>
          <button class="btn small" data-a="sms" data-v="${pl.id}">💬 Text</button>
          <button class="btn small" data-a="loc" data-v="${pl.id}">📍 Send GPS</button>
        </div>
      </div>
    `).join('') || '<div class="muted">No other players in this lobby yet.</div>';

    G.openPanel(`
      <div class="fch-g6-palms"></div>
      <div class="fch-g6-top"><div class="fch-g6-brand">📞 PHONE & CONTACTS</div><button class="btn small" data-a="close">✕</button></div>
      <div class="card" style="margin-bottom:10px"><div class="t"><span>👤 My Number (Contact #1): ${esc(myName || 'You')}</span><span class="pill g">${esc(myPhone)}</span></div></div>
      <div style="max-height:52vh;overflow:auto">${rows}</div>
    `, {
      act(a, v) {
        if (a === 'close') { G.closePanel(); return; }
        const pid = Number(v);
        if (a === 'call') {
          ensureMic().then(ok => {
            if (ok && ws && ws.readyState === 1) {
              activeCallPeer = pid;
              ws.send(JSON.stringify({ t: 'pcall', to: pid }));
              showCallBar(`<span>📞 Calling…</span><button class="btn small" id="mp-hang">End</button>`);
              document.getElementById('mp-hang').onclick = () => { ws.send(JSON.stringify({ t: 'pcall-end', to: pid })); activeCallPeer = null; hideCallBar(); };
              G.closePanel();
            }
          });
        } else if (a === 'sms') {
          const msg = prompt('Send phone text message:');
          if (msg && msg.trim() && ws && ws.readyState === 1) {
            ws.send(JSON.stringify({ t: 'ptext', to: pid, text: msg.trim().slice(0, 160) }));
            addLine(`<span class="me">📱 To ${esc((peers.get(pid) || {}).name || pid)}:</span> ${esc(msg.trim())}`, 'msg');
          }
        } else if (a === 'loc') {
          if (G.PLAYER && ws && ws.readyState === 1) {
            const P = G.PLAYER;
            ws.send(JSON.stringify({ t: 'ploc', to: pid, x: Math.round(P.x), y: Math.round(P.y) }));
            if (typeof notify === 'function') notify('📍 Sent your GPS location!', '#3ef0a8', 3);
          }
        }
      }
    });
    const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
  }

  if (dirBtn) dirBtn.onclick = e => { e.stopPropagation(); openDirectory(); };
  window.__openMpDirectory = openDirectory;

  document.getElementById('mp-hdr').addEventListener('click', e => {
    if ([nameBtn, micBtn, dirBtn, roomSel, inputEl].filter(Boolean).includes(e.target)) return;
    minimised = !minimised; box.classList.toggle('minimised', minimised); toggleEl.textContent = minimised ? '▾' : '▴';
  });
  if (roomSel) {
    roomSel.onclick = e => e.stopPropagation();
    roomSel.onchange = () => { peers.clear(); if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'room', room: roomSel.value })); };
  }

  nameBtn.onclick = e => {
    e.stopPropagation();
    const n = prompt('Your Character Name:', myName || 'Tendai');
    if (n && n.trim()) {
      myName = n.trim().slice(0, 20); localStorage.setItem('fch_mp_name', myName); nameBtn.textContent = myName;
      if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'name', name: myName, phone: myPhone }));
    }
  };
  if (myName) nameBtn.textContent = myName;

  function connect() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    try { ws = new WebSocket(`${proto}//${location.host}/ws`); } catch { setStatus('Offline', false); return; }
    ws.onopen = () => {
      setStatus('Online — 1', true);
      ws.send(JSON.stringify({ t: 'name', name: myName || undefined, phone: myPhone }));
    };
    ws.onmessage = async ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === 'welcome') { myId = m.id; if (!myName) { myName = m.name; nameBtn.textContent = myName; } }
      else if (m.t === 'roster') {
        const n = (m.players && m.players.length) || 1;
        setStatus(`Online — ${n}`, true);
        if (m.players) {
          const live = new Set(m.players.map(p => p.id));
          for (const id of peers.keys()) if (!live.has(id)) peers.delete(id);
          for (const pl of m.players) if (pl.id !== myId) peers.set(pl.id, { ...peers.get(pl.id), id: pl.id, name: pl.name, phone: pl.phone, look: pl.look });
        }
      } else if (m.t === 'sys') { addLine(esc(m.text), 'sys'); }
      else if (m.t === 'chat') {
        addLine(`<span class="${m.id === myId ? 'me' : 'nm'}">${esc(m.name)}:</span> ${esc(m.text)}`, 'msg');
        const G = window.__G;
        if (typeof window.say === 'function' && G) {
          const speaker = m.id === myId ? (G.PLAYER && (G.PLAYER.vehicle || G.PLAYER)) : (peerVehs.get(m.id) || peerPeds.get(m.id));
          if (speaker) window.say(speaker, m.text, 4.2);
        }
      }
      else if (m.t === 'ptext') {
        addLine(`<span class="nm">📱 SMS ${esc(m.fromName)} (${esc(m.fromPhone || '')}):</span> ${esc(m.text)}`, 'msg');
        if (typeof notify === 'function') notify(`📱 ${m.fromName}: ${m.text}`, '#38e8ff', 5);
      } else if (m.t === 'ploc') {
        const G = window.__G;
        if (G && G.GAME) {
          G.GAME.waypoint = [m.x, m.y];
          if (typeof notify === 'function') notify(`📍 ${m.fromName} shared their GPS location! Route set.`, '#3ef0a8', 5);
        }
      } else if (m.t === 'pcall') {
        showCallBar(`<span>📞 Incoming Call: <b>${esc(m.fromName)}</b> (${esc(m.fromPhone || '')})</span><button class="btn small good" id="mp-ans">Answer</button><button class="btn small" id="mp-dec">Decline</button>`);
        document.getElementById('mp-ans').onclick = async () => {
          if (await ensureMic()) {
            activeCallPeer = m.from;
            ws.send(JSON.stringify({ t: 'pcall-ans', to: m.from }));
            callPeerRtc(m.from).catch(() => {});
            showCallBar(`<span>📞 On Call with <b>${esc(m.fromName)}</b></span><button class="btn small" id="mp-hang">Hang Up</button>`);
            document.getElementById('mp-hang').onclick = () => { ws.send(JSON.stringify({ t: 'pcall-end', to: m.from })); activeCallPeer = null; hideCallBar(); };
          }
        };
        document.getElementById('mp-dec').onclick = () => { ws.send(JSON.stringify({ t: 'pcall-end', to: m.from })); hideCallBar(); };
      } else if (m.t === 'pcall-ans') {
        activeCallPeer = m.from;
        callPeerRtc(m.from).catch(() => {});
        showCallBar(`<span>📞 Connected: <b>${esc(m.fromName)}</b></span><button class="btn small" id="mp-hang">Hang Up</button>`);
        document.getElementById('mp-hang').onclick = () => { ws.send(JSON.stringify({ t: 'pcall-end', to: m.from })); activeCallPeer = null; hideCallBar(); };
      } else if (m.t === 'pcall-end') {
        activeCallPeer = null; hideCallBar();
      } else if (m.t === 'revive') {
        const G = window.__G;
        if (G && G.PLAYER && G.GAME) {
          G.PLAYER.hp = G.PLAYER.maxHp || 100;
          G.PLAYER.state = 'player';
          G.GAME.deathT = 0;
          if (typeof notify === 'function') notify(`🚑 ${m.fromName || 'A teammate'} saved & revived you!`, '#3ef0a8', 4.5);
        }
      } else if (m.t === 'give-cash') {
        const G = window.__G;
        const amt = Number(m.amt) || 100;
        if (G && G.PS) {
          G.PS.money = (G.PS.money || 0) + amt;
          if (typeof notify === 'function') notify(`💵 ${m.fromName || 'A player'} gave you $${amt}!`, '#3ef0a8', 4);
        }
      } else if (m.t === 'heist-invite') {
        showCallBar(`<span>🏦 <b>${esc(m.fromName)}</b> invited you to a Co-Op Vault Heist!</span><button class="btn small good" id="mp-hjoin">Join Crew</button><button class="btn small" id="mp-hno">Decline</button>`);
        document.getElementById('mp-hjoin').onclick = () => {
          hideCallBar();
          if (window.__G && window.__G.PS) window.__G.PS.money = (window.__G.PS.money || 0) + 12500;
          if (typeof notify === 'function') notify('🏦 Joined Co-Op Heist! Your crew cut: +$12,500!', '#ff4fd8', 5);
        };
        document.getElementById('mp-hno').onclick = () => hideCallBar();
      } else if (m.t === 'ride-invite') {
        showCallBar(`<span>🚘/✈️ <b>${esc(m.fromName)}</b> invited you into their ride!</span><button class="btn small good" id="mp-rjoin">Hop In</button><button class="btn small" id="mp-rno">No</button>`);
        document.getElementById('mp-rjoin').onclick = () => { hideCallBar(); ridingPeerId = m.from; if (typeof window.notify === 'function') window.notify(`🚘/✈️ Riding with ${m.fromName}! Press [U] to exit.`, '#3ef0a8', 3); };
        document.getElementById('mp-rno').onclick = () => hideCallBar();
      } else if (m.t === 'world-sync') {
        if (typeof m.seed === 'number') window.__FCH_SHARED_SEED = m.seed;
        if (m.civState) window.__FCH_CIV_STATE = m.civState;
        const G = window.__G;
        if (G && G.ENV && typeof m.time === 'number') {
          if (Math.abs(G.ENV.time - m.time) > 0.15) G.ENV.time = m.time;
          if (typeof m.day === 'number') G.ENV.day = m.day;
          if (typeof m.rain === 'number') {
            G.ENV.rain = m.rain;
            if (G.GAME) G.GAME.rain = m.rain;
          }
        }
      } else if (m.t === 'world-news' && m.text) {
        addLine(`<span class="sys">📺 NEWS: ${esc(m.text)}</span>`, 'sys');
        if (typeof window.notify === 'function') window.notify(`📺 BREAKING NEWS: ${m.text}`, '#ffd166', 4.5);
      } else if (m.t === 'state') {
        if (m.id !== myId) peers.set(m.id, {
          ...peers.get(m.id), id: m.id, name: m.name, phone: m.phone || (peers.get(m.id) || {}).phone,
          x: m.x, y: m.y, a: m.a, veh: m.veh, dead: !!m.dead, hp: m.hp,
          flying: !!m.flying, inMission: !!m.inMission, paused: !!m.paused, mic: !!m.mic,
          rank: m.rank || 1, xp: m.xp || 0, cash: m.cash || 0, kills: m.kills || 0, wanted: m.wanted || 0,
          look: m.look || (peers.get(m.id) || {}).look, ts: performance.now()
        });
      } else if (m.t === 'leave') {
        peers.delete(m.id);
        const rp = peerPeds.get(m.id); if (rp) { rp.remove = true; peerPeds.delete(m.id); }
        const pc = rtcPeers.get(m.id); if (pc) { pc.close(); rtcPeers.delete(m.id); } audioEls.delete(m.id);
      } else if (m.t === 'rtc-offer' && m.from) {
        const pc = getOrCreateRtc(m.from); await pc.setRemoteDescription(new RTCSessionDescription(m.sdp));
        const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
        ws.send(JSON.stringify({ t: 'rtc-answer', to: m.from, sdp: pc.localDescription }));
      } else if (m.t === 'rtc-answer' && m.from) {
        const pc = rtcPeers.get(m.from); if (pc) await pc.setRemoteDescription(new RTCSessionDescription(m.sdp));
      } else if (m.t === 'rtc-ice' && m.from && m.candidate) {
        const pc = rtcPeers.get(m.from); if (pc) pc.addIceCandidate(new RTCIceCandidate(m.candidate)).catch(() => {});
      }
    };
    ws.onclose = () => { setStatus('Reconnecting…', false); peers.clear(); setTimeout(connect, 4000); };
  }

  document.getElementById('mp-form').onsubmit = e => {
    e.preventDefault(); const txt = inputEl.value.trim(); if (!txt) return;
    if (ws && ws.readyState === 1) ws.send(JSON.stringify({ t: 'chat', text: txt }));
    inputEl.value = ''; inputEl.blur();
  };

  let ridingPeerId = null;
  const coopPrompt = document.createElement('div');
  coopPrompt.style.cssText = 'position:fixed;left:50%;bottom:186px;transform:translateX(-50%);background:rgba(10,13,22,0.92);color:#fff;border:1px solid #3ef0a8;border-radius:99px;padding:6px 15px;font-size:12px;font-weight:700;z-index:44;display:none;cursor:pointer;';
  document.body.appendChild(coopPrompt);

  function triggerCoopAction(kind, peer) {
    if (!peer || !ws || ws.readyState !== 1) return;
    if (kind === 'inspect') {
      const G = window.__G;
      if (!G) return;
      G.openPanel(`
        <div class="fch-g6-palms"></div>
        <div class="fch-g6-top"><div class="fch-g6-brand">👤 ${esc(peer.name)}</div><button class="btn small" data-a="close">✕</button></div>
        <div class="card" style="margin-bottom:10px">
          <div class="t"><span>Rank Lv.${peer.rank || 1}</span><span class="pill g">$${(peer.cash || 0).toLocaleString()}</span></div>
          <div class="d">XP: ${peer.xp || 0} · Kills: ${peer.kills || 0} · Wanted: ${'★'.repeat(peer.wanted || 0) || 'Clean'}<br>Phone: ${esc(peer.phone || 'Unlisted')}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn small good" data-a="pgive">💵 Give $100</button>
          <button class="btn small" data-a="pcall">📞 Call</button>
          <button class="btn small" data-a="psms">💬 Text SMS</button>
        </div>
      `, {
        act(a) {
          if (a === 'close') { G.closePanel(); return; }
          if (a === 'pgive' && (G.PS?.money || 0) >= 100) {
            G.PS.money -= 100;
            ws.send(JSON.stringify({ t: 'give-cash', to: peer.id, amt: 100 }));
            G.closePanel();
            if (typeof window.notify === 'function') window.notify(`💵 Sent $100 to ${peer.name}!`, '#3ef0a8', 3);
          } else if (a === 'pcall' && window.__FCH_MP_CALL) { G.closePanel(); window.__FCH_MP_CALL(peer.id); }
          else if (a === 'psms' && window.__FCH_MP_SMS) {
            const txt = prompt(`SMS to ${peer.name}:`);
            if (txt) window.__FCH_MP_SMS(peer.id, txt);
          }
        }
      });
      const pnl = document.getElementById('panel'); if (pnl) pnl.classList.add('fch-g6-panel');
      return;
    }
    if (kind === 'revive') {
      ws.send(JSON.stringify({ t: 'revive', to: peer.id }));
      if (typeof notify === 'function') notify(`🚑 Rescuing & reviving ${peer.name}!`, '#3ef0a8', 3.5);
    } else if (kind === 'ride_invite') {
      ws.send(JSON.stringify({ t: 'ride-invite', to: peer.id }));
      if (typeof window.notify === 'function') window.notify(`🚘/✈️ Invited ${peer.name} into your ride!`, '#38e8ff', 3);
    } else if (kind === 'ride') {
      ridingPeerId = ridingPeerId === peer.id ? null : peer.id;
      if (typeof notify === 'function') notify(ridingPeerId ? `🚘/✈️ Riding with ${peer.name}! Press [U] to exit.` : 'Exited teammate ride.', '#38e8ff', 3);
    }
  }

  addEventListener('keydown', e => {
    if (document.activeElement === inputEl) { if (e.key === 'Escape') inputEl.blur(); e.stopPropagation(); return; }
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const G = window.__G;
    if (e.key === 't' || e.key === 'T') {
      if (G && G.PLAYER && G.PLAYER.vehicle) {
        e.preventDefault();
        if (typeof window.__fchNextStation === 'function') window.__fchNextStation();
        return;
      }
      e.preventDefault();
      if (minimised) { minimised = false; box.classList.remove('minimised'); toggleEl.textContent = '▴'; }
      inputEl.focus();
    }
    if ((e.key === 'u' || e.key === 'U') && ridingPeerId) {
      ridingPeerId = null;
      if (G && G.PLAYER) { G.PLAYER.noCol = false; G.PLAYER.x += 24; }
      if (typeof notify === 'function') notify('Exited teammate ride.', '#38e8ff', 2.5);
      return;
    }
    if ((e.key === 'f' || e.key === 'F') && G && G.PLAYER && ws && ws.readyState === 1) {
      const P = G.PLAYER;
      for (const p of peers.values()) {
        if (p.x === undefined || p.paused || p.inMission) continue;
        if (Math.hypot(p.x - P.x, p.y - P.y) < 95) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const msg = prompt(`Say to ${p.name}:`);
          if (msg && msg.trim()) ws.send(JSON.stringify({ t: 'chat', text: msg.trim().slice(0, 140) }));
          return;
        }
      }
    }
    if ((e.key === 'h' || e.key === 'H' || e.key === 'u' || e.key === 'U' || e.key === 'y' || e.key === 'Y') && G && G.PLAYER) {
      const P = G.PLAYER;
      for (const p of peers.values()) {
        if (p.x === undefined) continue;
        const d = Math.hypot(p.x - P.x, p.y - P.y);
        if ((e.key === 'h' || e.key === 'H') && d < 95 && (p.dead || (p.hp !== undefined && p.hp < 40))) { triggerCoopAction('revive', p); break; }
        if ((e.key === 'u' || e.key === 'U') && d < 140 && p.veh && !P.vehicle) { triggerCoopAction('ride', p); break; }
        if ((e.key === 'u' || e.key === 'U') && d < 140 && P.vehicle && !p.veh) { triggerCoopAction('ride_invite', p); break; }
        if ((e.key === 'y' || e.key === 'Y') && d < 110 && (G.PS?.money || 0) >= 100) {
          G.PS.money -= 100;
          ws.send(JSON.stringify({ t: 'give-cash', to: p.id, amt: 100 }));
          if (typeof notify === 'function') notify(`💵 Sent $100 to ${p.name}!`, '#3ef0a8', 3);
          break;
        }
      }
    }
  }, true);

  // Position broadcast + Co-op Ride Sync + Proximity Audio Volume (450m range, unless on active Phone Call!)
  setInterval(() => {
    const G = window.__G;
    if (!ws || ws.readyState !== 1 || !G || !G.GAME || !G.GAME.ready || !G.PLAYER) return;
    const P = G.PLAYER, tgt = P.vehicle || P;
    if (ridingPeerId) {
      const rp = peers.get(ridingPeerId);
      if (rp && rp.x !== undefined && rp.veh) {
        P.x = rp.x + 14; P.y = rp.y + 14; P.vx = 0; P.vy = 0;
        if (G.cam) { G.cam.x = P.x; G.cam.y = P.y; }
      } else {
        ridingPeerId = null;
      }
    }
    const myInMission = !!(G.OBJ && G.OBJ.cur && !G.OBJ.cur.pr && !(G.OBJ.cur.title && G.OBJ.cur.title.includes('First Day')));
    const myPaused = !!(window.UI_STATE && (window.UI_STATE.paused || window.UI_STATE.title));
    const myXp = (G.PS && G.PS.xp) || 0;
    const myRank = Math.max(1, Math.floor(myXp / 100) + 1);
    const lk = P.look ? { shirt: P.look.shirt, hair: P.look.hair, hat: P.look.hat, skin: P.look.skin, beard: P.look.beard } : null;
    ws.send(JSON.stringify({
      t: 'state', x: Math.round(tgt.x), y: Math.round(tgt.y), a: Number((tgt.a || 0).toFixed(2)),
      veh: P.vehicle ? (P.vehicle.model || 'car') : null,
      dead: P.state === 'dead', hp: Math.round(P.hp || 100), flying: !!P.flying,
      inMission: myInMission, paused: myPaused, mic: micOn,
      rank: myRank, xp: Math.round(myXp), cash: Math.round((G.PS && G.PS.money) || 0),
      kills: (G.PS && G.PS.kills) || 0, wanted: (G.WANTED && G.WANTED.level) || 0,
      look: lk
    }));

    // Broadcast major world events to all browsers as Breaking News
    if (G.WANTED && G.WANTED.level >= 3 && (!window.__lastNewsStar || Date.now() > window.__lastNewsStar)) {
      window.__lastNewsStar = Date.now() + 25000;
      const dist = typeof window.placeName === 'function' ? window.placeName(P.x, P.y) : 'Harare';
      ws.send(JSON.stringify({ t: 'world-news', text: `${G.WANTED.level}★ Police manhunt underway in ${dist}!` }));
    }

    // Show Co-Op Rescue or Car/Plane Pickup prompt
    let promptPeer = null, promptKind = '';
    if (ridingPeerId) {
      coopPrompt.innerHTML = '🚘/✈️ Riding with teammate · Press <b>[U]</b> to exit';
      coopPrompt.style.display = 'block';
    } else {
      for (const p of peers.values()) {
        if (p.x === undefined) continue;
        const d = Math.hypot(p.x - P.x, p.y - P.y);
        if (d < 95 && (p.dead || (p.hp !== undefined && p.hp < 40))) { promptPeer = p; promptKind = 'revive'; break; }
        if (d < 140 && p.veh && !P.vehicle) { promptPeer = p; promptKind = 'ride'; break; }
        if (d < 140 && P.vehicle && !p.veh && !p.paused && !p.inMission) { promptPeer = p; promptKind = 'ride_invite'; break; }
        if (d < 85 && !p.veh && !p.paused && !p.inMission) { promptPeer = p; promptKind = 'inspect'; break; }
      }
      if (promptPeer) {
        coopPrompt.innerHTML = promptKind === 'revive'
          ? `🚑 <b>[H]</b> Rescue & Revive <b>${esc(promptPeer.name)}</b>`
          : promptKind === 'ride'
          ? `${promptPeer.flying ? '✈️' : '🚘'} <b>[U]</b> Board <b>${esc(promptPeer.name)}</b>'s ${esc(promptPeer.veh)}`
          : promptKind === 'ride_invite'
          ? `🚘 <b>[U]</b> Invite <b>${esc(promptPeer.name)}</b> into your ride`
          : `💬 <b>[F]</b> Talk to <b>${esc(promptPeer.name)}</b> · <b>[Y]</b> Give $100`;
        coopPrompt.style.display = 'block';
        coopPrompt.onclick = () => triggerCoopAction(promptKind, promptPeer);
      } else {
        coopPrompt.style.display = 'none';
      }
    }

    for (const [pid, aud] of audioEls.entries()) {
      if (activeCallPeer === pid) { aud.volume = 1.0; continue; }
      const p = peers.get(pid);
      if (!p || p.x === undefined) { aud.volume = 0; continue; }
      const d = Math.hypot(p.x - P.x, p.y - P.y);
      aud.volume = d <= 450 ? Math.max(0, 1 - d / 450) : 0;
    }
  }, 90);

  window.__FCH_MP_INVITE_HEIST = () => {
    if (!ws || ws.readyState !== 1) return;
    for (const p of peers.values()) {
      ws.send(JSON.stringify({ t: 'heist-invite', to: p.id }));
    }
  };

  const peersCv = document.createElement('canvas');
  peersCv.id = 'mp-peers-cv';
  peersCv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:26;';
  document.body.appendChild(peersCv);

  function drawPeers() {
    requestAnimationFrame(drawPeers);
    const G = window.__G;
    const dpr = window.devicePixelRatio || 1;
    const cw = Math.round(window.innerWidth * dpr), ch = Math.round(window.innerHeight * dpr);
    if (peersCv.width !== cw || peersCv.height !== ch) { peersCv.width = cw; peersCv.height = ch; }
    const ctx = peersCv.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);
    if (peers.size === 0 || !G || !G.GAME || !G.GAME.ready || !G.cam) return;

    const myInMission = !!(G.OBJ && G.OBJ.cur && !G.OBJ.cur.pr && !(G.OBJ.cur.title && G.OBJ.cur.title.includes('First Day')));
    const myPaused = !!(window.UI_STATE && (window.UI_STATE.paused || window.UI_STATE.title));
    const now = performance.now(), S = (G.cam.S || 1) * dpr, w = cw, h = ch;
    if (ridingPeerId && G.PLAYER) {
      const rpRide = peers.get(ridingPeerId);
      if (rpRide && rpRide.x !== undefined && rpRide.veh) {
        G.PLAYER.x = rpRide.x; G.PLAYER.y = rpRide.y; G.PLAYER.vx = 0; G.PLAYER.vy = 0;
        G.PLAYER.a = rpRide.a || 0; G.PLAYER.noCol = true;
        if (G.cam) { G.cam.x = G.PLAYER.x; G.cam.y = G.PLAYER.y; }
      } else {
        ridingPeerId = null; G.PLAYER.noCol = false;
      }
    }
    for (const [id, p] of peers) {
      let rp = peerPeds.get(id);
      let rv = peerVehs.get(id);
      const hidden = p.x === undefined || now - p.ts > 15000 || myInMission || p.inMission || myPaused || p.paused;
      if (hidden) {
        if (rp) { rp.hidden = true; rp.x = -99999; rp.y = -99999; }
        if (rv) { rv.x = -99999; rv.y = -99999; }
        continue;
      }

      // Sync real human Ped body for on-foot remote players, or real Vehicle body when driving
      if (p.veh && typeof window.spawnVeh === 'function') {
        if (rp) { rp.hidden = true; rp.x = -99999; rp.y = -99999; }
        if (!rv || rv.remove || rv.model !== p.veh) {
          if (rv) rv.remove = true;
          rv = window.spawnVeh(p.veh, p.x, p.y, p.a || 0, '#e2e8f0');
          if (rv) { rv.noCol = true; rv.npc = false; rv.ai = null; rv.keep = true; peerVehs.set(id, rv); }
        }
        if (rv) {
          const dx = p.x - rv.x, dy = p.y - rv.y, dist = Math.hypot(dx, dy);
          rv.x = dist > 220 ? p.x : rv.x + dx * 0.35;
          rv.y = dist > 220 ? p.y : rv.y + dy * 0.35;
          rv.a = p.a || 0; rv.vx = 0; rv.vy = 0;
        }
      } else if (!p.veh && typeof window.spawnPed === 'function') {
        if (rv) { rv.x = -99999; rv.y = -99999; }
        if (!rp || rp.remove) {
          rp = window.spawnPed(p.x, p.y, 'civ');
          if (rp) { rp.isRemotePlayer = true; rp.keep = true; rp.ai = rp.ai || {}; peerPeds.set(id, rp); }
        }
        if (rp) {
          rp.hidden = false;
          if (p.look) rp.look = Object.assign(rp.look || {}, p.look);
          const dx = p.x - rp.x, dy = p.y - rp.y, dist = Math.hypot(dx, dy);
          rp.x = dist > 180 ? p.x : rp.x + dx * 0.25;
          rp.y = dist > 180 ? p.y : rp.y + dy * 0.25;
          rp.a = p.a || 0;
          rp.moving = dist > 1.5 ? 1 : 0;
          const inWater = typeof window.isWaterAt === 'function' && window.isWaterAt(rp.x, rp.y);
          rp.state = p.dead ? 'dead' : inWater ? 'swim' : (rp.moving ? 'walk' : 'idle');
          rp.hp = p.hp !== undefined ? p.hp : 100;
        }
      } else {
        if (rp) { rp.hidden = true; rp.x = -99999; rp.y = -99999; }
        if (rv) { rv.x = -99999; rv.y = -99999; }
      }

      const [sxCss, syCss] = typeof window.worldToScreen === 'function'
        ? window.worldToScreen(p.x, p.y)
        : [window.innerWidth / 2 + (p.x - G.cam.x) * (G.cam.S || 1) / dpr, window.innerHeight / 2 + (p.y - G.cam.y) * (G.cam.S || 1) / dpr];
      const vw = window.innerWidth, vh = window.innerHeight;
      if (sxCss < -40 || syCss < -40 || sxCss > vw + 40 || syCss > vh + 40) {
        const ang = Math.atan2(syCss - vh / 2, sxCss - vw / 2);
        const ex = Math.max(45, Math.min(vw - 45, vw / 2 + Math.cos(ang) * (vw * 0.42)));
        const ey = Math.max(45, Math.min(vh - 45, vh / 2 + Math.sin(ang) * (vh * 0.42)));
        ctx.save(); ctx.scale(dpr, dpr); ctx.translate(ex, ey);
        ctx.fillStyle = 'rgba(0,230,255,0.92)'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
        ctx.font = '800 11px Arial'; ctx.textAlign = 'center'; ctx.fillStyle = '#000';
        ctx.fillText('👤', 0, 4);
        ctx.fillStyle = '#38e8ff'; ctx.fillText(`${p.name || 'Player'}${p.mic ? ' 🎙️' : ''}`, 0, -16);
        ctx.restore();
        continue;
      }
      ctx.save(); ctx.scale(dpr, dpr); ctx.translate(sxCss, syCss);
      if (p.veh) {
        ctx.fillStyle = 'rgba(10,14,24,0.92)'; ctx.strokeStyle = '#38e8ff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-16, -11, 32, 22, 6); ctx.fill(); ctx.stroke();
        ctx.font = '15px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(p.flying ? '✈️' : '🚘', 0, 0);
      }
      if (p.hp !== undefined && p.hp < 100) {
        ctx.fillStyle = '#111'; ctx.fillRect(-16, -30, 32, 4);
        ctx.fillStyle = p.dead ? '#ef4444' : '#3ef0a8';
        ctx.fillRect(-16, -30, Math.max(0, 32 * (p.hp / 100)), 4);
      }
      const lbl = p.dead ? `💀 ${p.name}` : `${p.name || `Citizen ${id}`}${p.mic ? ' 🎙️' : ''}`;
      ctx.font = '800 12px "Segoe UI",Arial'; ctx.textAlign = 'center';
      ctx.fillStyle = '#000'; ctx.fillText(lbl, 0, -18);
      ctx.fillStyle = p.dead ? '#ff5e7e' : '#38e8ff'; ctx.fillText(lbl, 0, -19);
      ctx.restore();
    }
  }

  connect();
  requestAnimationFrame(drawPeers);
})();
