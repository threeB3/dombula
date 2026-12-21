// Cloudflare Worker: her oda bir Durable Object. Telefonlar ve tablet odaya WebSocket ile bağlanır.
import { DurableObject } from 'cloudflare:workers';
import * as G from './game.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const CODE_RE = /^[A-Z0-9]{5}$/;
const DAY = 24 * 3600 * 1000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/rooms' && request.method === 'POST') {
      let rules = {}; try { rules = await request.json(); } catch {}
      for (let i = 0; i < 6; i++) {
        const code = G.newCode();
        const res = await env.ROOM.get(env.ROOM.idFromName(code)).fetch('https://room/init', { method: 'POST', body: JSON.stringify({ code, rules }) });
        if (res.status !== 409) return res;
      }
      return json({ error: 'Oda kodu üretilemedi. Yeniden dene.' }, 503);
    }
    const m = /^\/api\/rooms\/([A-Za-z0-9]{5})\/(ws|info)$/.exec(url.pathname);
    if (m) {
      const code = m[1].toUpperCase(); if (!CODE_RE.test(code)) return json({ error: 'Oda kodu geçersiz.' }, 400);
      return env.ROOM.get(env.ROOM.idFromName(code)).fetch(request);
    }
    if (url.pathname.startsWith('/api/')) return json({ error: 'Bulunamadı.' }, 404);
    return env.ASSETS.fetch(request);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.s = null;
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get('s')) || null; });
    // 'ping' iletisine nesneyi uyandırmadan 'pong' dön (bağlantı canlı kalır, maliyet oluşmaz)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/init') {
      if (this.s) return json({ error: 'exists' }, 409);
      const { code, rules } = await request.json();
      const hostToken = G.newToken();
      this.s = G.newRoom(code, hostToken, rules, Date.now());
      await this.save();
      return json({ code, hostToken }, 201);
    }
    if (!this.s) return json({ error: 'Bu oda bulunamadı.' }, 404);
    if (url.pathname.endsWith('/info')) return json({ code: this.s.code, phase: this.s.phase, mode: this.s.rules.mode, players: this.s.players.length });
    if (request.headers.get('Upgrade') !== 'websocket') return json({ error: 'WebSocket bekleniyor.' }, 426);

    const token = url.searchParams.get('t') || '';
    const who = this.identify(token);
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment(who);
    this.sendState(pair[1], who);
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  identify(token) {
    if (token && token === this.s.hostToken) return { role: 'host' };
    const p = token && this.s.players.find((x) => x.token === token);
    return p ? { role: 'player', pid: p.id } : { role: 'guest' };
  }

  async save() {
    this.s.touched = Date.now();
    await this.ctx.storage.put('s', this.s);
    const { next } = G.tick(this.s, 0);       // yalnızca bir sonraki uyanma zamanını öğren
    await this.ctx.storage.setAlarm(next || Date.now() + DAY);
  }
  sendState(ws, who) {
    try { ws.send(JSON.stringify({ t: 'state', now: Date.now(), s: G.view(this.s, who) })); } catch {}
  }
  broadcast() {
    for (const ws of this.ctx.getWebSockets()) this.sendState(ws, ws.deserializeAttachment() || { role: 'guest' });
  }

  async webSocketMessage(ws, raw) {
    if (!this.s) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    let who = ws.deserializeAttachment() || { role: 'guest' };
    // Çıkarılmış oyuncunun bağlantısı misafire düşer
    if (who.role === 'player' && !this.s.players.some((p) => p.id === who.pid)) { who = { role: 'guest' }; ws.serializeAttachment(who); }
    const s = this.s, now = Date.now(), host = who.role === 'host', pid = who.pid;
    const needHost = () => { if (!host) throw new G.GameError('Bunu yalnızca ev sahibi yapabilir.'); };
    const needPlayer = () => { if (who.role !== 'player') throw new G.GameError('Önce odaya katıl.'); };
    try {
      G.tick(s, now);
      switch (m.t) {
        case 'join': {
          if (who.role !== 'guest') throw new G.GameError('Zaten odadasın.');
          const p = G.join(s, m.name);
          who = { role: 'player', pid: p.id }; ws.serializeAttachment(who);
          ws.send(JSON.stringify({ t: 'joined', token: p.token, pid: p.id }));
          break;
        }
        case 'card': needPlayer(); G.chooseCard(s, pid, m.card, m.stamp); break;
        case 'ready': needPlayer(); G.ready(s, pid); break;
        case 'stamp': {
          needPlayer();
          if (G.setStamp(s, pid, m.n, !!m.on, Date.now())) { await this.ctx.storage.put('s', s); for (const o of this.ctx.getWebSockets()) { const a = o.deserializeAttachment(); if (a?.role === 'host') this.sendState(o, a); } }
          return;   // damga herkese yayınlanmaz
        }
        case 'remove': needHost(); G.removePlayer(s, m.pid); break;
        case 'start': needHost(); G.start(s); break;
        case 'draw': needHost(); G.draw(s, now); break;
        case 'check': needHost(); G.check(s, m.pid, now); break;
        case 'claim': G.claim(s, host ? 'host' : (needPlayer(), pid), m.n, now); break;
        case 'answer': needPlayer(); G.answer(s, pid, m.v, now); break;
        case 'end': needHost(); G.end(s); break;
        default: return;
      }
      await this.save();
      this.broadcast();
    } catch (e) {
      const msg = e instanceof G.GameError ? e.message : 'Bir sorun oldu. Yeniden dene.';
      if (!(e instanceof G.GameError)) console.error('room error', e?.stack || e);
      try { ws.send(JSON.stringify({ t: 'err', m: msg, for: m.t })); } catch {}
    }
  }

  webSocketClose(ws) { try { ws.close(); } catch {} }
  webSocketError() {}

  async alarm() {
    if (!this.s) return;
    const now = Date.now();
    if (!this.s.duel && now - this.s.touched > DAY - 60000) {      // bir gündür dokunulmayan oda silinir
      for (const ws of this.ctx.getWebSockets()) { try { ws.close(1000, 'oda kapandı'); } catch {} }
      await this.ctx.storage.deleteAll(); this.s = null; return;
    }
    const { changed } = G.tick(this.s, now);
    await this.save();
    if (changed) this.broadcast();
  }
}
