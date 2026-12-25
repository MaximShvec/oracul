export const locales = ["pt-BR", "es", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "pt-BR";

const ptBR = {
  "home.title": "Oracul",
  "home.metaTitle": "Oracul — Tarô online, sonhos e mapa astral",
  "home.description":
    "Converse com Luna e Dante: tiragem de tarô online, significado dos sonhos, mapa astral e compatibilidade amorosa. Comece grátis, sem cadastro.",
  "home.lead": "Tarô, sonhos e mapa astral em uma conversa com quem sabe ouvir.",
  "home.cta": "Conversar agora",
  "home.ctaNote": "Grátis para começar, sem cadastro",
  "home.opening": "Abrindo o véu…",
  "home.portraitAlt.luna": "Luna, a taróloga do Oracul",
  "home.portraitAlt.dante": "Dante, o astrólogo do Oracul",
  "home.featuresTitle": "O que você pode perguntar",
  "home.tarot.title": "Tarô online",
  "home.tarot.text":
    "Faça uma pergunta sobre amor, trabalho ou um momento difícil. As cartas são tiradas na hora e explicadas uma a uma.",
  "home.dreams.title": "Significado dos sonhos",
  "home.dreams.text":
    "Conte o que sonhou, com cobra, água, dente ou alguém do passado, e receba uma leitura dos símbolos.",
  "home.natal.title": "Mapa astral",
  "home.natal.text":
    "Informe data, hora e cidade de nascimento para ver Sol, Lua, ascendente e casas, com uma interpretação em português claro.",
  "home.compat.title": "Compatibilidade amorosa",
  "home.compat.text":
    "Compare o seu mapa com o de outra pessoa e veja onde vocês combinam e onde há atrito.",
  "home.charactersTitle": "Quem vai falar com você",
  "home.luna.text": "Lê as cartas e os sonhos. Fala de intuição e do que se sente.",
  "home.dante.text": "Lê o céu. Fala de ciclos, planetas e do que está em movimento.",
  "home.faqTitle": "Perguntas frequentes",
  "home.faq1.q": "O Oracul é grátis?",
  "home.faq1.a":
    "Sim, dá para começar sem pagar e sem criar conta. É só escolher com quem falar.",
  "home.faq2.q": "Luna e Dante são pessoas reais?",
  "home.faq2.a":
    "Não. São personagens com inteligência artificial, criados para entretenimento.",
  "home.faq3.q": "Preciso saber a hora em que nasci?",
  "home.faq3.a":
    "Não. Sem a hora, o mapa mostra os planetas e os signos, mas não o ascendente nem as casas.",
  "home.closing": "Sua primeira pergunta já pode ser feita.",
  "pwa.name": "Oracul — Tarô, sonhos e mapa astral",
  "pwa.screenshotWelcome": "Luna e Dante esperam por você",
  "pwa.screenshotCards": "Tarô com cartas ilustradas",
  "offline.title": "As estrelas estão fora de alcance…",
  "offline.lead": "Sem sinal, o oráculo fica em silêncio. Volte quando a conexão voltar.",
  "offline.retry": "Tentar de novo",
  "guide.nav": "Guia do Oracul",
  "guide.breadcrumb": "Você está em",
  "guide.home": "Início",
  "guide.cards": "Cartas de tarô",
  "guide.dreams": "Significado dos sonhos",
  "guide.note":
    "Texto criado com apoio de inteligência artificial, para reflexão e entretenimento. Não substitui orientação profissional.",
  "guide.cardsTitle": "Significado das 78 cartas de tarô",
  "guide.cardsLead":
    "Veja o que cada carta diz sobre amor, sentimentos e trabalho, como ela muda quando sai invertida e se a resposta tende ao sim ou ao não.",
  "guide.major": "Arcanos maiores",
  "guide.cardTitle": "no tarô",
  "guide.cardMeta": "significado no amor, invertida e sim ou não",
  "guide.keywords": "Palavras-chave",
  "guide.love": "No amor",
  "guide.feelings": "O que a pessoa sente por você",
  "guide.work": "No trabalho e no dinheiro",
  "guide.reversed": "Carta invertida",
  "guide.advice": "Conselho da carta",
  "guide.yesNo": "Sim ou não?",
  "guide.cardCta":
    "Uma carta sozinha conta só uma parte. Faça a sua pergunta e a Luna tira as cartas para você.",
  "guide.cardButton": "Tirar cartas com a Luna",
  "guide.moreCards": "Outras cartas",
  "guide.allCards": "Ver todas as cartas",
  "guide.dreamsTitle": "Significado dos sonhos",
  "guide.dreamsLead":
    "Encontre o símbolo do seu sonho e veja o que ele costuma representar em cada situação. Nenhum sonho prevê o futuro: ele fala de você agora.",
  "guide.dreamMeta": "o que significa em cada situação",
  "guide.variants": "O que muda em cada sonho",
  "guide.dreamQuestion": "Pergunta para refletir",
  "guide.dreamCta":
    "O seu sonho tem detalhes que só você viu. Conte para a Luna e receba uma leitura feita para ele.",
  "guide.dreamButton": "Contar meu sonho",
  "guide.moreDreams": "Outros sonhos",
  "guide.allDreams": "Ver todos os sonhos",
  "guide.dreams.animais": "Animais",
  "guide.dreams.natureza": "Natureza",
  "guide.dreams.corpo": "Corpo",
  "guide.dreams.pessoas": "Pessoas e relações",
  "guide.dreams.objetos": "Objetos e situações",
  "legal.terms": "Termos de uso",
  "legal.privacy": "Política de privacidade",
  "legal.entertainment": "Aviso de entretenimento",
  "legal.deleteAccount": "Excluir conta",
  "legal.back": "Voltar ao Oracul",
} as const;

export type MessageKey = keyof typeof ptBR;

const messages = {
  "pt-BR": ptBR,
  es: {
    "home.title": "Oracul",
    "home.metaTitle": "Oracul — Tarot online, sueños y carta astral",
    "home.description":
      "Conversa con Luna y Dante: tirada de tarot online, significado de los sueños, carta astral y compatibilidad amorosa. Empieza gratis, sin registrarte.",
    "home.lead":
      "Tarot, sueños y carta astral en una conversación con quien sabe escuchar.",
    "home.cta": "Conversar ahora",
    "home.ctaNote": "Gratis para empezar, sin registro",
    "home.opening": "Abriendo el velo…",
    "home.portraitAlt.luna": "Luna, la tarotista de Oracul",
    "home.portraitAlt.dante": "Dante, el astrólogo de Oracul",
    "home.featuresTitle": "Qué puedes preguntar",
    "home.tarot.title": "Tarot online",
    "home.tarot.text":
      "Haz una pregunta sobre el amor, el trabajo o un momento difícil. Las cartas se sacan en el momento y se explican una a una.",
    "home.dreams.title": "Significado de los sueños",
    "home.dreams.text":
      "Cuenta lo que soñaste, con serpientes, agua, dientes o alguien del pasado, y recibe una lectura de los símbolos.",
    "home.natal.title": "Carta astral",
    "home.natal.text":
      "Indica fecha, hora y ciudad de nacimiento para ver Sol, Luna, ascendente y casas, con una interpretación clara.",
    "home.compat.title": "Compatibilidad amorosa",
    "home.compat.text":
      "Compara tu carta con la de otra persona y mira dónde coinciden y dónde hay roces.",
    "home.charactersTitle": "Quién hablará contigo",
    "home.luna.text":
      "Lee las cartas y los sueños. Habla de intuición y de lo que se siente.",
    "home.dante.text":
      "Lee el cielo. Habla de ciclos, planetas y de lo que está en movimiento.",
    "home.faqTitle": "Preguntas frecuentes",
    "home.faq1.q": "¿Oracul es gratis?",
    "home.faq1.a":
      "Sí, puedes empezar sin pagar y sin crear una cuenta. Solo elige con quién hablar.",
    "home.faq2.q": "¿Luna y Dante son personas reales?",
    "home.faq2.a":
      "No. Son personajes con inteligencia artificial, creados para el entretenimiento.",
    "home.faq3.q": "¿Necesito saber la hora en que nací?",
    "home.faq3.a":
      "No. Sin la hora, la carta muestra los planetas y los signos, pero no el ascendente ni las casas.",
    "home.closing": "Ya puedes hacer tu primera pregunta.",
    "pwa.name": "Oracul — Tarot, sueños y carta astral",
    "pwa.screenshotWelcome": "Luna y Dante te esperan",
    "pwa.screenshotCards": "Tarot con cartas ilustradas",
    "offline.title": "Las estrellas están fuera de alcance…",
    "offline.lead":
      "Sin señal, el oráculo guarda silencio. Vuelve cuando regrese la conexión.",
    "offline.retry": "Intentar de nuevo",
    "guide.nav": "Guía de Oracul",
    "guide.breadcrumb": "Estás en",
    "guide.home": "Inicio",
    "guide.cards": "Cartas de tarot",
    "guide.dreams": "Significado de los sueños",
    "guide.note":
      "Texto creado con apoyo de inteligencia artificial, para la reflexión y el entretenimiento. No sustituye la orientación profesional.",
    "guide.cardsTitle": "Significado de las 78 cartas de tarot",
    "guide.cardsLead":
      "Descubre qué dice cada carta sobre el amor, los sentimientos y el trabajo, cómo cambia invertida y si la respuesta tiende al sí o al no.",
    "guide.major": "Arcanos mayores",
    "guide.cardTitle": "en el tarot",
    "guide.cardMeta": "significado en el amor, invertida y sí o no",
    "guide.keywords": "Palabras clave",
    "guide.love": "En el amor",
    "guide.feelings": "Lo que la persona siente por ti",
    "guide.work": "En el trabajo y el dinero",
    "guide.reversed": "Carta invertida",
    "guide.advice": "Consejo de la carta",
    "guide.yesNo": "¿Sí o no?",
    "guide.cardCta":
      "Una carta sola cuenta solo una parte. Haz tu pregunta y Luna saca las cartas para ti.",
    "guide.cardButton": "Sacar cartas con Luna",
    "guide.moreCards": "Otras cartas",
    "guide.allCards": "Ver todas las cartas",
    "guide.dreamsTitle": "Significado de los sueños",
    "guide.dreamsLead":
      "Encuentra el símbolo de tu sueño y mira qué suele representar en cada situación. Ningún sueño predice el futuro: habla de ti ahora.",
    "guide.dreamMeta": "qué significa en cada situación",
    "guide.variants": "Qué cambia en cada sueño",
    "guide.dreamQuestion": "Pregunta para reflexionar",
    "guide.dreamCta":
      "Tu sueño tiene detalles que solo tú viste. Cuéntaselo a Luna y recibe una lectura hecha para él.",
    "guide.dreamButton": "Contar mi sueño",
    "guide.moreDreams": "Otros sueños",
    "guide.allDreams": "Ver todos los sueños",
    "guide.dreams.animais": "Animales",
    "guide.dreams.natureza": "Naturaleza",
    "guide.dreams.corpo": "Cuerpo",
    "guide.dreams.pessoas": "Personas y relaciones",
    "guide.dreams.objetos": "Objetos y situaciones",
    "legal.terms": "Términos de uso",
    "legal.privacy": "Política de privacidad",
    "legal.entertainment": "Aviso de entretenimiento",
    "legal.deleteAccount": "Eliminar cuenta",
    "legal.back": "Volver a Oracul",
  },
  en: {
    "home.title": "Oracul",
    "home.metaTitle": "Oracul — Online tarot, dreams and natal chart",
    "home.description":
      "Talk to Luna and Dante: online tarot readings, dream meanings, natal chart and love compatibility. Start free, no sign-up.",
    "home.lead":
      "Tarot, dreams and the natal chart, in a conversation with someone who listens.",
    "home.cta": "Start talking",
    "home.ctaNote": "Free to start, no sign-up",
    "home.opening": "Opening the veil…",
    "home.portraitAlt.luna": "Luna, the tarot reader of Oracul",
    "home.portraitAlt.dante": "Dante, the astrologer of Oracul",
    "home.featuresTitle": "What you can ask",
    "home.tarot.title": "Online tarot",
    "home.tarot.text":
      "Ask about love, work or a hard moment. The cards are drawn on the spot and explained one by one.",
    "home.dreams.title": "Dream meanings",
    "home.dreams.text":
      "Tell what you dreamed about, a snake, water, teeth or someone from the past, and get a reading of the symbols.",
    "home.natal.title": "Natal chart",
    "home.natal.text":
      "Enter your birth date, time and city to see the Sun, Moon, ascendant and houses, with a plain-language reading.",
    "home.compat.title": "Love compatibility",
    "home.compat.text":
      "Compare your chart with someone else’s and see where you match and where there is friction.",
    "home.charactersTitle": "Who you will talk to",
    "home.luna.text": "Reads the cards and dreams. Speaks of intuition and what is felt.",
    "home.dante.text": "Reads the sky. Speaks of cycles, planets and what is in motion.",
    "home.faqTitle": "Frequently asked questions",
    "home.faq1.q": "Is Oracul free?",
    "home.faq1.a":
      "Yes, you can start without paying or creating an account. Just choose who to talk to.",
    "home.faq2.q": "Are Luna and Dante real people?",
    "home.faq2.a": "No. They are AI characters created for entertainment.",
    "home.faq3.q": "Do I need to know my birth time?",
    "home.faq3.a":
      "No. Without it the chart shows planets and signs, but not the ascendant or houses.",
    "home.closing": "You can ask your first question now.",
    "pwa.name": "Oracul — Tarot, dreams and natal chart",
    "pwa.screenshotWelcome": "Luna and Dante are waiting for you",
    "pwa.screenshotCards": "Tarot with illustrated cards",
    "offline.title": "The stars are out of reach…",
    "offline.lead":
      "Without a signal the oracle stays silent. Come back when the connection returns.",
    "offline.retry": "Try again",
    "guide.nav": "Oracul guide",
    "guide.breadcrumb": "You are here",
    "guide.home": "Home",
    "guide.cards": "Tarot cards",
    "guide.dreams": "Dream meanings",
    "guide.note":
      "Text created with the help of artificial intelligence, for reflection and entertainment. It does not replace professional advice.",
    "guide.cardsTitle": "Meaning of the 78 tarot cards",
    "guide.cardsLead":
      "See what each card says about love, feelings and work, how it changes when reversed, and whether it leans to yes or no.",
    "guide.major": "Major arcana",
    "guide.cardTitle": "in tarot",
    "guide.cardMeta": "meaning in love, reversed, and yes or no",
    "guide.keywords": "Keywords",
    "guide.love": "In love",
    "guide.feelings": "What the person feels for you",
    "guide.work": "In work and money",
    "guide.reversed": "Reversed card",
    "guide.advice": "Advice",
    "guide.yesNo": "Yes or no?",
    "guide.cardCta":
      "One card tells only part of the story. Ask your question and Luna will draw the cards for you.",
    "guide.cardButton": "Draw cards with Luna",
    "guide.moreCards": "Other cards",
    "guide.allCards": "See all cards",
    "guide.dreamsTitle": "Dream meanings",
    "guide.dreamsLead":
      "Find the symbol from your dream and see what it often stands for. No dream predicts the future: it speaks about you now.",
    "guide.dreamMeta": "what it means in each situation",
    "guide.variants": "What changes in each dream",
    "guide.dreamQuestion": "A question to reflect on",
    "guide.dreamCta":
      "Your dream has details only you saw. Tell Luna and get a reading made for it.",
    "guide.dreamButton": "Tell my dream",
    "guide.moreDreams": "Other dreams",
    "guide.allDreams": "See all dreams",
    "guide.dreams.animais": "Animals",
    "guide.dreams.natureza": "Nature",
    "guide.dreams.corpo": "Body",
    "guide.dreams.pessoas": "People and relationships",
    "guide.dreams.objetos": "Objects and situations",
    "legal.terms": "Terms of use",
    "legal.privacy": "Privacy policy",
    "legal.entertainment": "Entertainment notice",
    "legal.deleteAccount": "Delete account",
    "legal.back": "Back to Oracul",
  },
} as const satisfies Record<Locale, Record<MessageKey, string>>;

export function t(key: MessageKey, locale: Locale = defaultLocale): string {
  return messages[locale][key];
}
