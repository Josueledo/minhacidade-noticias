/* Configuração do portal. É o único arquivo que precisa mudar para trocar cidade, contatos ou projeto do Firebase. */
const SITE = {
  demo: false,
  name: "CarlosChagas Notícias",
  city: "Carlos Chagas",
  /* Deixe vazio o que ainda não existe: o portal esconde o contato. */
  newsroomEmail: "", newsroomPhone: "(33) 98871-1659",
  salesEmail: "", salesPhone: "(33) 98871-1659",
  whatsapp: "5533988711659", /* só números, com 55 e DDD */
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
