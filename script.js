/* ===== DEEP SPACE ODYSSEY v2.0 ===== */
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- Dados: facções, naves, planetas ---------- */
const FAC = {
  nova:  { nome: "Diretório de Nova Terra", nave: { nome: "Batedor", vel: 1.4, esc: 40, fogo: 10, casco: 100 } },
  malha: { nome: "A Malha",                 nave: { nome: "Bastião", vel: 1.0, esc: 80, fogo: 10, casco: 120 } },
  krell: { nome: "Legião Krell",            nave: { nome: "Predador", vel: 1.0, esc: 40, fogo: 18, casco: 100 } },
  sem:   { nome: "Os Sem-Bandeira",         nave: { nome: "Andarilho", vel: 1.0, esc: 40, fogo: 10, casco: 100 } }
};
const NAVES = [
  { nome: "Corveta", vel: 1.3, esc: 60, fogo: 14, casco: 120, cred: 400, min: 20 },
  { nome: "Cruzador", vel: .9, esc: 120, fogo: 28, casco: 220, cred: 900, min: 50 }
];
const PLANETAS = [
  { nome: "Kharos", r: 4, d: 90, v: .10, bioma: "Vulcânico", comp: "Basalto, enxofre, ferro", cor: ["#3a0c05", "#ff5a1f"], rico: 1.4 },
  { nome: "Aquaria", r: 6, d: 150, v: .07, bioma: "Oceânico", comp: "Água, sais, silicatos", cor: ["#0b3d91", "#4fd1ff"], rico: 1 },
  { nome: "Verdália", r: 5, d: 210, v: .06, bioma: "Selvagem", comp: "Carbono orgânico, silicatos", cor: ["#0e4d1f", "#8be86b"], rico: 1.1 },
  { nome: "Ferrus", r: 4, d: 270, v: .045, bioma: "Desértico", comp: "Óxido de ferro, cobre", cor: ["#7a3b12", "#e0a060"], rico: 1.8 },
  { nome: "Zeph", r: 12, d: 350, v: .03, bioma: "Gasoso", comp: "Hidrogênio, amônia, metano", cor: ["#6b4a8f", "#e9c9ff"], rico: .8 },
  { nome: "Glacia", r: 5, d: 430, v: .02, bioma: "Congelado", comp: "Gelo, amônia, hélio-3", cor: ["#8fb6c9", "#f2fbff"], rico: 1.5 }
];

/* ---------- Estado ---------- */
const S = { pausado: true, fac: null, nave: null, casco: 0, esc: 0, cred: 100, min: 0, thr: 0, yaw: 0, pitch: 0, orbita: null, scan: {}, enc: 30, chave: "" };
const K = { up: 0, down: 0, left: 0, right: 0, acc: 0, brake: 0, warp: 0 };

/* ---------- Cena ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $("cena"), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, .1, 3000);
const sol = new THREE.Mesh(new THREE.SphereGeometry(14, 40, 40), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
scene.add(sol, new THREE.PointLight(0xfff0d0, 2.4, 0, 1), new THREE.AmbientLight(0x334466, .6));

const pos = new Float32Array(3600);
for (let i = 0; i < pos.length; i += 3) { const r = 900 + Math.random() * 800, a = rnd(0, 6.283), b = Math.acos(rnd(-1, 1)); pos[i] = r * Math.sin(b) * Math.cos(a); pos[i + 1] = r * Math.cos(b); pos[i + 2] = r * Math.sin(b) * Math.sin(a); }
const gE = new THREE.BufferGeometry(); gE.setAttribute("position", new THREE.BufferAttribute(pos, 3));
scene.add(new THREE.Points(gE, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false })));

function textura(c1, c2, gas) { // textura procedural por bioma
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 128; const g = cv.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, c1); gr.addColorStop(.5, c2); gr.addColorStop(1, c1);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 240; i++) { g.globalAlpha = rnd(.1, .3); g.fillStyle = Math.random() > .5 ? c1 : c2; g.fillRect(rnd(0, 256), rnd(0, 128), gas ? 120 : rnd(4, 24), gas ? rnd(3, 9) : rnd(4, 14)); }
  return new THREE.CanvasTexture(cv);
}
PLANETAS.forEach(p => {
  p.a = rnd(0, 6.283);
  p.mesh = new THREE.Mesh(new THREE.SphereGeometry(p.r, 36, 36), new THREE.MeshStandardMaterial({ map: textura(p.cor[0], p.cor[1], p.bioma === "Gasoso"), roughness: .9 }));
  scene.add(p.mesh);
  const o = new THREE.Mesh(new THREE.RingGeometry(p.d - .3, p.d + .3, 128), new THREE.MeshBasicMaterial({ color: 0x4466aa, side: THREE.DoubleSide, transparent: true, opacity: .2 }));
  o.rotation.x = Math.PI / 2; scene.add(o);
});

/* Estação espacial (fixa perto da origem de jogo) */
const ESTACAO = new THREE.Group(); ESTACAO.position.set(40, 0, 60);
ESTACAO.add(new THREE.Mesh(new THREE.TorusGeometry(7, 1.2, 12, 32), new THREE.MeshStandardMaterial({ color: 0x88aacc, metalness: .8, roughness: .3 })));
ESTACAO.add(new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), new THREE.MeshStandardMaterial({ color: 0x4df3ff, emissive: 0x114455 })));
scene.add(ESTACAO);

/* Nave do jogador */
const nave = new THREE.Group();
const casco = new THREE.Mesh(new THREE.ConeGeometry(1, 4, 8), new THREE.MeshStandardMaterial({ color: 0xcfe3ff, metalness: .6, roughness: .4 }));
casco.rotation.x = -Math.PI / 2; nave.add(casco);
const asas = new THREE.Mesh(new THREE.BoxGeometry(4, .15, 1.2), new THREE.MeshStandardMaterial({ color: 0x4df3ff, emissive: 0x0a4455 })); asas.position.z = .8; nave.add(asas);
nave.rotation.order = "YXZ"; nave.position.set(40, 4, 80); scene.add(nave);

/* ---------- Utilidades de UI ---------- */
function msg(t, tipo = "") { const p = document.createElement("p"); p.className = tipo; p.textContent = t; $("log").prepend(p); }
function modal(titulo, texto, botoes) {
  S.pausado = true; $("mTitulo").textContent = titulo; $("mTexto").textContent = texto;
  const c = $("mBotoes"); c.innerHTML = "";
  botoes.forEach(b => { const e = document.createElement("button"); e.textContent = b.t; e.disabled = !!b.off; e.onclick = () => { $("modal").classList.add("oculto"); S.pausado = false; b.f && b.f(); }; c.appendChild(e); });
  $("modal").classList.remove("oculto");
}

/* ---------- Dano, morte e economia ---------- */
function dano(n) { if (S.esc >= n) S.esc -= n; else { n -= S.esc; S.esc = 0; S.casco -= n; } if (S.casco <= 0) morrer(); }
function morrer() {
  S.cred = Math.floor(S.cred / 2); S.casco = S.nave.casco; S.esc = S.nave.esc; S.thr = 0; S.orbita = null;
  nave.position.set(40, 4, 80); S.yaw = 0; S.pitch = 0;
  modal("Nave destruída", `Você foi resgatado pela estação. Perdeu metade dos créditos (agora ${S.cred}).`, [{ t: "Continuar" }]);
}

/* ---------- Encontros dinâmicos ---------- */
function encontro() {
  const r = Math.random(), tipo = r < .3 ? "amiga" : r < .6 ? "neutra" : "hostil";
  const e = { tipo, hp: rnd(40, 90), dano: rnd(7, 15) };
  const txt = { amiga: "Uma nave aliada pede contato.", neutra: "Uma nave mercante cruza seu caminho.", hostil: "Uma nave hostil trava mira em você!" }[tipo];
  modal("Encontro: nave " + tipo, `${txt}\nCasco ${Math.ceil(S.casco)} • Escudo ${Math.ceil(S.esc)} • Fogo ${S.nave.fogo} • Vel ${S.nave.vel.toFixed(2)}`, [
    { t: "Fugir", f: () => {
      const ok = tipo !== "hostil" || Math.random() < Math.min(.85, .3 + .25 * S.nave.vel);
      if (ok) msg("Você escapou.", "bom"); else { dano(e.dano * 1.5); msg("Fuga falhou! Você foi atingido.", "ruim"); } } },
    { t: "Negociar", f: () => {
      const bonus = S.fac === "sem" ? .2 : 0, ch = { amiga: .9, neutra: .7, hostil: .25 }[tipo] + bonus;
      if (Math.random() < ch) { if (tipo === "hostil") msg("Acordo de passagem fechado.", "bom"); else { const g = Math.floor(rnd(30, 80) * (1 + bonus)); S.cred += g; msg(`Negócio fechado: +${g} créditos.`, "bom"); } }
      else if (tipo === "hostil") { dano(e.dano); msg("Negociação falhou: eles atacaram!", "ruim"); } else msg("Sem acordo desta vez."); } },
    { t: "Combater", f: () => {
      let eHp = e.hp, rodadas = 0;
      while (eHp > 0 && S.casco > 0 && rodadas++ < 30) { eHp -= S.nave.fogo * rnd(.8, 1.2); if (eHp > 0) dano(e.dano * rnd(.6, 1) * (tipo === "amiga" ? .4 : 1)); }
      if (eHp <= 0 && S.casco > 0) { const l = { amiga: 20, neutra: 45, hostil: 80 }[tipo] + Math.floor(rnd(0, 40)); S.cred += l; S.min += Math.floor(rnd(1, 5)); msg(`Vitória! Saque: ${l} créditos.`, "bom"); } } }
  ]);
}

/* ---------- Estação e loja ---------- */
function loja() {
  const N = S.nave, pode = (c, m) => S.cred >= c && S.min >= m, comprar = (c, m, f) => () => { S.cred -= c; S.min -= m; f(); loja(); };
  const itens = [
    { t: "Motores +0.15 (80 cr, 5 min)", c: 80, m: 5, f: () => N.vel += .15 },
    { t: "Escudo +20 (100 cr)", c: 100, m: 0, f: () => { N.esc += 20; S.esc = N.esc; } },
    { t: "Canhão de plasma +6 (120 cr, 8 min)", c: 120, m: 8, f: () => N.fogo += 6 },
    { t: "Reparar casco (40 cr)", c: 40, m: 0, f: () => { S.casco = N.casco; S.esc = N.esc; } },
    ...NAVES.map(n => ({ t: `Nave ${n.nome} (${n.cred} cr, ${n.min} min)`, c: n.cred, m: n.min, f: () => { S.nave = { ...n }; S.casco = n.casco; S.esc = n.esc; msg(`Nova nave: ${n.nome}.`, "bom"); } }))
  ];
  modal("Estação Orbital", `Créditos: ${S.cred} • Minérios: ${S.min}\nNave: ${N.nome} | Vel ${N.vel.toFixed(2)} | Escudo ${N.esc} | Fogo ${N.fogo} | Casco ${N.casco}\n(Trocar de nave substitui os upgrades.)`,
    [...itens.map(i => ({ t: i.t, off: !pode(i.c, i.m), f: comprar(i.c, i.m, i.f) })), { t: "Sair da estação" }]);
}

/* ---------- Exploração: órbita e escaneamento ---------- */
function escanear(p) {
  msg(`Escaneando ${p.nome}...`);
  setTimeout(() => {
    if (S.orbita !== p) return msg("Escaneamento interrompido.", "ruim");
    const cr = Math.floor(rnd(30, 70) * p.rico), mi = Math.floor(rnd(3, 8) * p.rico);
    S.scan[p.nome] = true; S.cred += cr; S.min += mi; S.chave = "";
    msg(`${p.nome} (${p.bioma}): ${p.comp}. +${cr} créditos, +${mi} minérios.`, "bom");
  }, 2500);
}
function acoes() { // botões contextuais conforme a situação
  let alvo = null, key = "";
  const pn = nave.position;
  if (S.orbita) key = "o" + S.orbita.nome + !!S.scan[S.orbita.nome];
  else { alvo = PLANETAS.find(p => pn.distanceTo(p.mesh.position) < p.r * 3 + 25); if (alvo) key = "p" + alvo.nome; else if (pn.distanceTo(ESTACAO.position) < 30) key = "s"; }
  if (key === S.chave) return; S.chave = key;
  const c = $("acoes"), av = $("aviso"); c.innerHTML = ""; c.classList.toggle("oculto", !key); av.classList.toggle("oculto", !key);
  const add = (t, f) => { const b = document.createElement("button"); b.textContent = t; b.onclick = f; c.appendChild(b); };
  if (S.orbita) { av.textContent = `Em órbita de ${S.orbita.nome}`; if (!S.scan[S.orbita.nome]) add("Escanear", () => escanear(S.orbita)); add("Sair da órbita", () => { S.orbita = null; S.chave = ""; }); }
  else if (alvo) { av.textContent = `${alvo.nome} ao alcance`; add("Orbitar", () => { S.orbita = alvo; S.thr = 0; S.chave = ""; }); }
  else if (key === "s") { av.textContent = "Estação Orbital ao alcance"; add("Atracar", loja); }
}

/* ---------- Entrada (teclado e toque) ---------- */
const MAPA = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "acc", s: "brake", a: "left", d: "right", " ": "warp" };
addEventListener("keydown", e => { if (MAPA[e.key]) K[MAPA[e.key]] = 1; });
addEventListener("keyup", e => { if (MAPA[e.key]) K[MAPA[e.key]] = 0; });
document.querySelectorAll("#ctrl button").forEach(b => {
  const k = b.dataset.k, on = e => { e.preventDefault(); K[k] = 1; b.classList.add("on"); }, off = () => { K[k] = 0; b.classList.remove("on"); };
  b.addEventListener("pointerdown", on); b.addEventListener("pointerup", off); b.addEventListener("pointerleave", off); b.addEventListener("pointercancel", off);
});

/* ---------- Início ---------- */
document.querySelectorAll(".faccao").forEach(b => b.onclick = () => {
  S.fac = b.dataset.f; S.nave = { ...FAC[S.fac].nave }; S.casco = S.nave.casco; S.esc = S.nave.esc; S.pausado = false;
  $("selecao").classList.add("oculto"); ["hud", "ctrl", "log"].forEach(i => $(i).classList.remove("oculto"));
  msg(`${FAC[S.fac].nome}: nave ${S.nave.nome}. Visite a estação ou explore!`, "bom");
});

/* ---------- Loop principal ---------- */
const rel = new THREE.Clock(), fwd = new THREE.Vector3(), off = new THREE.Vector3();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(rel.getDelta(), .1);
  PLANETAS.forEach(p => { if (!S.pausado) p.a += p.v * dt * .3; p.mesh.position.set(Math.cos(p.a) * p.d, 0, Math.sin(p.a) * p.d); p.mesh.rotation.y += dt * .2; });

  if (!S.pausado && S.fac) {
    if (S.orbita) { // órbita: nave segue o planeta em círculo
      const p = S.orbita, rad = p.r * 2.8 + 6; S.oa = (S.oa || 0) + dt * .5;
      nave.position.set(p.mesh.position.x + Math.cos(S.oa) * rad, 2, p.mesh.position.z + Math.sin(S.oa) * rad);
      S.yaw = Math.PI - S.oa; S.pitch = 0;
    } else {
      S.yaw += (K.left - K.right) * 1.3 * S.nave.vel * dt; S.pitch = Math.max(-1.2, Math.min(1.2, S.pitch + (K.up - K.down) * 1 * dt));
      S.thr = Math.max(0, Math.min(1, S.thr + (K.acc - K.brake) * .6 * dt));
      nave.rotation.set(S.pitch, S.yaw, 0);
      fwd.set(0, 0, -1).applyEuler(nave.rotation);
      nave.position.addScaledVector(fwd, S.thr * 25 * S.nave.vel * (K.warp ? 4 : 1) * dt);
      // colisão simples com sol e planetas
      [[sol.position, 16], ...PLANETAS.map(p => [p.mesh.position, p.r + 3])].forEach(([c, r]) => { off.copy(nave.position).sub(c); if (off.length() < r) nave.position.copy(c).add(off.setLength(r)); });
      // encontros só durante a viagem
      if (S.thr > .05) { S.enc -= dt; if (S.enc <= 0) { S.enc = rnd(25, 50); encontro(); } }
      S.oa = Math.atan2(nave.position.z, nave.position.x);
    }
    nave.rotation.set(S.pitch, S.yaw, 0);
    S.esc = Math.min(S.nave.esc, S.esc + 1.5 * dt);
    acoes();
  }
  // câmera de perseguição
  off.set(0, 3, 11).applyEuler(nave.rotation).add(nave.position);
  camera.position.lerp(off, Math.min(1, dt * 5)); camera.lookAt(nave.position);
  // HUD
  if (S.nave) {
    $("bCasco").style.width = Math.max(0, S.casco / S.nave.casco * 100) + "%"; $("bEsc").style.width = S.esc / S.nave.esc * 100 + "%";
    $("hCred").textContent = S.cred; $("hMin").textContent = S.min; $("hVel").textContent = Math.round(S.thr * 25 * S.nave.vel * (K.warp ? 4 : 1));
  }
  renderer.render(scene, camera);
}
function ajustar() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener("resize", ajustar); ajustar(); loop();
