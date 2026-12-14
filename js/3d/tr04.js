/*
 * TR-04 do CAD (car_cad.js + cad.gz.bin) com a mesma "tomada" do carro antigo (car.js),
 * para o palco (stage.js) não precisar saber qual dos dois está na cena.
 *
 * O palco escreve em `state` (explode, xray, heave, steer, spin, heat, brake, rpm, demo...)
 * e chama apply(tempo) a cada quadro. Aqui isso vira o `estado` do car_cad.js
 * (curso das rodas, cremalheira, volante, pedais, motor...) e as animações de cada setor,
 * que seguem o passo() de referencia/modelo_360.html da entrega de marketing.
 */
import * as THREE from "../../vendor/three.bundle.min.js";
import { carregarTR04 } from "./tr04_loader.js";
import { flakeNormal, noiseTexture } from "./textures.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const pulso = (u, a, b) => (u > a && u < b ? Math.sin((Math.PI * (u - a)) / (b - a)) : 0);

/* sistemas do CAD que não são carenagem (usados no raio-X) */
const MECANICA = ["chassi", "motor", "suspensao", "transmissao", "direcao", "freios", "eletrica", "rodas"];

/* para onde cada sistema vai na vista explodida (mesma tabela do car_cad.js) */
const EXPLOSAO = { carroceria: [0, 0.75, 0], aero: [0, 0.45, 0], motor: [-0.45, 0.25, 0], transmissao: [-0.65, 0, 0], eletrica: [0.1, 0.5, 0], cockpit: [0, 0.35, 0], direcao: [0.55, 0.15, 0] };

/* pontos onde ficam os rótulos da garagem e da abertura (metros, no carro montado) */
const ANCORAS = {
  chassi: { s: "chassi", p: [-0.2, 1.1, 0.0] },
  suspensao: { s: "suspensao", p: [0.8, 0.5, 0.42] },
  freios: { s: "freios", p: [0.78, 0.2, 0.66] },
  powertrain: { s: "motor", p: [-0.46, 0.4, -0.04] },
  admissao: { s: "motor", p: [-0.44, 0.68, 0.12] },
  escape: { s: "motor", p: [-0.7, 0.36, -0.26] },
  transmissao: { s: "transmissao", p: [-0.82, 0.26, 0.1] },
  aero: { s: "aero", p: [-0.85, 1.0, 0.0] },
  cockpit: { s: "cockpit", p: [0.5, 0.64, 0.0] },
  direcao: { s: "direcao", p: [0.68, 0.38, 0.0] },
  pedais: { s: "direcao", p: [1.17, 0.22, 0.0] },
  eletrica: { s: "eletrica", p: [0.82, 0.63, 0.04] },
};
/* sistemas que cada rótulo acende quando está em destaque */
const DESTAQUE = {
  chassi: ["chassi"], suspensao: ["suspensao"], freios: ["freios"], powertrain: ["motor"], admissao: ["motor"], escape: ["motor"],
  transmissao: ["transmissao"], aero: ["aero"], cockpit: ["cockpit"], direcao: ["direcao"], pedais: ["direcao"], eletrica: ["eletrica"],
};

/* pinturas: cores da base e das duas manchas da camuflagem (a "taurus" é a pintura original do CAD) */
export const PINTURAS = {
  taurus: null,
  papaya: { base: "#ff7a14", laranja: "#141416", cinza: "#f4f4f2" },
  preto: { base: "#121215", laranja: "#2b2b31", cinza: "#1d1d22" },
  branco: { base: "#f2f2f2", laranja: "#ff7a14", cinza: "#9a9ea6" },
  carbono: { base: "#1b1b20", laranja: "#35363c", cinza: "#27282d" },
};
const ORIGINAL = { base: [20, 20, 22], laranja: [244, 115, 28], cinza1: [141, 144, 150], cinza2: [123, 126, 132] };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// lugar do adesivo de patrocinador: face externa da placa lateral da asa dianteira (plana e sem letreiro)
const SLOT = { pos: [1.4, 0.27, 0.657], w: 0.34, h: 0.17 };

export async function buildTR04({ base = "assets/tr04/" } = {}) {
  const cad = await carregarTR04(base);
  const { root, estado, materiais } = cad;

  /* acabamento: o CAD vem com materiais lisos demais. Vinil semibrilho com casca de laranja na
     carenagem e nas asas, borracha com grão e aço com um pouco menos de espelho */
  {
    const casca = flakeNormal(45);
    const grao = noiseTexture({ size: 256, base: 128, amp: 70, blobs: 2500, seed: 4, repeat: 28 });
    for (const [chave, m] of Object.entries(materiais)) {
      const nome = chave.split(":")[1];
      if (nome.startsWith("p_") && nome !== "p_fire") {
        m.roughness = 0.52;
        m.clearcoat = 0.45;
        m.clearcoatRoughness = 0.22;
        m.normalMap = casca;
        m.normalScale.set(0.12, 0.12);
        m.envMapIntensity = 0.7;
      } else if (nome === "pneu") {
        m.color.set("#1b1b1e");
        m.roughness = 0.96;
        m.bumpMap = grao;
        m.bumpScale = 0.6;
      } else if (nome === "preto" || nome === "plastico" || nome === "banco" || nome === "caixa") {
        m.bumpMap = grao;
        m.bumpScale = 0.35;
      } else if (nome === "aco" || nome === "alu") {
        m.roughness = Math.min(1, m.roughness + 0.1);
      }
      m.needsUpdate = true;
    }
  }

  const state = { explode: 0, xray: 0, air: 0, heave: 0, steer: 0, spin: 0, heat: 0, brake: 0, highlight: {}, driver: 1, rpm: 0, throttle: 0, demo: "" };
  // o que mostrar, esconder e deixar translúcido (definido pelo palco: ver SETORES em parts.js)
  let vista = { foco: null, some: [], fantasma: [], interno: false };

  /* ---------- motor por dentro: pistão, biela e manivela ilustrativos (como na referência) ---------- */
  const interno = new THREE.Group();
  interno.visible = false;
  const matI = (cor) => new THREE.MeshStandardMaterial({ color: cor, metalness: 0.8, roughness: 0.3, emissive: cor, emissiveIntensity: 0.18, depthTest: false, transparent: true });
  const peca = (geo, cor) => { const m = new THREE.Mesh(geo, matI(cor)); m.renderOrder = 6; interno.add(m); return m; };
  const virabrequim = new THREE.Vector3(-0.45, 0.3, 0), cabeca = new THREE.Vector3(-0.357, 0.614, 0);
  const eixoCil = cabeca.clone().sub(virabrequim).normalize();
  const perp = new THREE.Vector3(eixoCil.y, -eixoCil.x, 0);
  const volanteM = peca(new THREE.CylinderGeometry(0.06, 0.06, 0.035, 28), "#8a9099");
  volanteM.rotation.x = Math.PI / 2; volanteM.position.copy(virabrequim);
  const pistao = peca(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 28), "#d9dde3");
  pistao.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), eixoCil);
  const biela = peca(new THREE.CylinderGeometry(0.011, 0.015, 1, 10), "#fe5804");
  const munhao = peca(new THREE.SphereGeometry(0.02, 14, 10), "#fe5804");
  const camisa = peca(new THREE.CylinderGeometry(0.054, 0.054, 0.15, 28, 1, true), "#6f7681");
  camisa.material.opacity = 0.28; camisa.material.side = THREE.DoubleSide;
  camisa.quaternion.copy(pistao.quaternion);
  camisa.position.copy(virabrequim).addScaledVector(eixoCil, 0.19);
  const faisca = peca(new THREE.SphereGeometry(0.03, 14, 10), "#ffb23a");
  root.add(interno);
  const yUp = new THREE.Vector3(0, 1, 0);
  function girarMotor(fase) {
    const r = 0.04, l = 0.13;
    const pino = virabrequim.clone().addScaledVector(eixoCil, r * Math.cos(fase)).addScaledVector(perp, r * Math.sin(fase));
    const alt = r * Math.cos(fase) + Math.sqrt(l * l - r * r * Math.sin(fase) ** 2);
    const topo = virabrequim.clone().addScaledVector(eixoCil, alt);
    pistao.position.copy(topo).addScaledVector(eixoCil, 0.02);
    biela.position.copy(pino).add(topo).multiplyScalar(0.5);
    biela.scale.y = pino.distanceTo(topo);
    biela.quaternion.setFromUnitVectors(yUp, topo.clone().sub(pino).normalize());
    munhao.position.copy(pino);
    faisca.position.copy(virabrequim).addScaledVector(eixoCil, 0.235);
    // quatro tempos: uma explosão a cada duas voltas
    const ciclo = (fase % (4 * Math.PI)) / Math.PI;
    faisca.material.opacity = ciclo < 0.35 ? 1 - ciclo / 0.35 : 0;
  }

  /* ---------- brilhos e destaque ---------- */
  const chavesPorSistema = {};
  for (const k of Object.keys(materiais)) (chavesPorSistema[k.split(":")[0]] ||= []).push(k);
  const laranja = new THREE.Color("#fe5804");
  const brilhos = {}; // chave do material -> [cor, intensidade]
  const brilho = (chave, cor, v) => { if (materiais[chave] && v > (brilhos[chave]?.[1] || 0)) brilhos[chave] = [cor, v]; };
  const tocados = new Set();

  /* ---------- animação de cada setor (passo() da referência) ---------- */
  let ultimo = null, tDemo = 0, fase = 0, vRodasAng = 0;
  function aplicar(time) {
    const dt = ultimo == null ? 0 : clamp(time - ultimo, 0, 0.1);
    ultimo = time;
    tDemo += dt;
    const t = tDemo, k = 1 - Math.exp(-dt * 6);
    const alvoE = { DD: 0, DE: 0, TD: 0, TE: 0 };
    let crem = 0, vol = 0, vRodas = 0, freio = state.brake, acel = state.throttle || 0, embr = 0, motor = 0, rpm = 0;
    switch (state.demo) {
      case "suspensao": {
        const u = t % 8;
        if (u < 4) { const h = 0.028 * Math.sin(u * Math.PI); alvoE.DD = alvoE.DE = alvoE.TD = alvoE.TE = h; }
        else { const h = 0.028 * Math.sin((u - 4) * Math.PI * 0.5); alvoE.DD = alvoE.TD = h; alvoE.DE = alvoE.TE = -h; }
        vRodas = 5;
        break;
      }
      case "direcao": { const q = Math.sin(t * 1.3); crem = 0.024 * q; vol = 1.7 * q; break; }
      case "pedais": { const u = t % 6; acel = pulso(u, 0, 1.8); freio = Math.max(freio, pulso(u, 2, 3.8)); embr = pulso(u, 4, 5.8); break; }
      case "motor": motor = 1; vRodas = 9; acel = 0.4; rpm = 4200 + 500 * Math.sin(t * 2.2); break;
      case "aero": vRodas = 14; break;
      case "giro": vRodas = 9; break;
      case "painel": rpm = 1400 + 5600 * Math.pow(Math.abs(Math.sin(t * 0.7)), 1.5); break;
    }
    // sliders da garagem e movimento da abertura somam à animação do setor
    for (const c of Object.keys(alvoE)) {
      alvoE[c] += state.heave * (c[0] === "D" ? 1 : 0.9);
      estado.curso[c] += (alvoE[c] - estado.curso[c]) * k;
    }
    // direção: state.steer é o ângulo das rodas (rad); 0,35 rad leva a cremalheira a ±24 mm
    crem += state.steer * 0.07;
    vol += state.steer * 4.9;
    estado.cremalheira += (crem - estado.cremalheira) * k;
    estado.volante += (vol - estado.volante) * k;
    estado.freio = freio;
    estado.acel = acel;
    estado.embreagem = embr;
    const ligado = state.rpm > 50;
    estado.motor = motor || (ligado ? 1 : 0);
    estado.rpm += ((ligado ? state.rpm : rpm) - estado.rpm) * k;
    vRodasAng += vRodas * dt;
    estado.rodas = state.spin + vRodasAng;
    estado.raio = state.xray > 0.04 ? 1 : 0;
    estado.explodir = ease(clamp(state.explode, 0, 1));

    /* o que aparece */
    const foco = vista.foco || (estado.raio ? MECANICA : null);
    const fantasma = [...vista.fantasma, ...(estado.raio ? ["carroceria"] : [])];
    cad.mostrar(foco, vista.some, fantasma);
    const mm = materiais["motor:motor"];
    if (mm) {
      const meio = vista.interno;
      if (mm.transparent !== meio) { mm.transparent = meio; mm.needsUpdate = true; }
      if (meio) { mm.opacity = 0.34; mm.depthWrite = false; }
    }
    interno.visible = vista.interno && state.explode < 0.02;
    if (interno.visible) { if (motor || ligado) fase += dt * (ligado ? 6 + state.rpm / 400 : 11); girarMotor(fase); }

    /* brilhos: escape, freio, luz de freio, destaque do rótulo escolhido */
    for (const k2 of Object.keys(brilhos)) delete brilhos[k2];
    brilho("motor:escape", "#ff5a12", Math.max(state.heat * 0.8, vista.interno ? 0.55 + 0.2 * Math.sin(t * 9) : 0));
    brilho("eletrica:lanterna", "#ff1a22", 0.12 + 2.2 * freio);
    brilho("freios:disco", "#ff4d10", 0.9 * freio);
    for (const [nome, h] of Object.entries(state.highlight)) {
      if (h < 0.02) continue;
      for (const s of DESTAQUE[nome] || []) for (const chave of chavesPorSistema[s] || []) if (!chave.includes(":p_")) brilho(chave, "#fe5804", 0.035 * h);
    }
    for (const chave of tocados) if (!brilhos[chave]) { materiais[chave].emissive.setScalar(0); materiais[chave].emissiveIntensity = 0; tocados.delete(chave); }
    for (const [chave, [cor, v]] of Object.entries(brilhos)) { materiais[chave].emissive.set(cor); materiais[chave].emissiveIntensity = v; tocados.add(chave); }

    cad.aplicar(time);
  }

  /* ---------- rótulos ---------- */
  const tmp = new THREE.Vector3();
  function anchorWorld(nome, alvo = tmp) {
    const a = ANCORAS[nome];
    const d = EXPLOSAO[a.s] || [0, 0, 0];
    const e = estado.explodir;
    return alvo.set(a.p[0] + d[0] * e, a.p[1] + d[1] * e, a.p[2] + d[2] * e).applyMatrix4(root.matrixWorld);
  }

  /* ---------- pintura: refaz as cores do desenho da camuflagem ---------- */
  const mapas = [...new Set(Object.entries(materiais).filter(([k, m]) => k.includes(":p_") && m.map && m.map.image && m.map.image.getContext).map(([, m]) => m.map))];
  const originais = new Map();
  function setPaint(nome) {
    const P = PINTURAS[nome] || null;
    for (const mapa of mapas) {
      const c = mapa.image, g = c.getContext("2d");
      if (!originais.has(mapa)) originais.set(mapa, g.getImageData(0, 0, c.width, c.height));
      const orig = originais.get(mapa);
      if (!P) { g.putImageData(orig, 0, 0); mapa.needsUpdate = true; continue; }
      const dst = g.createImageData(orig.width, orig.height);
      const nova = [rgb(P.base), rgb(P.laranja), rgb(P.cinza), rgb(P.cinza)];
      const velha = [ORIGINAL.base, ORIGINAL.laranja, ORIGINAL.cinza1, ORIGINAL.cinza2];
      const w = [0, 0, 0, 0];
      for (let i = 0; i < orig.data.length; i += 4) {
        let soma = 0;
        for (let j = 0; j < 4; j++) {
          const dr = orig.data[i] - velha[j][0], dg = orig.data[i + 1] - velha[j][1], db = orig.data[i + 2] - velha[j][2];
          const d2 = dr * dr + dg * dg + db * db;
          w[j] = 1 / (1 + (d2 * d2) / 4e5);
          soma += w[j];
        }
        let r = 0, gg = 0, b = 0;
        for (let j = 0; j < 4; j++) { const f = w[j] / soma; r += nova[j][0] * f; gg += nova[j][1] * f; b += nova[j][2] * f; }
        dst.data[i] = r; dst.data[i + 1] = gg; dst.data[i + 2] = b; dst.data[i + 3] = orig.data[i + 3];
      }
      g.putImageData(dst, 0, 0);
      mapa.needsUpdate = true;
    }
  }

  /* ---------- prévia de patrocínio: adesivo na lateral direita ---------- */
  const placa = { canvas: document.createElement("canvas"), slot: false, img: null };
  placa.canvas.width = 640; placa.canvas.height = 320;
  const texPlaca = new THREE.CanvasTexture(placa.canvas);
  texPlaca.colorSpace = THREE.SRGBColorSpace;
  texPlaca.anisotropy = 4;
  const adesivo = new THREE.Mesh(
    new THREE.PlaneGeometry(SLOT.w, SLOT.h),
    new THREE.MeshStandardMaterial({ map: texPlaca, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
  );
  adesivo.position.set(...SLOT.pos);
  adesivo.userData = { sistema: "carroceria" };
  adesivo.visible = false;
  root.add(adesivo);
  function desenharAdesivo() {
    const { canvas } = placa, g = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
    g.clearRect(0, 0, W, H);
    if (placa.img) {
      g.fillStyle = "#f4f4f2";
      g.beginPath(); g.roundRect(0, 0, W, H, 22); g.fill();
      const im = placa.img, k = Math.min((W - 60) / im.width, (H - 50) / im.height);
      g.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
    } else if (placa.slot) {
      g.fillStyle = "rgba(10,10,12,.86)";
      g.beginPath(); g.roundRect(0, 0, W, H, 22); g.fill();
      g.setLineDash([22, 14]); g.lineWidth = 6; g.strokeStyle = "#fe5804";
      g.beginPath(); g.roundRect(14, 14, W - 28, H - 28, 14); g.stroke();
      g.fillStyle = "#fe5804"; g.textAlign = "center"; g.textBaseline = "middle";
      g.font = 'italic 800 84px "Barlow Condensed", Arial Narrow, sans-serif';
      g.fillText("SUA MARCA", W / 2, H * 0.4);
      g.fillText("AQUI", W / 2, H * 0.72);
    }
    texPlaca.needsUpdate = true;
    adesivo.visible = !!(placa.img || placa.slot);
  }

  return {
    root,
    state,
    apply: aplicar,
    anchorWorld,
    anchors: ANCORAS,
    estado,
    materiais,
    setPaint,
    setVista(v) { vista = { foco: null, some: [], fantasma: [], interno: false, ...v }; },
    setSponsor(img) { placa.img = img; desenharAdesivo(); },
    setSponsorSlot(on) { if (placa.slot === on) return; placa.slot = on; desenharAdesivo(); },
    // perfil da carenagem em planta, para o fluxo de ar: x, meia-largura e altura do topo
    bodyProfile: [[-0.21, 0.3, 0.6], [0.2, 0.31, 0.66], [0.62, 0.25, 0.77], [0.9, 0.23, 0.72], [1.36, 0.2, 0.55], [1.82, 0.12, 0.35]].map(([x, w, yt]) => ({ x, w, yt })),
    dispose() {},
  };
}
