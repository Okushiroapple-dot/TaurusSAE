/*
 * Textos, enquadramentos e o que mostrar de cada sistema do carro na garagem 3D.
 * cam: posição da câmera e ponto para onde ela olha (metros).
 * vista: o que mostrar (foco), esconder (some) e deixar translúcido (fantasma) no TR-04 do CAD.
 * estado: xray, air, brake, heat e demo (animação do setor, ver tr04.js).
 */

/* enquadramento dado em (giro, inclinação, distância relativa, alvo), como em referencia/modelo_360.html */
const enquadra = (th, ph, r, alvo, base = 6) => ({
  pos: [alvo[0] + base * r * Math.sin(ph) * Math.sin(th), Math.max(0.06, alvo[1] + base * r * Math.cos(ph)), alvo[2] + base * r * Math.sin(ph) * Math.cos(th)],
  tgt: alvo,
});

const CARENAGEM = ["carroceria", "aero", "cockpit"];

export const PARTS = {
  chassi: {
    nome: "Chassi tubular",
    texto: "Treliça de tubos de aço soldados, com santantônio, estrutura frontal e atenuador de impacto. O arco principal e o frontal protegem o piloto numa capotagem e a estrutura lateral absorve impactos. O regulamento fixa diâmetro e espessura mínimos para cada tubo.",
    cam: enquadra(0.85, 1.12, 0.92, [0.1, 0.45, 0]),
    estado: {},
    vista: { some: ["carroceria", "aero", "motor", "eletrica", "transmissao", "rodas", "freios", "suspensao", "direcao", "cockpit"] },
  },
  suspensao: {
    nome: "Suspensão duplo A com pullrod",
    texto: "Duas bandejas em A seguram cada roda. Um tirante (pullrod) liga a parte de cima da manga a um balancim preso embaixo do chassi, e o balancim comprime o amortecedor. A geometria das bandejas define quanto a roda inclina nas curvas.",
    cam: enquadra(1.18, 1.3, 0.62, [0.55, 0.35, 0]),
    estado: { demo: "suspensao" },
    vista: { some: CARENAGEM, fantasma: ["motor", "eletrica"] },
  },
  freios: {
    nome: "Freios",
    texto: "Discos nas quatro rodas e dois circuitos hidráulicos independentes, como pede o regulamento. Na inspeção técnica o carro precisa travar as quatro rodas numa frenagem em linha reta.",
    cam: { pos: [1.5, 0.55, 1.6], tgt: [0.8, 0.25, 0.55] },
    estado: { brake: 1 },
    vista: { foco: ["freios", "rodas", "suspensao"] },
  },
  powertrain: {
    nome: "Motor",
    texto: "Monocilíndrico BMW G650GS montado atrás do piloto, com o câmbio sequencial do próprio motor. O radiador fica exposto no lado esquerdo. Nas mangueiras, a água quente (laranja) vai ao radiador e volta fria (azul) para a bomba. O pistão e a manivela são ilustrativos.",
    cam: enquadra(3.65, 1.12, 0.52, [-0.58, 0.4, 0]),
    estado: { demo: "motor" },
    vista: { some: CARENAGEM, fantasma: ["eletrica", "direcao", "suspensao", "cockpit", "rodas", "freios"], interno: true },
  },
  admissao: {
    nome: "Admissão e restritor",
    texto: "Todo o ar que o motor respira passa por um restritor de 20 mm de diâmetro (19 mm com etanol) antes de chegar ao plenum. É ele que limita a potência de todos os carros da categoria.",
    cam: { pos: [-1.6, 1.6, 1.2], tgt: [-0.6, 0.72, 0] },
    estado: {},
    vista: { some: CARENAGEM, fantasma: ["eletrica", "direcao", "suspensao", "cockpit", "rodas", "freios", "chassi"] },
  },
  escape: {
    nome: "Escape",
    texto: "O coletor leva os gases do cilindro até o silencioso. Antes de andar na pista o carro passa por um teste de ruído.",
    cam: { pos: [-2.1, 0.9, -1.6], tgt: [-0.9, 0.35, -0.2] },
    estado: { heat: 0.8 },
    vista: { some: CARENAGEM, fantasma: ["eletrica", "direcao", "suspensao", "cockpit", "freios", "chassi"] },
  },
  transmissao: {
    nome: "Transmissão final",
    texto: "Uma corrente leva o torque do pinhão do motor até a coroa no diferencial flutuante, que divide a força entre as rodas traseiras pelos semieixos.",
    cam: { pos: [-1.5, 0.7, -1.5], tgt: [-0.65, 0.22, -0.05] },
    estado: { demo: "giro" },
    vista: { some: CARENAGEM, fantasma: ["motor", "eletrica", "direcao", "suspensao", "cockpit", "freios", "chassi"] },
  },
  aero: {
    nome: "Pacote aerodinâmico",
    texto: "Asa dianteira, com a ponta do bico avançando até a frente dela, e asa traseira de dois elementos. Elas geram força para baixo e aumentam a aderência nas curvas, com o custo de mais arrasto nas retas. Os traços mostram o ar passando pelo carro (ilustrativo, não é CFD).",
    cam: enquadra(0.28, 1.4, 1.02, [0.1, 0.55, 0]),
    estado: { air: 1, demo: "aero" },
    vista: { foco: ["aero", "carroceria", "rodas"] },
  },
  cockpit: {
    nome: "Cockpit e painel",
    texto: "Visão do piloto: volante esportivo e a tela da FuelTech FT450 com rotação, marcha, temperatura do motor, TPS, MAP, lambda e bateria (valores ilustrativos). A injeção programável fica no próprio painel.",
    cam: enquadra(-Math.PI / 2, 0.8, 0.17, [0.54, 0.65, 0]),
    estado: { demo: "painel" },
    vista: { some: ["cockpit"] },
  },
  direcao: {
    nome: "Direção",
    texto: "Volante, eixo intermediário, caixa de pinhão e cremalheira, tirantes e terminais na manga de eixo.",
    cam: enquadra(1.15, 0.55, 0.52, [0.72, 0.32, 0]),
    estado: { demo: "direcao" },
    vista: { some: CARENAGEM, fantasma: ["motor", "eletrica", "transmissao"] },
  },
  pedais: {
    nome: "Pedal box",
    texto: "Acelerador (direita), freio (centro, com balance bar e dois cilindros mestres) e embreagem (esquerda).",
    cam: enquadra(0.35, 1.05, 0.2, [1.18, 0.26, 0]),
    estado: { demo: "pedais" },
    vista: { some: CARENAGEM, fantasma: ["motor", "eletrica", "direcao", "suspensao", "rodas", "chassi", "transmissao"] },
  },
  eletrica: {
    nome: "Elétrica",
    texto: "Injeção programável FuelTech FT450 (no painel), caixa de relés e fusíveis, bateria, chave geral, retificador, painel e luz de freio.",
    cam: enquadra(0.9, 0.75, 0.55, [0.35, 0.5, 0]),
    estado: { brake: 0 },
    vista: { some: ["carroceria", "aero"], foco: ["eletrica"] },
  },
};

export const VIEWS = {
  "34": { pos: [3.4, 1.45, 3.6], tgt: [0, 0.38, 0] },
  lado: { pos: [0.1, 0.75, 5.4], tgt: [0, 0.45, 0] },
  frente: { pos: [5.0, 0.8, 0.01], tgt: [0, 0.4, 0] },
  topo: { pos: [0.01, 6.0, 0.02], tgt: [0, 0.3, 0] },
  tras: { pos: [-3.6, 1.6, -2.8], tgt: [-0.2, 0.45, 0] },
};
