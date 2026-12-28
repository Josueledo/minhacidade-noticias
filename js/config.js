/* Configuração do portal. É o único arquivo que precisa mudar para trocar cidade, contatos ou projeto do Firebase. */
const SITE = {
  demo: false,
  name: "Central Carlos Chagas",
  city: "Carlos Chagas",
  /* Deixe vazio o que ainda não existe: o portal esconde o contato. */
  newsroomEmail: "", newsroomPhone: "(33) 98871-1659",
  salesEmail: "", salesPhone: "(33) 98871-1659",
  whatsapp: "5533988711659", /* só números, com 55 e DDD */
  instagram: "", /* perfil do portal, sem @. Vazio esconde os botões do Instagram até o perfil novo existir. */
  /* Mude a versão sempre que alterar os Termos ou a Política de Privacidade. */
  termsVersion: "2026-12-19b", termsDate: "19 de dezembro de 2026",
};

/* Firebase: Configurações do projeto > Seus apps > Configuração do SDK.
   Esses valores são públicos por natureza. Quem protege os dados são as regras em firestore.rules. */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCFMNAelahEiqUUctbi6G6vYu9Qjjx3OMA",
  authDomain: "chat-app-cda8b.firebaseapp.com",
  projectId: "chat-app-cda8b",
  appId: "1:339833981415:web:f1a5e4c33787667d131542",
};

const CATEGORIES = [
  { name: "Cidade", icon: "city" },
  { name: "Trânsito", icon: "car" },
  { name: "Saúde", icon: "health" },
  { name: "Educação", icon: "school" },
  { name: "Esporte", icon: "sport" },
  { name: "Cultura", icon: "culture" },
  { name: "Economia", icon: "money" },
  { name: "Comunidade", icon: "users" },
];

/* Fotos prontas oferecidas no editor (só na demonstração). */
const GALLERY = [];

/* Utilidade Pública (aba Utilidade Pública). Para atualizar plantão, telefones ou horários, edite só aqui.
   Números curtos (190, 192...) viram ligação direta; os demais recebem o DDI automaticamente. */
const UTILITY = {
  police: {
    title: "Contato Direto da Polícia em Carlos Chagas",
    text: "Em emergências ligue <b>190</b>. Caso o 190 esteja temporariamente indisponível, acione os números alternativos oficiais da PMMG abaixo ou faça denúncias anônimas pelo <b>181</b>.",
    buttons: [["Emergência 24h", "190", "alert"], ["Se 190 não funcionar", "(33) 3621-5961", "white"], ["Se 190 não funcionar", "(33) 3621-4966", "white"], ["Disque denúncia", "181", "blue"]],
  },
  pharmacy: {
    note: "Rodízio semanal — confirme o plantão por telefone",
    name: "Farmácia Indiana — Centro",
    address: "Praça Getúlio Vargas, nº 10 — Centro, Carlos Chagas - MG",
    schedule: "Escala de revezamento local (confirme o plantão da noite por telefone)",
    phone: "(33) 3624-3066",
    list: [["Farmácia Indiana", "Praça Getúlio Vargas, 10 — Centro", "(33) 3624-3066"], ["Farmácia Central (Rede Inova)", "Rua Benedito Valadares, 11 — Centro", "(33) 3624-2641"]],
  },
  phones: [
    ["Polícia Militar (Emergência)", "Atendimento 24h · PMMG Carlos Chagas", "190"],
    ["PMMG Carlos Chagas (Alternativo 1)", "Usar caso o 190 não funcione", "(33) 3621-5961"],
    ["PMMG Carlos Chagas (Alternativo 2)", "Usar caso o 190 não funcione", "(33) 3621-4966"],
    ["Disque Denúncia Unificado (DDU)", "Denúncia anônima e sigilosa 24 horas", "181"],
    ["Delegacia de Polícia Civil", "Rua Helvécio Ribeiro, 140 — Bairro Colina Verde", "(33) 3624-1800"],
    ["SAMU (Urgência Médica)", "Emergências clínicas e acidentes 24 horas", "192"],
    ["Corpo de Bombeiros", "Resgate, incêndios e salvamento", "193"],
    ["Defesa Civil", "Alagamentos, deslizamentos e riscos", "199"],
    ["Central de Atendimento à Mulher", "Violência contra a mulher, 24 horas", "180"],
    ["CVV", "Apoio emocional e prevenção do suicídio, 24 horas", "188"],
  ],
  buses: [
    ["Carlos Chagas → Nanuque", "Viação Riodoce · Saídas diárias (~1h de viagem)", "04:00 · 06:30 · 14:00 · 17:45 · 21:10"],
    ["Carlos Chagas → Teófilo Otoni", "Viação Riodoce / Elite Bus · Saídas diárias (~2h de viagem)", "04:35 e saídas ao longo do dia (confirmar no guichê)"],
  ],
  station: ["Terminal Rodoviário de Carlos Chagas", "Av. Frei Simeão, 540 — Centro · Consulte horários extras em feriados"],
};
