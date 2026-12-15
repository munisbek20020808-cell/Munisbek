// SMM Arena — jonli viktorina serveri
// Ishga tushirish: npm install && npm start
// Sozlamalar (environment variables):
//   HOST_PASSWORD — boshqaruvchi paroli (majburiy, aks holda "smm2026")
//   PORT          — port (Render o'zi beradi)
const path = require("path");
const http = require("http");
const express = require("express");
const { Server } = require("socket.io");
const QRCode = require("qrcode");
const QUESTIONS = require("./questions");

const PORT = process.env.PORT || 3000;
const HOST_PASSWORD = process.env.HOST_PASSWORD || "smm2026";
const MAX_PLAYERS = 500;

const app = express();
app.set("trust proxy", true);
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));
app.get("/healthz", (req, res) => res.send("ok"));
app.get("/qr.svg", async (req, res) => {
  const url = `${req.protocol}://${req.get("host")}/`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#1d1410", light: "#ffffff" } });
  res.type("image/svg+xml").send(svg);
});

const server = http.createServer(app);
const io = new Server(server, { pingInterval: 10000, pingTimeout: 20000, maxHttpBufferSize: 1e4 });

// ---------------- O'yin holati ----------------
const G = {
  ph: "lobby", // lobby | q | rev | board | end
  qi: -1,
  startAt: 0,
  endAt: 0,
  timer: null,
  players: new Map(), // id -> {id,name,score,streak,gain,ok,prevRank,sockets:Set}
  answers: new Map(), // id -> {c, ms}
};

const now = () => Date.now();
const clean = (v, n) => String(v ?? "").replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, n);

function ranked() {
  return [...G.players.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}
function online() {
  return [...G.players.values()].filter((p) => p.sockets.size > 0);
}
function uniqueName(name, id) {
  const taken = new Set([...G.players.values()].filter((p) => p.id !== id).map((p) => p.name.toLowerCase()));
  if (!taken.has(name.toLowerCase())) return name;
  for (let i = 2; ; i++) if (!taken.has(`${name} ${i}`.toLowerCase())) return `${name} ${i}`;
}

// Har bir o'yinchiga o'zining holati
function playerView(p, rankList) {
  const v = { ph: G.ph, qi: G.qi, n: QUESTIONS.length, name: p.name };
  const q = QUESTIONS[G.qi];
  if (G.ph === "q") {
    v.q = q.q;
    v.o = q.o;
    v.left = Math.max(0, G.endAt - now());
    v.lim = q.t * 1000;
    const a = G.answers.get(p.id);
    v.mine = a ? a.c : null;
  }
  if (["rev", "board", "end"].includes(G.ph)) {
    const idx = rankList.indexOf(p);
    v.rank = idx + 1;
    v.total = rankList.length;
    v.score = p.score;
    v.gain = p.gain;
    v.ok = p.ok;
    v.answered = G.answers.has(p.id);
    v.correct = q ? q.a : null;
    v.gap = idx > 0 ? rankList[idx - 1].score - p.score : 0;
    if (G.ph === "end") v.top = rankList.slice(0, 3).map((x) => x.name);
  }
  return v;
}

function hostView() {
  const q = QUESTIONS[G.qi];
  const r = ranked();
  const on = online();
  const v = {
    ph: G.ph,
    qi: G.qi,
    n: QUESTIONS.length,
    online: on.length,
    names: on.map((p) => p.name),
  };
  if (q) {
    v.q = q.q;
    v.o = q.o;
    v.t = q.t;
  }
  if (G.ph === "q") {
    v.left = Math.max(0, G.endAt - now());
    v.answered = G.answers.size;
  }
  if (["rev", "board", "end"].includes(G.ph)) {
    v.a = q.a;
    v.f = q.f;
    v.counts = q.o.map((_, i) => [...G.answers.values()].filter((x) => x.c === i).length);
    v.answered = G.answers.size;
    v.board = r.slice(0, 15).map((p, i) => ({ name: p.name, score: p.score, gain: p.gain, streak: p.streak, move: p.prevRank ? p.prevRank - (i + 1) : 0 }));
  }
  return v;
}

let pushTimer = null;
function pushAll() {
  // bir nechta o'zgarishni bitta jo'natishga birlashtiradi
  if (pushTimer) return;
  pushTimer = setTimeout(() => {
    pushTimer = null;
    const r = ranked();
    for (const p of G.players.values()) if (p.sockets.size) io.to("p:" + p.id).emit("state", playerView(p, r));
    io.to("host").emit("host:state", hostView());
  }, 60);
}
function pushHost() {
  io.to("host").emit("host:state", hostView());
}

function startQuestion(i) {
  if (i < 0 || i >= QUESTIONS.length) return;
  clearTimeout(G.timer);
  G.qi = i;
  G.ph = "q";
  G.answers = new Map();
  G.startAt = now();
  G.endAt = G.startAt + QUESTIONS[i].t * 1000;
  G.timer = setTimeout(reveal, QUESTIONS[i].t * 1000 + 300);
  pushAll();
}

function reveal() {
  if (G.ph !== "q") return;
  clearTimeout(G.timer);
  const q = QUESTIONS[G.qi];
  const before = ranked();
  // 1-savoldan oldin hamma 0 ballda — o'rin o'zgarishi ko'rsatilmaydi
  before.forEach((p, i) => (p.prevRank = G.qi === 0 ? 0 : i + 1));
  for (const p of G.players.values()) {
    const a = G.answers.get(p.id);
    if (a && a.c === q.a) {
      p.streak += 1;
      // tezlik uchun 500–1000 ball + ketma-ketlik bonusi (maks. +500)
      p.gain = Math.round(1000 - 500 * Math.min(1, a.ms / (q.t * 1000))) + Math.min(p.streak - 1, 5) * 100;
      p.score += p.gain;
      p.ok = true;
    } else {
      p.streak = 0;
      p.gain = 0;
      p.ok = false;
    }
  }
  G.ph = "rev";
  pushAll();
}

function restart(clearPlayers) {
  clearTimeout(G.timer);
  G.ph = "lobby";
  G.qi = -1;
  G.answers = new Map();
  if (clearPlayers) {
    for (const p of G.players.values()) for (const sid of p.sockets) io.sockets.sockets.get(sid)?.emit("kicked");
    G.players = new Map();
  } else {
    for (const p of G.players.values()) Object.assign(p, { score: 0, streak: 0, gain: 0, ok: false, prevRank: 0 });
  }
  pushAll();
}

// ---------------- Ulanishlar ----------------
io.on("connection", (socket) => {
  let me = null; // o'yinchi
  let isHost = false;

  socket.on("join", (data, ack) => {
    const id = clean(data && data.id, 40);
    let name = clean(data && data.name, 20);
    if (!id || id.length < 6 || !name) return ack && ack({ error: "Ismingizni yozing" });
    let p = G.players.get(id);
    if (!p) {
      if (G.players.size >= MAX_PLAYERS) return ack && ack({ error: "O'yin to'lgan" });
      name = uniqueName(name, id);
      p = { id, name, score: 0, streak: 0, gain: 0, ok: false, prevRank: 0, sockets: new Set() };
      G.players.set(id, p);
    } else if (p.name !== name) {
      p.name = uniqueName(name, id);
    }
    me = p;
    p.sockets.add(socket.id);
    socket.join("p:" + id);
    ack && ack({ ok: true, name: p.name });
    socket.emit("state", playerView(p, ranked()));
    pushHost();
  });

  socket.on("answer", (data, ack) => {
    if (!me || G.ph !== "q") return ack && ack({ ok: false });
    const c = Number(data && data.c);
    const q = QUESTIONS[G.qi];
    if (Number(data && data.qi) !== G.qi || !Number.isInteger(c) || c < 0 || c >= q.o.length) return ack && ack({ ok: false });
    if (G.answers.has(me.id)) return ack && ack({ ok: true, c: G.answers.get(me.id).c });
    if (now() > G.endAt + 300) return ack && ack({ ok: false, late: true });
    G.answers.set(me.id, { c, ms: Math.max(0, now() - G.startAt) });
    ack && ack({ ok: true, c });
    for (const sid of me.sockets) if (sid !== socket.id) io.sockets.sockets.get(sid)?.emit("state", playerView(me, ranked()));
    const on = online();
    if (on.length && on.every((p) => G.answers.has(p.id))) reveal();
    else pushHost();
  });

  socket.on("host:auth", (data, ack) => {
    if (!data || data.password !== HOST_PASSWORD) return ack && ack({ ok: false });
    isHost = true;
    socket.join("host");
    ack && ack({ ok: true });
    socket.emit("host:state", hostView());
  });

  const hostCmd = (name, fn) =>
    socket.on(name, (data, ack) => {
      if (!isHost) return ack && ack({ ok: false });
      fn(data || {});
      ack && ack({ ok: true });
    });
  hostCmd("host:start", () => {
    if (G.ph !== "lobby") return;
    // kutish zalidan chiqib ketganlarni reytingga qo'shmaymiz
    for (const [id, p] of G.players) if (p.sockets.size === 0) G.players.delete(id);
    startQuestion(0);
  });
  hostCmd("host:reveal", () => reveal());
  hostCmd("host:next", () => {
    if (G.ph === "rev") {
      G.ph = G.qi >= QUESTIONS.length - 1 ? "end" : "board";
      pushAll();
    } else if (G.ph === "board") startQuestion(G.qi + 1);
  });
  hostCmd("host:finish", () => {
    if (G.ph === "q") reveal();
    G.ph = "end";
    pushAll();
  });
  hostCmd("host:restart", () => restart(false));
  hostCmd("host:reset", () => restart(true));
  hostCmd("host:kick", (d) => {
    const p = [...G.players.values()].find((x) => x.name === d.name);
    if (!p) return;
    for (const sid of p.sockets) io.sockets.sockets.get(sid)?.emit("kicked");
    G.players.delete(p.id);
    G.answers.delete(p.id);
    pushAll();
  });

  socket.on("disconnect", () => {
    if (me) {
      me.sockets.delete(socket.id);
      pushHost();
      // hamma onlayn o'yinchi javob bergan bo'lsa — kutib o'tirmaymiz
      const on = online();
      if (G.ph === "q" && on.length && on.every((p) => G.answers.has(p.id))) reveal();
    }
  });
});

// Taymer uchun boshqaruvchiga har soniyada yangilanish
setInterval(() => {
  if (G.ph === "q") pushHost();
}, 1000);

server.listen(PORT, () => {
  console.log(`SMM Arena ishga tushdi: http://localhost:${PORT}  (boshqaruvchi: /host)`);
  if (!process.env.HOST_PASSWORD) console.log('Diqqat: HOST_PASSWORD o\'rnatilmagan, parol: "smm2026"');
});
