// Zero-dependency Node.js HTTP + WebSocket server for Free City Hustler Online
// Run: node server.js  (serves static game + /ws multiplayer & chat on PORT or 8000)
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { exec } = require('child_process');

const SYSTEM_CA = fs.existsSync('/etc/ssl/cert.pem') ? fs.readFileSync('/etc/ssl/cert.pem') : undefined;
const KEEP_ALIVE_AGENT = new https.Agent({ keepAlive: true, maxSockets: 8, ca: SYSTEM_CA });

function postJson(urlStr, bodyObj, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr);
    const data = JSON.stringify(bodyObj);
    const req = https.request({
      hostname: u.hostname,
      port: 443,
      path: u.pathname + u.search,
      method: 'POST',
      agent: KEEP_ALIVE_AGENT,
      headers: Object.assign({
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }, extraHeaders)
    }, res => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
        catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(new Error('timeout')); });
    req.write(data);
    req.end();
  });
}

const PORT = process.env.PORT || 8000;
const ROOT = __dirname;

// AES-256-GCM encrypted API keys (portable, no .env needed, never exposed to client)
const _K = crypto.scryptSync('FCH_ZIM_2026_SHIELD_KEY_V1', 'fch_salt_991', 32);
function _dec(b64) {
  try {
    const buf = Buffer.from(b64, 'base64');
    const iv = buf.subarray(0, 12), tag = buf.subarray(12, 28), enc = buf.subarray(28);
    const d = crypto.createDecipheriv('aes-256-gcm', _K, iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  } catch { return ''; }
}
const ENC_GEMINI = 'xAE5iNJBGgr+y/f7n76AZqhez5rQ/sqON/qfQwvpY2r9ztk8KFPji4XMyLfGlkevfCifrWRRQZsOohcT1NZgEQMxShkd6wp0DBZDLSaN4uZG';
const ENC_OPENAI = 'O6vghHi0lcLHtRCKDtT+DpM52KYs9rESGlXcnIHL67fv+0MwPp4cIKLi+RDaaTMJyzuvRYK1XNThlwAFuQtg9ZpGL8d/Qz/mDqompub9NFwLdzzEzFq8vnCrQED/Rw68dtauT/AIMn+04D78PYwhh6eCJb6U2+rLX6Fs3mSLYZBSe5zjsgsubqyhKg6H5JWV0mIjJwr1GHtUhJ35RV1YdGmwB3b0+I96eBTbcQGTZQipIN2CC428fKh4Hni3DChr';
const DEFAULT_GEMINI_KEY = (process.env.GEMINI_API_KEY || _dec(ENC_GEMINI)).trim();
const DEFAULT_OPENAI_KEY = (process.env.OPENAI_API_KEY || _dec(ENC_OPENAI)).trim();

// Index Super Dialogue Audio Pack v1 (.wav human voice actor clips)
const VOICE_PACK_DIR = path.join(ROOT, 'Super Dialogue Audio Pack v1', 'Step 2 - Audio Files');
const VOICE_PACK = {}; // key: "catKey:gender" -> [urlPath, ...]
function scanVoicePack() {
  if (!fs.existsSync(VOICE_PACK_DIR)) return;
  for (const catDir of fs.readdirSync(VOICE_PACK_DIR)) {
    const catPath = path.join(VOICE_PACK_DIR, catDir);
    if (!fs.statSync(catPath).isDirectory()) continue;
    const catKey = catDir.replace(/^\d+\s*-\s*/, '').toLowerCase(); // greeting, shouting, damage, death, etc.
    for (const gDir of ['Male', 'Female']) {
      const gPath = path.join(catPath, gDir);
      if (!fs.existsSync(gPath)) continue;
      const gKey = gDir === 'Female' ? 'f' : 'm';
      const list = [];
      for (const actor of fs.readdirSync(gPath)) {
        const aPath = path.join(gPath, actor);
        if (!fs.statSync(aPath).isDirectory()) continue;
        for (const f of fs.readdirSync(aPath)) {
          if (f.toLowerCase().endsWith('.wav')) {
            list.push('/voice-pack/' + [catDir, gDir, actor, f].map(encodeURIComponent).join('/'));
          }
        }
      }
      if (list.length) VOICE_PACK[`${catKey}:${gKey}`] = list;
    }
  }
  console.log('Loaded Super Dialogue Audio Pack v1 categories:', Object.keys(VOICE_PACK).length);
}
scanVoicePack();

function pickPackClip(cat, gender) {
  const list = VOICE_PACK[`${cat}:${gender === 'f' ? 'f' : 'm'}`] || VOICE_PACK[`${cat}:m`] || [];
  return list.length ? list[Math.floor(Math.random() * list.length)] : null;
}

function pcmToWavBase64(pcmBase64, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
  const pcm = Buffer.from(pcmBase64, 'base64');
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * (bitsPerSample / 8);
  const blockAlign = channels * (bitsPerSample / 8);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]).toString('base64');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.wav': 'audio/wav',
};

const clients = new Map(); // socket -> { id, name, room, x, y, a, veh }
let nextId = 1;
const rateBuckets = new Map(); // ip -> { count, resetAt }

function checkRateLimit(req, maxPerMin = 45) {
  const ip = req.socket.remoteAddress || 'local';
  const now = Date.now();
  let b = rateBuckets.get(ip);
  if (!b || now > b.resetAt) { b = { count: 0, resetAt: now + 60000 }; rateBuckets.set(ip, b); }
  b.count++;
  return b.count <= maxPerMin;
}

function encodeFrame(str) {
  const payload = Buffer.from(str, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function broadcast(obj, exceptSocket = null, room = null) {
  const frame = encodeFrame(JSON.stringify(obj));
  for (const [sock, c] of clients.entries()) {
    if (sock !== exceptSocket && !sock.destroyed && (!room || c.room === room)) {
      sock.write(frame);
    }
  }
}

function broadcastRoster(room = 'harare') {
  const list = [];
  for (const c of clients.values()) {
    if (c.room === room) list.push({ id: c.id, name: c.name, phone: c.phone, look: c.look });
  }
  broadcast({ t: 'roster', room, players: list }, null, room);
}

function decodeFrames(buf, onMsg, onClose) {
  let offset = 0;
  while (offset + 2 <= buf.length) {
    const b1 = buf[offset];
    const b2 = buf[offset + 1];
    const opcode = b1 & 0x0f;
    const masked = (b2 & 0x80) !== 0;
    let len = b2 & 0x7f;
    let pos = offset + 2;

    if (len === 126) {
      if (pos + 2 > buf.length) break;
      len = buf.readUInt16BE(pos);
      pos += 2;
    } else if (len === 127) {
      if (pos + 8 > buf.length) break;
      len = Number(buf.readBigUInt64BE(pos));
      pos += 8;
    }

    const maskLen = masked ? 4 : 0;
    if (pos + maskLen + len > buf.length) break;

    let payload = buf.subarray(pos + maskLen, pos + maskLen + len);
    if (masked) {
      const mask = buf.subarray(pos, pos + 4);
      const out = Buffer.alloc(len);
      for (let i = 0; i < len; i++) out[i] = payload[i] ^ mask[i % 4];
      payload = out;
    }

    offset = pos + maskLen + len;
    if (opcode === 0x8) {
      onClose();
      return Buffer.alloc(0);
    }
    if (opcode === 0x9) {
      // ping -> ignored or handled
      continue;
    }
    if (opcode === 0x1) {
      onMsg(payload.toString('utf8'));
    }
  }
  return buf.subarray(offset);
}

const SAFETY_NONE = [
  { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
  { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
];

const GEMINI_TEXT_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.1-flash-lite-preview',
  'gemini-3-flash-preview',
  'gemini-flash-latest',
  'gemma-4-26b-a4b-it'
];

function pickVoiceName(gender, role) {
  if (gender === 'f') {
    if (role === 'gang') return 'Leda';
    if (role === 'police' || role === 'statehouse') return 'Kore';
    return Math.random() < 0.5 ? 'Aoede' : 'Zephyr';
  }
  if (role === 'gang') return 'Fenrir';
  if (role === 'police' || role === 'statehouse') return 'Charon';
  return Math.random() < 0.5 ? 'Puck' : 'Orus';
}

async function synthesizeGeminiVoice(key, text, voiceName) {
  if (!key || !text) return null;
  for (const ttsModel of ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts']) {
    try {
      const j = await postJson(
        `https://generativelanguage.googleapis.com/v1beta/models/${ttsModel}:generateContent?key=${encodeURIComponent(key)}`,
        {
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } }
          },
          safetySettings: SAFETY_NONE
        }
      );
      const pcm = j?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (pcm) return pcmToWavBase64(pcm, 24000, 1, 16);
    } catch {}
  }
  if (DEFAULT_OPENAI_KEY) {
    try {
      const fem = /^(Aoede|Zephyr|Kore|Leda)$/i.test(voiceName);
      const oaVoice = fem ? (voiceName === 'Kore' ? 'shimmer' : 'nova') : (voiceName === 'Charon' ? 'onyx' : 'echo');
      const audioBuf = await new Promise((resolve, reject) => {
        const data = JSON.stringify({ model: 'tts-1', input: text, voice: oaVoice, response_format: 'wav' });
        const req = https.request('https://api.openai.com/v1/audio/speech', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${DEFAULT_OPENAI_KEY}`, 'Content-Length': Buffer.byteLength(data) },
          timeout: 5000
        }, res => {
          const chunks = [];
          res.on('data', c => chunks.push(c));
          res.on('end', () => {
            const buf = Buffer.concat(chunks);
            if (res.statusCode === 200 && buf.length > 100) resolve(buf.toString('base64'));
            else resolve(null);
          });
        });
        req.on('error', () => resolve(null));
        req.on('timeout', () => { req.destroy(); resolve(null); });
        req.write(data);
        req.end();
      });
      if (audioBuf) return audioBuf;
    } catch {}
  }
  return null;
}

async function generateNpcReply(payload = {}) {
  const {
    npcName = 'Tatenda',
    gender = 'm',
    role = 'civ',
    personality = 'street-smart local',
    mood = 'chill',
    dayEvent = 'having a regular day',
    job = 'local worker',
    home = 'Harare',
    routine = 'walking through town',
    npcClass = 'Street',
    district = 'Harare',
    timeOfDay = '12:00',
    weather = 'clear',
    wanted = 0,
    playerArmed = false,
    inVehicle = false,
    playerCash = 0,
    playerGender = 'm',
    playerClass = 'Hustler',
    memory = { affinity: 0, rel: 'stranger', notes: [] },
    history = [],
    voiceName: reqVoice = '',
    activeFavor = '',
    playerText = '',
    apiKey = ''
  } = payload;

  const key = (apiKey || DEFAULT_GEMINI_KEY || '').trim();
  const voiceName = reqVoice || pickVoiceName(gender, role);
  const sameSex = playerGender === gender;
  const memNotes = Array.isArray(memory.notes) && memory.notes.length ? memory.notes.slice(-5).join('; ') : 'First time meeting.';

  const sysPrompt = `You are ${npcName} (${gender === 'f' ? 'female' : 'male'}, social class: ${npcClass}, job: ${job}, lives in: ${home}), a real conscious human living in ${district}, Zimbabwe. You are NOT in a game or simulation — this is your real life.
Role: ${role}. Personality: ${personality}. Current Mood: ${mood}. What happened to you today: ${dayEvent}. Current Activity: ${routine}.
Memory of this person: relationship=${memory.rel || 'stranger'}, affinity=${memory.affinity || 0}/100. Past: ${memNotes}.
World: Time ${timeOfDay}, weather ${weather}. President Tendai Moyo is inside Borrowdale State House.
${activeFavor ? `ACTIVE FAVOUR / JOB YOU ARE OFFERING THEM RIGHT NOW: "${activeFavor}". If they ask how they can help, what you want, or talk to you, answer SPECIFICALLY about this exact favour/errand!` : ''}
Person talking to you: ${playerGender === 'f' ? 'female' : 'male'}, class=${playerClass}, wanted=${wanted}/5, ${playerArmed ? 'HOLDING A WEAPON' : 'unarmed'}, ${inVehicle ? 'in a car' : 'on foot'}, carrying $${playerCash}.

CRITICAL RULES:
- Speak in natural, everyday ENGLISH (95% English). Shona words must be VERY SCARCE (almost never, at most one casual word rarely).
- NEVER sound like a robotic AI assistant or overly formal customer support. Sound like a real everyday person living in a small town / city neighborhood.
- Match your personality & relationship:
  * Normal citizens (workers, shoppers, commuters, neighbors): talk like real humans. If someone asks you a direct question (about places, directions, work, life, State House, etc.), give a real, direct answer — or honestly say you don't know or you're in a rush. Some people are warm and chatty and want to get acquainted, some ask for a quick selfie if they recognize you, and some are tired, shy, or blunt.
  * If they are a stranger, act naturally cautious or curious until you get to know them; if affinity > 25, treat them like a familiar acquaintance or friend.
  * Street thugs, drunks, or anyone you provoke/insult/rob/hurt: raw, uncensored GTA street talk with real profanity ("fuck you", "bitch", "piece of shit", "get the fuck out of my face", "asshole") when angry or provoked.
- Reply directly to what they actually said in 1 to 2 complete spoken sentences (no markdown, no emojis).
- Remember your past! If affinity < -20 or they robbed/hurt you, curse them out, flee, or fight. If affinity > 35, treat them like a real friend.
- STRICT POLICE RULE: If role is "police", "corrupt_cop", "swat", "military", or "statehouse" AND the person insults them, talks disrespectfully, or threatens them: DO NOT argue or negotiate — immediately shout "Freeze! Hands up! You're under arrest!" and set action="attack".
- ${sameSex ? 'Strictly NO same-sex romance/flirting (friendship/business/rivalry only).' : 'Opposite-sex flirting/dating is allowed if they charm you, though some people are picky or have jealous partners.'}
- Pick physical action: "none" | "chill" | "walk_away" | "flee" | "attack" | "call_cops" | "give_cash" | "follow" | "ask_bribe" | "ask_ride" | "give_job" | "hands_up" | "ally_help" | "jealous_fight" | "date_yes"

Return STRICT JSON: {"reply":"exact spoken sentence","action":"none","mood":"chill|annoyed|scared|hostile|friendly|flirty","affinityDelta":0,"memoryNote":""}`;

  const conv = Array.isArray(history) ? history.slice(-4).map(h => `${h.who}: ${h.text}`).join('\n') : '';
  const userTurn = `${conv ? `Recent:\n${conv}\n\n` : ''}They say: "${playerText || '...'}"`;

  if (key) {
    for (const model of GEMINI_TEXT_MODELS) {
      try {
        const j = await postJson(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
          {
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userTurn }] }],
            generationConfig: {
              maxOutputTokens: 145,
              temperature: 0.95,
              responseMimeType: 'application/json'
            },
            safetySettings: SAFETY_NONE
          }
        );
        const raw = j?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (raw) {
          let parsed = {};
          try { parsed = JSON.parse(raw); } catch {
            const rm = /"reply"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(raw);
            const am = /"action"\s*:\s*"([^"]+)"/.exec(raw);
            parsed = { reply: rm ? rm[1].replace(/\\"/g, '"') : raw.replace(/[{}"]/g, '').slice(0, 220), action: am ? am[1] : 'none' };
          }
          const text = (parsed.reply || '').trim();
          const action = parsed.action || 'none';
          const mood = parsed.mood || 'chill';
          if (text) {
            const cat = action === 'attack' || action === 'jealous_fight' ? 'shouting' : action === 'flee' || action === 'walk_away' ? 'refusal' : action === 'give_job' || action === 'give_cash' || action === 'date_yes' ? 'confirmation' : 'greeting';
            return {
              text,
              action,
              mood,
              affinityDelta: Number(parsed.affinityDelta) || 0,
              memoryNote: parsed.memoryNote || '',
              hostile: action === 'attack' || action === 'jealous_fight',
              panic: action === 'flee',
              packClipUrl: pickPackClip(cat, gender),
              voiceName,
              source: model
            };
          }
        }
      } catch {}
    }
  }

  if (DEFAULT_OPENAI_KEY) {
    try {
      const oj = await postJson(
        'https://api.openai.com/v1/chat/completions',
        {
          model: 'gpt-4o-mini',
          temperature: 0.9,
          max_tokens: 140,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: userTurn }
          ]
        },
        { Authorization: `Bearer ${DEFAULT_OPENAI_KEY}` }
      );
      const raw = oj?.choices?.[0]?.message?.content || '';
      if (raw) {
        const parsed = JSON.parse(raw);
        const text = (parsed.reply || '').trim();
        const action = parsed.action || 'none';
        if (text) {
          const cat = action === 'attack' || action === 'jealous_fight' ? 'shouting' : action === 'flee' || action === 'walk_away' ? 'refusal' : 'greeting';
          return {
            text, action, mood: parsed.mood || 'chill',
            affinityDelta: Number(parsed.affinityDelta) || 0,
            memoryNote: parsed.memoryNote || '',
            hostile: action === 'attack' || action === 'jealous_fight',
            panic: action === 'flee',
            packClipUrl: pickPackClip(cat, gender),
            voiceName, source: 'gpt-4o-mini'
          };
        }
      }
    } catch {}
  }

  // Fallback if network fails
  if (activeFavor) {
    return { text: activeFavor, action: 'none', mood: 'friendly', hostile: false, panic: false, packClipUrl: pickPackClip('greeting', gender), voiceName, source: 'favor-fallback' };
  }
  const q = String(playerText || '').toLowerCase();
  let text = 'Man, I got my own hustle to worry about in Harare. Keep it moving.';
  let action = 'none';
  if (role === 'statehouse' || role === 'military') {
    if (/gun|shoot|kill|moyo|inside/.test(q) || playerArmed) { text = 'Step back from this perimeter right now or we drop you!'; action = 'attack'; }
    else { text = 'Restricted zone. Turn around and walk.'; action = 'walk_away'; }
  } else if (role === 'corrupt_cop') {
    text = 'Look, $40 in my pocket right now and I never saw you. Deal?'; action = 'ask_bribe';
  } else if (role === 'dealer') {
    text = 'You looking to score or move a package across Mbare for $120?'; action = 'give_job';
  } else if (role === 'sexworker') {
    text = 'Looking for company tonight, baby, or just a ride downtown?'; action = 'ask_ride';
  } else if (role === 'homeless') {
    text = 'Spare $5 for a hungry man, boss? I hear things on these streets.'; action = 'none';
  } else if (role === 'police' || role === 'swat') {
    if (wanted > 0 || playerArmed) { text = 'Drop that piece and get on the ground now!'; action = 'attack'; }
    else { text = 'Keep your nose clean out here, alright?'; }
  } else if (role === 'gang' || role === 'thug') {
    if (/fuck|shit|bitch|trash|shoot|kill|weak/.test(q) || playerArmed) { text = 'You got a death wish stepping on our block like that?!'; action = 'attack'; }
    else { text = 'Stay sharp out here, these streets don\'t forgive nobody.'; }
  } else if (playerArmed || /rob|give|money|shoot|kill/.test(q)) {
    text = 'Whoa, don\'t shoot! Take this cash and let me go!';
    action = 'hands_up';
  }
  return { text, action, mood: action === 'attack' ? 'hostile' : 'chill', hostile: action === 'attack', panic: action === 'flee', packClipUrl: pickPackClip('greeting', gender), voiceName, source: 'fallback' };
}

const civHistory = [];
async function generateNpcConverse(payload = {}) {
  const a = payload.a || { name: 'Tendai', job: 'Trader', personality: 'practical', mood: 'chill', cash: 40, hunger: 30, dream: 'grow a business' };
  const b = payload.b || { name: 'Rudo', job: 'Artisan', personality: 'curious', mood: 'chill', cash: 35, hunger: 25, dream: 'build something new' };
  const w = payload.world || { place: 'Harare', zoneType: 'cbd', weather: 'clear', timeOfDay: 'afternoon', recentIncidents: [] };
  const incidents = Array.isArray(w.recentIncidents) && w.recentIncidents.length ? w.recentIncidents.slice(-3).join('; ') : 'Nothing unusual nearby.';
  const recentCiv = civHistory.length ? civHistory.slice(-3).join('; ') : 'Quiet day in the city.';
  const key = (DEFAULT_GEMINI_KEY || '').trim();

  const sysPrompt = `You are simulating two real, conscious human beings (${a.name} and ${b.name}) having a spontaneous, unscripted conversation in ${w.place} (zone: ${w.zoneType}), Zimbabwe. Neither knows they are in a simulation — this is their real life.
Person A: ${a.name} (${a.gender === 'f' ? 'female' : 'male'}, age ${a.age || 28}, job: ${a.job}, personality: ${a.personality}, intellect: ${a.intellect || 'practical'}, mood: ${a.mood}, cash: $${a.cash}, hunger: ${a.hunger}/100).
Person B: ${b.name} (${b.gender === 'f' ? 'female' : 'male'}, age ${b.age || 27}, job: ${b.job}, personality: ${b.personality}, intellect: ${b.intellect || 'practical'}, mood: ${b.mood}, cash: $${b.cash}, hunger: ${b.hunger}/100).
Relationship: ${a.rel || 'stranger'} (affinity ${a.affinity || 0}/100).
Context: Time ${w.timeOfDay}, Weather: ${w.weather}, Location: ${w.place} (zoneType=${w.zoneType}).${w.crimeWave ? ' Active crime/police chase wave in the city!' : ''}
Recent real incidents nearby: ${incidents}
Recent civilization news: ${recentCiv}

STRICT RULES:
- NO HIVE MIND: Each human has their own completely independent mind, opinions, and life! Do NOT make everyone talk about "dreams", "tech co-ops", or "startups". Vary topics wildly: family drama, rent, football, a weird neighbor, food/sadza, politics, love/breakups, music, a broken phone, religion, philosophy, a rumor, money stress, jokes, or disagreeing over something trivial.
- Match the EXACT location & situation! If zoneType is "forest" or "water", NEVER mention cars, tow trucks, kombis, traffic, or city shops — talk about trees, wildlife, firewood, quiet air, hiking, fishing, farming, or personal life. If it's raining, react to the rain. If an incident happened nearby, react to it.
- Be authentic, varied, and human: they can agree, disagree, argue, joke, flirt, share a worry, or gossip.
- Length: 3 to 6 short spoken turns. Each line MUST be <= 90 characters so it fits a small speech bubble cleanly. Natural everyday English (95%+ English, no emojis, no markdown).
- NATURAL ENDING: The final turn MUST end the conversation naturally (e.g. rushing off, catching a ride, getting annoyed and walking away, or agreeing to meet later — never an abrupt cutoff).
- Pick outcome: "part_ways" | "hang_out" | "become_friends" | "argue_fight" | "date".

Return STRICT JSON: {"turns":[{"who":"a","text":"..."},{"who":"b","text":"..."}],"outcome":"part_ways","affinityDelta":5}`;

  if (key) {
    for (const model of GEMINI_TEXT_MODELS) {
      try {
        const j = await postJson(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
          {
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: [{ role: 'user', parts: [{ text: `Topic seed #${Math.floor(Math.random() * 99999)}: Start a completely fresh, unscripted ${w.timeOfDay} conversation between ${a.name} and ${b.name} in ${w.place}.` }] }],
            generationConfig: { maxOutputTokens: 320, temperature: 1.2, responseMimeType: 'application/json' },
            safetySettings: SAFETY_NONE
          }
        );
        const raw = j?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.turns) && parsed.turns.length >= 2) {
            const milestone = (parsed.milestone || '').trim().slice(0, 110);
            if (milestone) {
              civHistory.push(milestone);
              if (civHistory.length > 20) civHistory.shift();
            }
            return {
              turns: parsed.turns.slice(0, 6).map(t => ({ who: t.who === 'b' ? 'b' : 'a', text: String(t.text || '').trim().slice(0, 95) })).filter(t => t.text),
              outcome: parsed.outcome || 'part_ways',
              affinityDelta: Number(parsed.affinityDelta) || 0,
              milestone,
              source: model
            };
          }
        }
      } catch {}
    }
  }

  if (DEFAULT_OPENAI_KEY) {
    try {
      const oj = await postJson(
        'https://api.openai.com/v1/chat/completions',
        {
          model: 'gpt-4o-mini',
          temperature: 1.0,
          max_tokens: 300,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: sysPrompt },
            { role: 'user', content: `Generate a fresh conversation in ${w.place}.` }
          ]
        },
        { Authorization: `Bearer ${DEFAULT_OPENAI_KEY}` }
      );
      const raw = oj?.choices?.[0]?.message?.content?.trim();
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.turns) && parsed.turns.length >= 2) {
          const milestone = (parsed.milestone || '').trim().slice(0, 110);
          if (milestone) { civHistory.push(milestone); if (civHistory.length > 20) civHistory.shift(); }
          return {
            turns: parsed.turns.slice(0, 6).map(t => ({ who: t.who === 'b' ? 'b' : 'a', text: String(t.text || '').trim().slice(0, 95) })).filter(t => t.text),
            outcome: parsed.outcome || 'part_ways',
            affinityDelta: Number(parsed.affinityDelta) || 0,
            milestone,
            source: 'gpt-4o-mini'
          };
        }
      }
    } catch {}
  }

  // Context-grounded procedural fallback (zone-aware, never city-only loops)
  const zone = w.zoneType || 'cbd';
  const zLines = {
    forest: [
      [{ who: 'a', text: `So peaceful out here in ${w.place}, away from all that noise.` }, { who: 'b', text: `True, just the wind in the trees. Gathering firewood or just walking?` }, { who: 'a', text: `Just clearing my head. Want to walk back toward the trail?` }, { who: 'b', text: `Sure, let's head back before it gets dark.` }],
      [{ who: 'a', text: `Did you hear something rustling in the bush back there?` }, { who: 'b', text: `Probably just a hare or birds, relax.` }, { who: 'a', text: `Still, I'm not staying out here alone. Catch you down the path.` }]
    ],
    water: [
      [{ who: 'a', text: `The breeze off the water feels good today.` }, { who: 'b', text: `Yeah, beats being stuck indoors. Any luck fishing?` }, { who: 'a', text: `Slow morning, might pack up soon. See you around!` }]
    ],
    military: [
      [{ who: 'a', text: `Long patrol today, my boots are killing me.` }, { who: 'b', text: `Stay sharp, commander's doing rounds any minute.` }, { who: 'a', text: `Copy that, heading back to my post now.` }]
    ],
    suburb: [
      [{ who: 'a', text: `Think solar prices are finally dropping this month?` }, { who: 'b', text: `Hope so, my inverter's been acting up all week.` }, { who: 'a', text: `I know a guy who fixes them cheap. Text you his number later!` }, { who: 'b', text: `Appreciate it! Gotta run pick up groceries now.` }]
    ],
    market: [
      [{ who: 'a', text: `Customers are bargaining hard today, barely making margin.` }, { who: 'b', text: `Same here, thinking of teaming up on bulk stock.` }, { who: 'a', text: `Let's talk numbers tonight, I've got a customer waving.` }]
    ],
    cbd: [
      [{ who: 'a', text: `I'm honestly trying to ${a.dream}, tired of working for someone else.` }, { who: 'b', text: `Respect that. Start small, test it on the weekend.` }, { who: 'a', text: `You're right. Anyway, I'm late for my next stop, catch you!` }]
    ]
  };
  const pool = zLines[zone] || zLines.cbd;
  const turns = pool[Math.floor(Math.random() * pool.length)];
  return { turns, outcome: 'part_ways', affinityDelta: 3, milestone: '', source: 'fallback' };
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/api/open-bluetooth') {
    exec('open "x-apple.systempreferences:com.apple.BluetoothSettings"', err => {
      if (err) exec('open -b com.apple.systempreferences /System/Library/PreferencePanes/Bluetooth.prefPane');
    });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify({ ok: true }));
  }

  if (req.method === 'POST' && urlPath === '/api/npc-chat') {
    if (!checkRateLimit(req, 50)) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ text: 'Too many requests, slow down!', action: 'none' }));
    }
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 32768) req.destroy();
    });
    req.on('end', async () => {
      let data = {};
      try { data = JSON.parse(body || '{}'); } catch {}
      const reply = await generateNpcReply(data);
      try {
        const ttsPromise = synthesizeGeminiVoice(DEFAULT_GEMINI_KEY, reply.text || '', reply.voiceName || 'Puck');
        const timeoutPromise = new Promise(r => setTimeout(() => r(null), 5500));
        reply.audioBase64 = await Promise.race([ttsPromise, timeoutPromise]);
      } catch { reply.audioBase64 = null; }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(reply));
    });
    return;
  }

  if (req.method === 'POST' && urlPath === '/api/npc-converse') {
    if (!checkRateLimit(req, 30)) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ turns: [], outcome: 'part_ways' }));
    }
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 32768) req.destroy();
    });
    req.on('end', async () => {
      let data = {};
      try { data = JSON.parse(body || '{}'); } catch {}
      const result = await generateNpcConverse(data);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(result));
    });
    return;
  }

  if (req.method === 'POST' && urlPath === '/api/civ-think') {
    if (!checkRateLimit(req, 120)) {
      res.writeHead(429, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ ok: false }));
    }
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 32768) req.destroy(); });
    req.on('end', async () => {
      let data = {};
      try { data = JSON.parse(body || '{}'); } catch {}
      const out = await generateCivThink(data);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(out));
    });
    return;
  }

  if (req.method === 'POST' && urlPath === '/api/npc-tts') {
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 8192) req.destroy(); });
    req.on('end', async () => {
      let data = {};
      try { data = JSON.parse(body || '{}'); } catch {}
      const audioBase64 = await synthesizeGeminiVoice(DEFAULT_GEMINI_KEY, data.text || '', data.voiceName || 'Puck');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ audioBase64 }));
    });
    return;
  }

  if (urlPath === '/api/voice-pack-index') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify(VOICE_PACK));
  }

  if (urlPath.startsWith('/voice-pack/')) {
    const rel = urlPath.slice('/voice-pack/'.length).split('/').map(decodeURIComponent);
    const fp = path.join(VOICE_PACK_DIR, ...rel);
    if (!fp.startsWith(VOICE_PACK_DIR)) { res.writeHead(403); return res.end('Forbidden'); }
    return fs.readFile(fp, (err, data) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=86400' });
      res.end(data);
    });
  }

  let filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const ext = path.extname(filePath).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    if (ext === '.mp4' && req.headers.range) {
      const m = /bytes=(\d+)-(\d*)/.exec(req.headers.range);
      const start = m ? parseInt(m[1], 10) : 0;
      const end = m && m[2] ? Math.min(parseInt(m[2], 10), data.length - 1) : data.length - 1;
      res.writeHead(206, {
        'Content-Type': mime,
        'Content-Range': `bytes ${start}-${end}/${data.length}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Cache-Control': 'no-cache',
      });
      return res.end(data.subarray(start, end + 1));
    }
    res.writeHead(200, {
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-cache',
    });
    res.end(data);
  });
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) return socket.destroy();
  const accept = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );

  const id = nextId++;
  const phone = `+263 123 ${String(10000 + ((id * 419) % 89999))}`;
  const client = { id, name: `Citizen-${id}`, phone, room: 'harare', x: 0, y: 0, a: 0, veh: null };
  clients.set(socket, client);

  socket.write(encodeFrame(JSON.stringify({ t: 'welcome', id, name: client.name, phone: client.phone, room: client.room })));
  broadcastRoster(client.room);
  broadcast({ t: 'sys', text: `${client.name} joined ${client.room.toUpperCase()} lobby.` }, socket, client.room);

  let stash = Buffer.alloc(0);
  const cleanup = () => {
    if (!clients.has(socket)) return;
    const c = clients.get(socket);
    clients.delete(socket);
    broadcast({ t: 'leave', id: c.id }, null, c.room);
    broadcast({ t: 'sys', text: `${c.name} left the session.` }, null, c.room);
    broadcastRoster(c.room);
    socket.destroy();
  };

  socket.on('data', chunk => {
    stash = Buffer.concat([stash, chunk]);
    stash = decodeFrames(
      stash,
      raw => {
        let msg;
        try { msg = JSON.parse(raw); } catch { return; }
        const c = clients.get(socket);
        if (!c) return;
        if (msg.t === 'room' && typeof msg.room === 'string') {
          const oldRoom = c.room;
          const nextRoom = msg.room.trim().slice(0, 20) || 'harare';
          if (oldRoom !== nextRoom) {
            c.room = nextRoom;
            broadcast({ t: 'leave', id: c.id }, socket, oldRoom);
            broadcastRoster(oldRoom);
            broadcastRoster(nextRoom);
            broadcast({ t: 'sys', text: `${c.name} switched to ${nextRoom.toUpperCase()} lobby.` }, null, nextRoom);
          }
        } else if (msg.t === 'name' && typeof msg.name === 'string') {
          const clean = msg.name.trim().slice(0, 20) || c.name;
          const old = c.name;
          c.name = clean;
          if (typeof msg.phone === 'string' && msg.phone.trim()) c.phone = msg.phone.trim().slice(0, 20);
          broadcastRoster(c.room);
          if (old !== clean) broadcast({ t: 'sys', text: `${old} is now known as ${clean}` }, null, c.room);
        } else if ((msg.t === 'pcall' || msg.t === 'pcall-ans' || msg.t === 'pcall-end' || msg.t === 'ptext' || msg.t === 'ploc' || msg.t === 'revive' || msg.t === 'give-cash' || msg.t === 'heist-invite' || msg.t === 'ride-invite' || msg.t === 'rtc-offer' || msg.t === 'rtc-answer' || msg.t === 'rtc-ice') && msg.to) {
          const targetId = Number(msg.to);
          for (const [peerSock, peer] of clients.entries()) {
            if (peer.id === targetId && !peerSock.destroyed) {
              peerSock.write(encodeFrame(JSON.stringify({ ...msg, from: c.id, fromName: c.name, fromPhone: c.phone })));
              break;
            }
          }
        } else if (msg.t === 'state') {
          c.x = Number(msg.x) || 0;
          c.y = Number(msg.y) || 0;
          c.a = Number(msg.a) || 0;
          c.veh = msg.veh || null;
          c.dead = !!msg.dead;
          c.hp = typeof msg.hp === 'number' ? msg.hp : 100;
          c.flying = !!msg.flying;
          c.inMission = !!msg.inMission;
          c.paused = !!msg.paused;
          c.rank = Number(msg.rank) || 1;
          c.xp = Number(msg.xp) || 0;
          c.cash = Number(msg.cash) || 0;
          c.kills = Number(msg.kills) || 0;
          c.wanted = Number(msg.wanted) || 0;
          c.mic = !!msg.mic;
          if (msg.look && typeof msg.look === 'object') c.look = msg.look;
          broadcast({
            t: 'state', id: c.id, name: c.name, phone: c.phone,
            x: c.x, y: c.y, a: c.a, veh: c.veh, dead: c.dead, hp: c.hp,
            flying: c.flying, inMission: c.inMission, paused: c.paused, mic: c.mic,
            rank: c.rank, xp: c.xp, cash: c.cash, kills: c.kills, wanted: c.wanted,
            look: c.look
          }, socket, c.room);
        } else if (msg.t === 'world-news' && typeof msg.text === 'string') {
          broadcast({ t: 'world-news', fromName: c.name, text: msg.text.slice(0, 160) }, socket, c.room);
        } else if (msg.t === 'chat' && typeof msg.text === 'string') {
          const text = msg.text.trim().slice(0, 180);
          if (text) broadcast({ t: 'chat', id: c.id, name: c.name, text }, null, c.room);
        } else if (msg.t === 'voice-state') {
          c.mic = !!msg.mic;
          broadcast({ t: 'voice-state', id: c.id, mic: c.mic }, socket);
        } else if ((msg.t === 'rtc-offer' || msg.t === 'rtc-answer' || msg.t === 'rtc-ice') && msg.to) {
          const targetId = Number(msg.to);
          for (const [peerSock, peer] of clients.entries()) {
            if (peer.id === targetId && !peerSock.destroyed) {
              peerSock.write(encodeFrame(JSON.stringify({
                t: msg.t,
                from: c.id,
                name: c.name,
                sdp: msg.sdp,
                candidate: msg.candidate
              })));
              break;
            }
          }
        }
      },
      cleanup
    );
  });

  socket.on('close', cleanup);
  socket.on('error', cleanup);
});

const sharedWorld = {
  seed: Math.floor(Date.now() / 1000) % 1000000,
  time: 11.0,
  day: 1,
  rain: 0,
  civState: { pop: 1840, buildings: [], inventions: [], activeIssue: null, resolvedCount: 0 }
};

async function generateCivThink(payload = {}) {
  const weather = sharedWorld.rain > 0.2 ? 'heavy rain' : 'clear';
  const issue = sharedWorld.civState.activeIssue;
  const key = (DEFAULT_GEMINI_KEY || '').trim();
  const sysPrompt = `You are the emergent collective intelligence of a living human civilization in Harare/Zimbabwe (Day ${sharedWorld.day}, Pop ${sharedWorld.civState.pop}, Weather: ${weather}).
Active civic issue: ${issue || 'None'}.
Existing citizen-built places: ${sharedWorld.civState.buildings.map(b => b.name).slice(-5).join(', ') || 'None yet'}.
Existing inventions: ${sharedWorld.civState.inventions.slice(-5).join(', ') || 'None yet'}.
Player/citizen context: ${payload.context || 'Normal day in the city and countryside'}.

Decide ONE authentic, unscripted civilization development that happens right now:
- If weather is heavy rain and no activeIssue: maybe a bridge or road flooded and the Mayor calls able-bodied citizens to City Hall to help drain/repair it.
- If there IS an activeIssue: citizens/engineers/volunteers show up, organize tasks (cutting timber, draining water, repairing), and solve it!
- Otherwise: citizens organically build a new community place, launch a practical invention, organize a farmers co-op, or react to city life.
- Only include "policeNews" if there is a major political/crime/emergency event (NEVER for small shops).

Return STRICT JSON: {"action":"new_issue|resolve_issue|build|invent|civic_life","title":"short title","detail":"1 sentence describing what citizens decided and did","buildingName":"","icon":"🏗️","invention":"","policeNews":""}`;

  let res = null;
  if (key) {
    for (const model of GEMINI_TEXT_MODELS) {
      try {
        const j = await postJson(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
          {
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: [{ role: 'user', parts: [{ text: 'What do the citizens, mayor, farmers, or builders do next?' }] }],
            generationConfig: { maxOutputTokens: 200, temperature: 1.0, responseMimeType: 'application/json' },
            safetySettings: SAFETY_NONE
          }
        );
        const raw = j?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (raw) { res = JSON.parse(raw); break; }
      } catch {}
    }
  }
  if (!res) {
    if (issue) {
      res = { action: 'resolve_issue', title: 'Civic Issue Resolved', detail: `Volunteers and engineers teamed up to fix: ${issue}.`, icon: '🛠️' };
    } else if (sharedWorld.rain > 0.2) {
      res = { action: 'new_issue', title: 'Flooded Bridge Alert', detail: 'Mayor called able-bodied citizens to City Hall to clear flooded bridge drains.', icon: '🌊' };
    } else {
      res = { action: 'civic_life', title: 'Community Effort', detail: 'Local farmers and traders organized a shared supply run.', icon: '🌾' };
    }
  }

  if (res.action === 'new_issue' && res.title) sharedWorld.civState.activeIssue = res.detail || res.title;
  if (res.action === 'resolve_issue' && sharedWorld.civState.activeIssue) {
    sharedWorld.civState.activeIssue = null;
    sharedWorld.civState.resolvedCount++;
  }
  if (res.action === 'build' && res.buildingName && !sharedWorld.civState.buildings.some(b => b.name === res.buildingName)) {
    sharedWorld.civState.buildings.push({ id: 'civ_' + Date.now(), name: res.buildingName.slice(0, 40), icon: res.icon || '🏗️', day: sharedWorld.day });
  }
  if (res.action === 'invent' && res.invention && !sharedWorld.civState.inventions.includes(res.invention)) {
    sharedWorld.civState.inventions.push(res.invention.slice(0, 48));
  }
  sharedWorld.civState.pop += Math.floor(4 + Math.random() * 12);
  if (res.policeNews) broadcast({ t: 'world-news', text: res.policeNews }, null, 'harare');
  return Object.assign({ ok: true, civState: sharedWorld.civState }, res);
}

let wxT = 0;
setInterval(() => {
  sharedWorld.time += 0.02;
  if (sharedWorld.time >= 24) { sharedWorld.time -= 24; sharedWorld.day++; }
  wxT += 2;
  if (wxT >= 90) { wxT = 0; sharedWorld.rain = Math.random() < 0.2 ? 0.65 : 0; }
  broadcast({ t: 'world-sync', seed: sharedWorld.seed, time: sharedWorld.time, day: sharedWorld.day, rain: sharedWorld.rain, civState: sharedWorld.civState }, null, 'harare');
}, 2000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Free City Hustler Online running at http://localhost:${PORT} (LAN: http://192.168.100.36:${PORT})`);
});
