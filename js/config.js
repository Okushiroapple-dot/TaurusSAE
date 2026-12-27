/*
 * ============================================================
 *  TAURUS RACING · CONFIGURAÇÃO DO SITE
 * ============================================================
 *  Tudo o que muda com frequência fica aqui: contatos, membros,
 *  patrocinadores, fotos, linha do tempo e ficha técnica.
 *  Não precisa mexer no HTML para atualizar o site.
 *
 *  Regra geral: se um campo ficar vazio ("" ou []), a seção
 *  correspondente se adapta sozinha (esconde a lista ou mostra
 *  um convite no lugar).
 * ============================================================
 */

window.TAURUS = {
  equipe: {
    nome: "Taurus Racing",
    universidade: "Universidade Federal do Triângulo Mineiro",
    sigla: "UFTM",
    cidade: "Uberaba · MG",
    fundacao: 2015,
    numeroCarro: 38,
    // Endereço do campus de engenharia (ICTE). Ajuste se a oficina for em outro lugar.
    endereco: "ICTE/UFTM · Av. Dr. Randolfo Borges Júnior, 1400 · Univerdecidade · Uberaba/MG",
    // Logo original em SVG (ex: "assets/img/logo-taurus.svg"). Quando preenchido, entra no rodapé
    // de todas as páginas. Vazio, o rodapé usa assets/img/letreiro-g.webp.
    logoSvg: "",
  },

  contato: {
    // Coloque o e-mail oficial da equipe. Enquanto estiver vazio,
    // os botões de contato levam para o Instagram.
    email: "",
    whatsapp: "", // só números com DDI, ex: "5534999999999"
    instagram: "https://www.instagram.com/taurusracingfsae/",
    instagramUser: "@taurusracingfsae",
    facebook: "https://www.facebook.com/taurusracingfsae/",
    linkedin: "https://www.linkedin.com/company/taurus-racing-formula-sae-uftm",
    // Opcional: endpoint do Formspree (https://formspree.io). Só é usado se o
    // Firebase (abaixo) não estiver configurado ou falhar.
    formEndpoint: "",
    // Link do media kit / proposta de patrocínio em PDF (ex: "assets/midia-kit.pdf").
    midiaKit: "",
  },

  /*
   * Linha do tempo. Adicione novos marcos no fim da lista.
   * destaque: true deixa o card em vermelho.
   */
  linhaDoTempo: [
    {
      ano: "2015",
      titulo: "Fundação",
      texto:
        "Alunos de engenharia da UFTM montam a equipe para disputar a Fórmula SAE Brasil, a competição de carros tipo fórmula projetados e construídos por universitários.",
    },
    {
      ano: "2018",
      titulo: "TR1 na pista",
      texto:
        "O TR1, primeiro carro da equipe, disputa a Fórmula SAE Brasil e termina em 37º lugar na classificação geral.",
      destaque: true,
    },
    {
      ano: "TR2",
      titulo: "Segundo protótipo",
      texto:
        "Com o que aprendeu no TR1, a equipe projeta e constrói o TR2 para voltar às competições nacionais.",
    },
    {
      ano: "2025",
      titulo: "21ª Fórmula SAE Brasil",
      texto:
        "A Taurus Racing disputa a 21ª edição na categoria combustão, com o carro número 39.",
      destaque: true,
    },
    {
      ano: "2026",
      titulo: "Novo ciclo de projeto",
      texto:
        "A equipe segue na oficina da UFTM preparando a próxima temporada. Os bastidores saem primeiro no Instagram.",
    },
  ],

  /*
   * Ficha técnica do carro. Preencha "valor" com os números reais
   * do protótipo atual (ex.: "Aço SAE 4130", "600 cm³"). Na garagem 3D,
   * ao clicar em Chassi, Suspensão, Motor, Transmissão ou Freios,
   * o valor aparece no painel como "No carro da equipe: ...".
   */
  carro: {
    nome: "TR-04",
    numero: "38",
    categoria: "Fórmula SAE · Combustão",
    ficha: [
      { rotulo: "Chassi", valor: "", texto: "Treliça de tubos de aço soldados, com arcos de proteção e atenuador de impacto conforme o regulamento." },
      { rotulo: "Suspensão", valor: "", texto: "Duplo A nas quatro rodas com pullrod e balancim comprimindo o amortecedor, geometria calculada para o traçado travado das provas." },
      { rotulo: "Motor", valor: "", texto: "Motor de motocicleta, limitado por restritor de admissão exigido pela regra." },
      { rotulo: "Transmissão", valor: "", texto: "Câmbio sequencial do próprio motor e transmissão final por corrente." },
      { rotulo: "Freios", valor: "", texto: "Disco nas quatro rodas, com duplo circuito hidráulico e balanço ajustável." },
      { rotulo: "Peso", valor: "", texto: "" },
    ],
  },

  /*
   * Fotos reais da equipe. Coloque o arquivo em assets/img/fotos/ e preencha src e alt.
   * Com src vazio, o espaço não aparece no site. As fotos entram sem filtro.
   *   legenda: opcional, aparece embaixo da foto;
   *   foco: opcional, ponto que não pode ser cortado (ex: "50% 30%"; o padrão é o centro).
   */
  fotos: {
    equipe: { src: "", alt: "", legenda: "", foco: "" },   // equipe com o carro: topo de Integrantes
    oficina: { src: "", alt: "", legenda: "", foco: "" },  // solda ou usinagem: início e topo de Faça parte
    montagem: { src: "", alt: "", legenda: "", foco: "" }, // montagem do carro: Faça parte
    pista: { src: "", alt: "", legenda: "", foco: "" },    // carro na pista: topo de Competição
    camiseta: { src: "", alt: "", legenda: "", foco: "" }, // alguém da equipe usando a camiseta: início e Integrantes
  },

  /*
   * Integrantes (página integrantes.html).
   * departamentos: a ordem aqui é a ordem na página.
   * membros: só pessoas reais, uma linha por pessoa. Com a lista vazia, a página mostra
   *   só os departamentos e o que cada um faz.
   *   departamento = id de um dos departamentos; diretor: true põe a pessoa no começo;
   *   foto: retrato em assets/img/equipe/ (sem foto, aparece só o nome); linkedin é opcional.
   * Exemplo:
   *   { nome: "", cargo: "", departamento: "chassi", curso: "", periodo: "", diretor: false, foto: "", linkedin: "" },
   */
  departamentos: [
    { id: "lideranca", nome: "Liderança", descricao: "Coordena a equipe inteira: cronograma da temporada, decisões técnicas, relação com a universidade e com os patrocinadores." },
    { id: "chassi", nome: "Chassi e ergonomia", descricao: "Estrutura tubular, arcos de proteção, atenuador de impacto, banco e posição do piloto." },
    { id: "suspensao", nome: "Suspensão e direção", descricao: "Geometria, cinemática, amortecedores, cubos, mangas de eixo e caixa de direção." },
    { id: "powertrain", nome: "Powertrain", descricao: "Motor, admissão com restritor, escape, arrefecimento, combustível e transmissão." },
    { id: "freios", nome: "Freios", descricao: "Discos, pinças, cilindros mestres e o balanço de frenagem que o piloto ajusta." },
    { id: "eletronica", nome: "Eletrônica e dados", descricao: "Chicote, painel, sensores e aquisição de dados para entender o carro em pista." },
    { id: "aerodinamica", nome: "Aerodinâmica e carenagem", descricao: "Formas da carroceria e das asas, estudadas em CFD e fabricadas em compósito." },
    { id: "gestao", nome: "Gestão e custos", descricao: "Cronograma, compras, relatório de custos e o plano de negócios apresentado na competição." },
    { id: "marketing", nome: "Marketing e patrocínio", descricao: "Redes sociais, identidade visual, relacionamento com empresas e captação de recursos." },
  ],
  membros: [],

  /*
   * Patrocinadores e apoiadores atuais ("Quem já apoia", na home e em Patrocínio).
   * Só entram marcas confirmadas pela equipe. Com a lista vazia, a seção não aparece.
   * cota: "diamante" | "ouro" | "prata" | "apoio"
   * Exemplo:
   *   { nome: "Empresa X", logo: "assets/img/patrocinadores/empresa-x.svg", site: "https://...", cota: "ouro" },
   */
  patrocinadores: [],

  /*
   * Galeria. Coloque as fotos em assets/img/galeria/ e liste aqui.
   * Enquanto a lista estiver vazia, a seção mostra um atalho para o Instagram.
   * Exemplo:
   *   { src: "assets/img/galeria/chassi.jpg", legenda: "Soldagem do chassi" },
   */
  galeria: [
    // imagens do TR-04 geradas a partir do modelo 3D da equipe; troque por fotos reais quando houver
    { src: "assets/img/carro/tr04-xray.webp", legenda: "TR-04 em 3D: raio-X, com chassi, motor e suspensão por dentro da carenagem" },
    { src: "assets/img/carro/tr04-explodido.webp", legenda: "TR-04 em 3D: vista explodida" },
    { src: "assets/img/carro/tr04-lado.webp", legenda: "TR-04 em 3D: vista lateral" },
    { src: "assets/img/carro/tr04-frente.webp", legenda: "TR-04 em 3D: de frente, com a asa dianteira" },
    { src: "assets/img/carro/tr04-tras.webp", legenda: "TR-04 em 3D: por trás, com a asa traseira" },
    { src: "assets/img/carro/tr04-cima.webp", legenda: "TR-04 em 3D: visto de cima" },
  ],

  // Processo seletivo: aberto = true mostra o formulário como "inscrições abertas".
  processoSeletivo: {
    aberto: false,
    texto:
      "Todo semestre a equipe abre vagas para alunos da UFTM. Deixe seu contato e avisamos quando as inscrições começarem.",
  },

  /*
   * Firebase (projeto taurus-racing). Os formulários "Faça parte" e "Fale com
   * a Taurus" gravam no Firestore, nas coleções "inscricoes" e "mensagens".
   * Cole aqui a configuração do app da Web (console do Firebase → Configurações
   * do projeto → Geral → Seus apps → SDK setup and configuration → Config).
   * Esses valores são públicos; quem protege os dados são as regras em firestore.rules.
   * Com apiKey vazio, o site no Firebase Hosting pega a configuração sozinho, mas a
   * cópia no GitHub Pages precisa dela preenchida para gravar no Firestore.
   */
  firebase: {
    apiKey: "",
    authDomain: "taurus-racing.firebaseapp.com",
    projectId: "taurus-racing",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
  },
};
