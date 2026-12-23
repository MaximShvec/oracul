import { MAJOR_ARCANA, MINOR_RANKS, SUITS, TAROT_CARD_IDS, type Suit, type TarotCardId } from "./ids";
import type { LocalText } from "./spreads";

export type TarotCard = {
  id: TarotCardId;
  arcana: "major" | "minor";
  suit: Suit | null;
  number: number;
  names: LocalText;
  keywords: { upright: LocalText[]; reversed: LocalText[] };
};

type Side = { upright: string[]; reversed: string[] };

function line(raw: string): LocalText {
  const [pt, es, en] = raw.split("|");
  if (!pt || !es || !en) throw new Error(`bad keyword: ${raw}`);
  return { pt, es, en };
}

function meanings(side: Side): TarotCard["keywords"] {
  return {
    upright: side.upright.map(line),
    reversed: side.reversed.map(line),
  };
}

const MAJOR_NAMES: Record<(typeof MAJOR_ARCANA)[number], LocalText> = {
  fool: { pt: "O Louco", es: "El Loco", en: "The Fool" },
  magician: { pt: "O Mago", es: "El Mago", en: "The Magician" },
  high_priestess: { pt: "A Sacerdotisa", es: "La Sacerdotisa", en: "The High Priestess" },
  empress: { pt: "A Imperatriz", es: "La Emperatriz", en: "The Empress" },
  emperor: { pt: "O Imperador", es: "El Emperador", en: "The Emperor" },
  hierophant: { pt: "O Hierofante", es: "El Hierofante", en: "The Hierophant" },
  lovers: { pt: "Os Enamorados", es: "Los Enamorados", en: "The Lovers" },
  chariot: { pt: "O Carro", es: "El Carro", en: "The Chariot" },
  strength: { pt: "A Força", es: "La Fuerza", en: "Strength" },
  hermit: { pt: "O Eremita", es: "El Ermitaño", en: "The Hermit" },
  wheel_of_fortune: { pt: "A Roda da Fortuna", es: "La Rueda de la Fortuna", en: "Wheel of Fortune" },
  justice: { pt: "A Justiça", es: "La Justicia", en: "Justice" },
  hanged_man: { pt: "O Enforcado", es: "El Colgado", en: "The Hanged Man" },
  death: { pt: "A Morte", es: "La Muerte", en: "Death" },
  temperance: { pt: "A Temperança", es: "La Templanza", en: "Temperance" },
  devil: { pt: "O Diabo", es: "El Diablo", en: "The Devil" },
  tower: { pt: "A Torre", es: "La Torre", en: "The Tower" },
  star: { pt: "A Estrela", es: "La Estrella", en: "The Star" },
  moon: { pt: "A Lua", es: "La Luna", en: "The Moon" },
  sun: { pt: "O Sol", es: "El Sol", en: "The Sun" },
  judgement: { pt: "O Julgamento", es: "El Juicio", en: "Judgement" },
  world: { pt: "O Mundo", es: "El Mundo", en: "The World" },
};

export const suitNames: Record<Suit, LocalText> = {
  wands: { pt: "Paus", es: "Bastos", en: "Wands" },
  cups: { pt: "Copas", es: "Copas", en: "Cups" },
  swords: { pt: "Espadas", es: "Espadas", en: "Swords" },
  pentacles: { pt: "Ouros", es: "Oros", en: "Pentacles" },
};

const RANK_NAMES: Record<(typeof MINOR_RANKS)[number], LocalText> = {
  ace: { pt: "Ás", es: "As", en: "Ace" },
  two: { pt: "Dois", es: "Dos", en: "Two" },
  three: { pt: "Três", es: "Tres", en: "Three" },
  four: { pt: "Quatro", es: "Cuatro", en: "Four" },
  five: { pt: "Cinco", es: "Cinco", en: "Five" },
  six: { pt: "Seis", es: "Seis", en: "Six" },
  seven: { pt: "Sete", es: "Siete", en: "Seven" },
  eight: { pt: "Oito", es: "Ocho", en: "Eight" },
  nine: { pt: "Nove", es: "Nueve", en: "Nine" },
  ten: { pt: "Dez", es: "Diez", en: "Ten" },
  page: { pt: "Valete", es: "Sota", en: "Page" },
  knight: { pt: "Cavaleiro", es: "Caballero", en: "Knight" },
  queen: { pt: "Rainha", es: "Reina", en: "Queen" },
  king: { pt: "Rei", es: "Rey", en: "King" },
};

function minorName(suit: Suit, rank: (typeof MINOR_RANKS)[number]): LocalText {
  return {
    pt: `${RANK_NAMES[rank].pt} de ${suitNames[suit].pt}`,
    es: `${RANK_NAMES[rank].es} de ${suitNames[suit].es}`,
    en: `${RANK_NAMES[rank].en} of ${suitNames[suit].en}`,
  };
}

// Классические значения Райдера–Уэйта: pt-BR | es | en. По 4–6 на сторону.
const MAJOR: Record<(typeof MAJOR_ARCANA)[number], Side> = {
  fool: {
    upright: ["começos|comienzos|beginnings", "salto de fé|salto de fe|leap of faith", "inocência|inocencia|innocence", "espontaneidade|espontaneidad|spontaneity"],
    reversed: ["imprudência|imprudencia|recklessness", "hesitação|vacilación|hesitation", "ingenuidade|ingenuidad|naivety", "risco ignorado|riesgo ignorado|ignored risk"],
  },
  magician: {
    upright: ["vontade|voluntad|willpower", "habilidade|habilidad|skill", "manifestação|manifestación|manifestation", "recurso|recurso|resourcefulness"],
    reversed: ["manipulação|manipulación|manipulation", "talento desperdiçado|talento desperdiciado|wasted talent", "ilusão|ilusión|illusion", "falta de foco|falta de foco|lack of focus"],
  },
  high_priestess: {
    upright: ["intuição|intuición|intuition", "mistério|misterio|mystery", "saber interior|saber interior|inner knowing", "silêncio|silencio|silence"],
    reversed: ["segredos|secretos|secrets", "intuição ignorada|intuición ignorada|ignored intuition", "superficialidade|superficialidad|superficiality", "confusão|confusión|confusion"],
  },
  empress: {
    upright: ["abundância|abundancia|abundance", "cuidado|cuidado|nurturing", "sensualidade|sensualidad|sensuality", "criação|creación|creation"],
    reversed: ["dependência|dependencia|dependence", "bloqueio criativo|bloqueo creativo|creative block", "negligência|negligencia|neglect", "escassez|escasez|scarcity"],
  },
  emperor: {
    upright: ["estrutura|estructura|structure", "autoridade|autoridad|authority", "estabilidade|estabilidad|stability", "proteção|protección|protection"],
    reversed: ["rigidez|rigidez|rigidity", "tirania|tiranía|tyranny", "falta de controle|falta de control|loss of control", "imaturidade|inmadurez|immaturity"],
  },
  hierophant: {
    upright: ["tradição|tradición|tradition", "ensino|enseñanza|teaching", "fé|fe|faith", "instituição|institución|institution"],
    reversed: ["rebeldia|rebeldía|rebellion", "dogma|dogma|dogma", "caminho próprio|camino propio|own path", "hipocrisia|hipocresía|hypocrisy"],
  },
  lovers: {
    upright: ["escolha|elección|choice", "união|unión|union", "valores|valores|values", "atração|atracción|attraction"],
    reversed: ["desalinhamento|desalineación|misalignment", "dúvida|duda|doubt", "desequilíbrio|desequilibrio|imbalance", "escolha adiada|elección aplazada|delayed choice"],
  },
  chariot: {
    upright: ["determinação|determinación|determination", "vitória|victoria|victory", "controle|control|control", "avanço|avance|advance"],
    reversed: ["dispersão|dispersión|scattered drive", "agressividade|agresividad|aggression", "falta de direção|falta de dirección|no direction", "obstáculo|obstáculo|obstacle"],
  },
  strength: {
    upright: ["coragem calma|coraje sereno|quiet courage", "paciência|paciencia|patience", "compaixão|compasión|compassion", "domínio interior|dominio interior|inner mastery"],
    reversed: ["insegurança|inseguridad|insecurity", "força bruta|fuerza bruta|brute force", "dúvida de si|duda de sí|self-doubt", "impaciência|impaciencia|impatience"],
  },
  hermit: {
    upright: ["busca interior|búsqueda interior|inner search", "solidão escolhida|soledad elegida|chosen solitude", "guia|guía|guide", "prudência|prudencia|prudence"],
    reversed: ["isolamento|aislamiento|isolation", "recusa de ajuda|rechazo de ayuda|refusing help", "excesso de cautela|exceso de cautela|overcaution", "perda de rumo|pérdida de rumbo|lost path"],
  },
  wheel_of_fortune: {
    upright: ["ciclo|ciclo|cycle", "virada|giro|turning point", "sorte|suerte|luck", "mudança|cambio|change"],
    reversed: ["resistência à mudança|resistencia al cambio|resisting change", "azar passageiro|mala racha|bad streak", "atraso|retraso|delay", "ciclo preso|ciclo trabado|stuck cycle"],
  },
  justice: {
    upright: ["equilíbrio|equilibrio|balance", "verdade|verdad|truth", "consequência|consecuencia|consequence", "decisão justa|decisión justa|fair decision"],
    reversed: ["injustiça|injusticia|unfairness", "desonestidade|deshonestidad|dishonesty", "viés|sesgo|bias", "responsabilidade evitada|responsabilidad evitada|avoided responsibility"],
  },
  hanged_man: {
    upright: ["pausa|pausa|pause", "novo ângulo|nuevo ángulo|new angle", "entrega|entrega|surrender", "espera|espera|waiting"],
    reversed: ["estagnação|estancamiento|stagnation", "atraso inútil|retraso inútil|useless delay", "resistência|resistencia|resistance", "martírio|martirio|martyrdom"],
  },
  death: {
    upright: ["fim necessário|final necesario|necessary ending", "transformação|transformación|transformation", "soltar|soltar|letting go", "renovação|renovación|renewal"],
    reversed: ["apego|apego|attachment", "medo da mudança|miedo al cambio|fear of change", "fim adiado|final aplazado|delayed ending", "repetição|repetición|repetition"],
  },
  temperance: {
    upright: ["moderação|moderación|moderation", "mistura|mezcla|blending", "cura|curación|healing", "paciência|paciencia|patience"],
    reversed: ["excesso|exceso|excess", "impaciência|impaciencia|impatience", "desequilíbrio|desequilibrio|imbalance", "conflito interno|conflicto interno|inner conflict"],
  },
  devil: {
    upright: ["apego|apego|attachment", "tentação|tentación|temptation", "vício|vicio|vice", "padrão|patrón|pattern"],
    reversed: ["libertação|liberación|release", "ver a corrente|ver la cadena|seeing the chain", "recuperar o poder|recuperar el poder|reclaiming power", "sair do hábito|salir del hábito|breaking the habit"],
  },
  tower: {
    upright: ["ruptura|ruptura|upheaval", "revelação|revelación|revelation", "queda do falso|caída de lo falso|fall of the false", "despertar brusco|despertar brusco|sudden awakening"],
    reversed: ["medo do colapso|miedo al colapso|fear of collapse", "mudança adiada|cambio aplazado|delayed change", "desastre evitado|desastre evitado|disaster averted", "negação|negación|denial"],
  },
  star: {
    upright: ["esperança|esperanza|hope", "cura|curación|healing", "inspiração|inspiración|inspiration", "fé no caminho|fe en el camino|faith in the path"],
    reversed: ["desânimo|desánimo|discouragement", "fé abalada|fe quebrada|shaken faith", "distância do sonho|distancia del sueño|distance from the dream", "cura lenta|curación lenta|slow healing"],
  },
  moon: {
    upright: ["inconsciente|inconsciente|the unconscious", "ilusão|ilusión|illusion", "medo|miedo|fear", "intuição turva|intuición nublada|cloudy intuition"],
    reversed: ["clareza|claridad|clarity", "medo nomeado|miedo nombrado|fear named", "ilusão dissipada|ilusión disipada|illusion lifting", "confusão|confusión|confusion"],
  },
  sun: {
    upright: ["alegria|alegría|joy", "clareza|claridad|clarity", "sucesso|éxito|success", "vitalidade|vitalidad|vitality"],
    reversed: ["alegria adiada|alegría aplazada|delayed joy", "excesso de otimismo|exceso de optimismo|over-optimism", "nuvem passageira|nube pasajera|passing cloud", "ego|ego|ego"],
  },
  judgement: {
    upright: ["chamado|llamado|calling", "avaliação|evaluación|reckoning", "perdão|perdón|forgiveness", "renascimento|renacimiento|rebirth"],
    reversed: ["autocrítica|autocrítica|self-criticism", "chamado ignorado|llamado ignorado|ignored calling", "dúvida|duda|doubt", "recusa de perdoar|negativa a perdonar|refusing to forgive"],
  },
  world: {
    upright: ["conclusão|conclusión|completion", "integração|integración|integration", "realização|realización|fulfillment", "ciclo fechado|ciclo cerrado|cycle closed"],
    reversed: ["quase lá|casi|almost there", "atalho|atajo|shortcut", "fecho incompleto|cierre incompleto|incomplete close", "busca de mais|búsqueda de más|seeking more"],
  },
};

const MINOR: Record<Suit, Record<(typeof MINOR_RANKS)[number], Side>> = {
  wands: {
    ace: {
      upright: ["faísca|chispa|spark", "novo projeto|nuevo proyecto|new venture", "inspiração|inspiración|inspiration", "potencial|potencial|potential"],
      reversed: ["começo falso|comienzo falso|false start", "falta de direção|falta de dirección|no direction", "atraso|retraso|delay", "fogo apagado|fuego apagado|burned out spark"],
    },
    two: {
      upright: ["planejamento|planificación|planning", "visão|visión|vision", "decisão|decisión|decision", "parceria|asociación|partnership"],
      reversed: ["medo do desconhecido|miedo a lo desconocido|fear of the unknown", "plano fraco|plan débil|weak plan", "impaciência|impaciencia|impatience", "opções fechadas|opciones cerradas|closed options"],
    },
    three: {
      upright: ["expansão|expansión|expansion", "progresso|progreso|progress", "olhar adiante|mirar adelante|looking ahead", "previsão|previsión|foresight"],
      reversed: ["obstáculo|obstáculo|obstacle", "atraso|retraso|delay", "visão curta|visión corta|small thinking", "frustração|frustración|frustration"],
    },
    four: {
      upright: ["celebração|celebración|celebration", "lar|hogar|home", "marco|hito|milestone", "harmonia|armonía|harmony"],
      reversed: ["instabilidade|inestabilidad|instability", "festa adiada|fiesta cancelada|cancelled celebration", "tensão em casa|tensión en casa|tension at home", "transição|transición|transition"],
    },
    five: {
      upright: ["competição|competencia|competition", "conflito|conflicto|conflict", "debate|debate|debate", "ambição|ambición|ambition"],
      reversed: ["trégua|tregua|truce", "evitar o conflito|evitar el conflicto|avoiding conflict", "cansaço|cansancio|exhaustion", "luta interna|lucha interna|inner struggle"],
    },
    six: {
      upright: ["vitória|victoria|victory", "reconhecimento|reconocimiento|recognition", "avanço|avance|progress", "confiança|confianza|confidence"],
      reversed: ["sucesso adiado|éxito aplazado|delayed success", "falta de reconhecimento|falta de reconocimiento|lack of recognition", "ego|ego|ego", "queda|caída|fall from grace"],
    },
    seven: {
      upright: ["defesa|defensa|defense", "perseverança|perseverancia|perseverance", "posição firme|posición firme|standing ground", "coragem|coraje|courage"],
      reversed: ["desistir|rendirse|giving up", "sobrecarga|sobrecarga|overwhelmed", "ceder|ceder|compromise", "exaustão|agotamiento|exhaustion"],
    },
    eight: {
      upright: ["rapidez|rapidez|speed", "movimento|movimiento|movement", "notícia|noticia|news", "impulso|impulso|momentum"],
      reversed: ["atraso|retraso|delay", "pressa|prisa|haste", "energia dispersa|energía dispersa|scattered energy", "espera|espera|waiting"],
    },
    nine: {
      upright: ["resiliência|resiliencia|resilience", "última defesa|última defensa|last stand", "limites|límites|boundaries", "persistência|persistencia|persistence"],
      reversed: ["fadiga|fatiga|fatigue", "defensiva|defensiva|defensiveness", "paranoia|paranoia|paranoia", "ceder terreno|ceder terreno|giving ground"],
    },
    ten: {
      upright: ["fardo|carga|burden", "responsabilidade|responsabilidad|responsibility", "trabalho duro|trabajo duro|hard work", "conclusão pesada|conclusión pesada|heavy completion"],
      reversed: ["delegar|delegar|delegation", "soltar a carga|soltar la carga|releasing the load", "colapso|colapso|collapse", "esgotamento|agotamiento|burnout"],
    },
    page: {
      upright: ["entusiasmo|entusiasmo|enthusiasm", "notícia|noticia|news", "exploração|exploración|exploration", "faísca de coragem|chispa de coraje|spark of courage"],
      reversed: ["imaturidade|inmadurez|immaturity", "má notícia|mala noticia|bad news", "falta de rumo|falta de rumbo|lack of direction", "inquietação|inquietud|restlessness"],
    },
    knight: {
      upright: ["paixão|pasión|passion", "ação|acción|action", "aventura|aventura|adventure", "pressa|prisa|haste"],
      reversed: ["imprudência|imprudencia|recklessness", "impulso|impulso|impulsiveness", "atraso|retraso|delay", "agressividade|agresividad|aggression"],
    },
    queen: {
      upright: ["confiança|confianza|confidence", "calor|calidez|warmth", "independência|independencia|independence", "determinação|determinación|determination"],
      reversed: ["ciúme|celos|jealousy", "insegurança|inseguridad|insecurity", "exigência|exigencia|demanding nature", "temperamento|temperamento|temper"],
    },
    king: {
      upright: ["liderança|liderazgo|leadership", "visão|visión|vision", "empreendimento|emprendimiento|enterprise", "honra|honor|honor"],
      reversed: ["impulsividade|impulsividad|impulsiveness", "tirania|tiranía|tyranny", "expectativa alta|expectativa alta|high expectations", "impaciência|impaciencia|impatience"],
    },
  },
  cups: {
    ace: {
      upright: ["novo amor|nuevo amor|new love", "abertura emocional|apertura emocional|emotional opening", "intuição|intuición|intuition", "oferta do coração|oferta del corazón|offer of the heart"],
      reversed: ["sentimento bloqueado|sentimiento bloqueado|blocked feeling", "vazio|vacío|emptiness", "amor perdido|amor perdido|missed love", "seca emocional|sequía emocional|emotional drought"],
    },
    two: {
      upright: ["parceria|asociación|partnership", "atração mútua|atracción mutua|mutual attraction", "união|unión|union", "harmonia|armonía|harmony"],
      reversed: ["desequilíbrio|desequilibrio|imbalance", "rompimento|ruptura|break", "mal-entendido|malentendido|misunderstanding", "amor unilateral|amor unilateral|one-sided love"],
    },
    three: {
      upright: ["amizade|amistad|friendship", "celebração|celebración|celebration", "comunidade|comunidad|community", "alegria|alegría|joy"],
      reversed: ["fofoca|chisme|gossip", "excesso|exceso|overindulgence", "isolamento|aislamiento|isolation", "festa cancelada|fiesta cancelada|cancelled gathering"],
    },
    four: {
      upright: ["apatia|apatía|apathy", "contemplação|contemplación|contemplation", "reavaliação|reevaluación|reevaluation", "tédio|tedio|boredom"],
      reversed: ["nova motivação|nueva motivación|new motivation", "aceitação|aceptación|acceptance", "consciência|conciencia|awareness", "seguir em frente|seguir adelante|moving on"],
    },
    five: {
      upright: ["perda|pérdida|loss", "arrependimento|arrepentimiento|regret", "luto|duelo|grief", "decepção|decepción|disappointment"],
      reversed: ["aceitação|aceptación|acceptance", "seguir adiante|seguir adelante|moving on", "perdão|perdón|forgiveness", "achar esperança|hallar esperanza|finding hope"],
    },
    six: {
      upright: ["nostalgia|nostalgia|nostalgia", "infância|infancia|childhood", "inocência|inocencia|innocence", "reencontro|reencuentro|reunion"],
      reversed: ["preso no passado|atrapado en el pasado|stuck in the past", "memória idealizada|memoria idealizada|idealized memory", "crescer|crecer|growing up", "soltar|soltar|letting go"],
    },
    seven: {
      upright: ["escolhas|elecciones|choices", "ilusão|ilusión|illusion", "fantasia|fantasía|fantasy", "desejo|deseo|wishful thinking"],
      reversed: ["clareza|claridad|clarity", "decisão|decisión|decision", "realidade|realidad|reality", "compromisso|compromiso|commitment"],
    },
    eight: {
      upright: ["ir embora|irse|walking away", "busca de sentido|búsqueda de sentido|search for meaning", "retirada|retiro|withdrawal", "deixar para trás|dejar atrás|leaving behind"],
      reversed: ["medo da mudança|miedo al cambio|fear of change", "ficar|quedarse|staying", "deriva|deriva|aimless drifting", "evitação|evitación|avoidance"],
    },
    nine: {
      upright: ["satisfação|satisfacción|satisfaction", "desejo realizado|deseo cumplido|wish fulfilled", "prazer|placer|pleasure", "conforto|comodidad|comfort"],
      reversed: ["autossatisfação|autocomplacencia|smugness", "insatisfação|insatisfacción|dissatisfaction", "excesso|exceso|excess", "desejo incompleto|deseo incompleto|incomplete wish"],
    },
    ten: {
      upright: ["felicidade|felicidad|happiness", "família|familia|family", "harmonia|armonía|harmony", "plenitude emocional|plenitud emocional|emotional fulfillment"],
      reversed: ["lar partido|hogar roto|broken home", "desarmonia|desarmonía|disharmony", "valores tortos|valores torcidos|misaligned values", "isolamento|aislamiento|isolation"],
    },
    page: {
      upright: ["mensagem gentil|mensaje gentil|gentle message", "curiosidade|curiosidad|curiosity", "abertura criativa|apertura creativa|creative opening", "intuição jovem|intuición joven|young intuition"],
      reversed: ["imaturidade emocional|inmadurez emocional|emotional immaturity", "insegurança|inseguridad|insecurity", "bloqueio criativo|bloqueo creativo|creative block", "instabilidade de humor|inestabilidad de ánimo|moodiness"],
    },
    knight: {
      upright: ["romance|romance|romance", "convite|invitación|invitation", "charme|encanto|charm", "ideal|ideal|ideal"],
      reversed: ["ciúme|celos|jealousy", "humor instável|humor inestable|moodiness", "amor irreal|amor irreal|unrealistic love", "decepção|decepción|disappointment"],
    },
    queen: {
      upright: ["compaixão|compasión|compassion", "intuição|intuición|intuition", "calma|calma|calm", "segurança emocional|seguridad emocional|emotional security"],
      reversed: ["dependência|dependencia|dependence", "martírio|martirio|martyrdom", "insegurança|inseguridad|insecurity", "sufocar o outro|sofocar al otro|smothering"],
    },
    king: {
      upright: ["equilíbrio emocional|equilibrio emocional|emotional balance", "diplomacia|diplomacia|diplomacy", "generosidade|generosidad|generosity", "autoridade calma|autoridad serena|calm authority"],
      reversed: ["manipulação|manipulación|manipulation", "humor instável|humor inestable|moodiness", "frieza|frialdad|coldness", "controle emocional|control emocional|emotional control"],
    },
  },
  swords: {
    ace: {
      upright: ["clareza|claridad|clarity", "verdade|verdad|truth", "ideia nova|idea nueva|new idea", "corte decisivo|corte decisivo|decisive cut"],
      reversed: ["confusão|confusión|confusion", "hostilidade|hostilidad|hostility", "verdade mal usada|verdad mal usada|misused truth", "bloqueio mental|bloqueo mental|mental block"],
    },
    two: {
      upright: ["impasse|impasse|stalemate", "decisão evitada|decisión evitada|avoided decision", "trégua|tregua|truce", "ponto cego|punto ciego|blind spot"],
      reversed: ["decisão forçada|decisión forzada|forced decision", "informação revelada|información revelada|information revealed", "sobrecarga|sobrecarga|overwhelm", "verdade à vista|verdad a la vista|truth in sight"],
    },
    three: {
      upright: ["mágoa|dolor|heartbreak", "tristeza|tristeza|sorrow", "verdade dolorosa|verdad dolorosa|painful truth", "separação|separación|separation"],
      reversed: ["recuperação|recuperación|recovery", "perdão|perdón|forgiveness", "soltar a dor|soltar el dolor|releasing pain", "otimismo|optimismo|optimism"],
    },
    four: {
      upright: ["descanso|descanso|rest", "recuperação|recuperación|recovery", "contemplação|contemplación|contemplation", "pausa|pausa|pause"],
      reversed: ["inquietação|inquietud|restlessness", "esgotamento|agotamiento|burnout", "descanso forçado|descanso forzado|forced rest", "despertar|despertar|awakening"],
    },
    five: {
      upright: ["vitória vazia|victoria vacía|hollow victory", "derrota|derrota|defeat", "conflito|conflicto|conflict", "tensão|tensión|tension"],
      reversed: ["reconciliação|reconciliación|reconciliation", "ressentimento|resentimiento|lingering resentment", "reparação|reparación|making amends", "sair da briga|salir de la pelea|walking away"],
    },
    six: {
      upright: ["transição|transición|transition", "seguir viagem|seguir viaje|moving on", "passagem|paso|rite of passage", "alívio|alivio|relief"],
      reversed: ["bagagem por resolver|equipaje pendiente|unfinished baggage", "resistência à mudança|resistencia al cambio|resistance to change", "travessia difícil|cruce difícil|rough crossing", "atraso|retraso|delay"],
    },
    seven: {
      upright: ["estratégia|estrategia|strategy", "agir só|actuar solo|acting alone", "astúcia|astucia|cunning", "plano oculto|plan oculto|hidden plan"],
      reversed: ["confissão|confesión|confession", "consciência|conciencia|conscience", "ser pego|ser descubierto|getting caught", "rever o plano|revisar el plan|rethinking the plan"],
    },
    eight: {
      upright: ["restrição|restricción|restriction", "limite autoimposto|límite autoimpuesto|self-imposed limit", "ansiedade|ansiedad|anxiety", "sentir-se preso|sentirse atrapado|feeling trapped"],
      reversed: ["libertação|liberación|release", "novo olhar|nueva mirada|new perspective", "tirar a venda|quitarse la venda|taking off the blindfold", "retomar o poder|retomar el poder|empowerment"],
    },
    nine: {
      upright: ["ansiedade|ansiedad|anxiety", "preocupação|preocupación|worry", "culpa|culpa|guilt", "noite em claro|noche en vela|sleepless night"],
      reversed: ["esperança|esperanza|hope", "pedir ajuda|pedir ayuda|reaching out", "soltar a preocupação|soltar la preocupación|releasing worry", "recuperação|recuperación|recovery"],
    },
    ten: {
      upright: ["fim doloroso|final doloroso|painful ending", "traição|traición|betrayal", "fundo do poço|fondo del pozo|rock bottom", "colapso|colapso|collapse"],
      reversed: ["sobrevivência|supervivencia|survival", "recuperação|recuperación|recovery", "fim que passou|final que ya pasó|ending that is over", "regeneração|regeneración|regeneration"],
    },
    page: {
      upright: ["curiosidade|curiosidad|curiosity", "ideia nova|idea nueva|new idea", "vigilância|vigilancia|vigilance", "aprendizado|aprendizaje|learning"],
      reversed: ["fofoca|chisme|gossip", "dispersão|dispersión|scattered talk", "só conversa|solo palabras|all talk", "espionagem|espionaje|spying"],
    },
    knight: {
      upright: ["ambição|ambición|ambition", "mente rápida|mente rápida|fast mind", "ação direta|acción directa|direct action", "debate|debate|debate"],
      reversed: ["pressa|prisa|haste", "crueldade|crueldad|cruelty", "visão estreita|visión estrecha|tunnel vision", "esgotamento|agotamiento|burnout"],
    },
    queen: {
      upright: ["limite claro|límite claro|clear boundary", "independência|independencia|independence", "fala honesta|habla honesta|honest speech", "percepção|percepción|perception"],
      reversed: ["frieza|frialdad|coldness", "amargura|amargura|bitterness", "isolamento|aislamiento|isolation", "língua afiada|lengua afilada|sharp tongue"],
    },
    king: {
      upright: ["intelecto|intelecto|intellect", "autoridade|autoridad|authority", "verdade|verdad|truth", "julgamento justo|juicio justo|fair judgment"],
      reversed: ["manipulação|manipulación|manipulation", "tirania da lógica|tiranía de la lógica|tyranny of logic", "crueldade|crueldad|cruelty", "abuso de poder|abuso de poder|abuse of power"],
    },
  },
  pentacles: {
    ace: {
      upright: ["oportunidade|oportunidad|opportunity", "prosperidade|prosperidad|prosperity", "semente|semilla|seed", "manifestação concreta|manifestación concreta|concrete manifestation"],
      reversed: ["chance perdida|oportunidad perdida|missed chance", "mentalidade de escassez|mentalidad de escasez|scarcity mindset", "plano fraco|plan débil|poor planning", "atraso|retraso|delay"],
    },
    two: {
      upright: ["equilíbrio|equilibrio|balance", "adaptar-se|adaptarse|adaptability", "prioridades|prioridades|priorities", "fluxo|flujo|cash flow"],
      reversed: ["desequilíbrio|desequilibrio|imbalance", "desorganização|desorganización|disorganization", "excesso de compromisso|exceso de compromiso|overcommitment", "aperto financeiro|presión financiera|financial stress"],
    },
    three: {
      upright: ["trabalho em equipe|trabajo en equipo|teamwork", "ofício|oficio|craft", "aprendizado|aprendizaje|learning a skill", "colaboração|colaboración|collaboration"],
      reversed: ["falta de equipe|falta de equipo|lack of teamwork", "mediocridade|mediocridad|mediocrity", "trabalhar só|trabajar solo|working alone", "trabalho mal feito|trabajo mal hecho|sloppy work"],
    },
    four: {
      upright: ["segurança|seguridad|security", "poupar|ahorrar|saving", "controle|control|control", "estabilidade|estabilidad|stability"],
      reversed: ["ganância|codicia|greed", "mesquinhez|tacañería|stinginess", "medo financeiro|miedo financiero|financial fear", "soltar|soltar|letting go"],
    },
    five: {
      upright: ["dificuldade|dificultad|hardship", "exclusão|exclusión|exclusion", "perda material|pérdida material|material loss", "isolamento|aislamiento|isolation"],
      reversed: ["recuperação|recuperación|recovery", "aceitar ajuda|aceptar ayuda|help accepted", "fim da escassez|fin de la escasez|hardship ending", "novo apoio|nuevo apoyo|new support"],
    },
    six: {
      upright: ["generosidade|generosidad|generosity", "partilha|reparto|sharing", "ajuda|ayuda|charity", "dar e receber|dar y recibir|giving and receiving"],
      reversed: ["ajuda com preço|ayuda con precio|strings attached", "dívida|deuda|debt", "dar de um lado só|dar de un solo lado|one-sided giving", "desequilíbrio de poder|desequilibrio de poder|power imbalance"],
    },
    seven: {
      upright: ["paciência|paciencia|patience", "longo prazo|largo plazo|long-term view", "avaliação|evaluación|assessment", "investimento|inversión|investment"],
      reversed: ["impaciência|impaciencia|impatience", "retorno fraco|retorno pobre|poor returns", "visão curta|visión corta|short-term thinking", "desistir cedo|rendirse pronto|giving up early"],
    },
    eight: {
      upright: ["aprendizado|aprendizaje|apprenticeship", "diligência|diligencia|diligence", "ofício|oficio|craft", "construir habilidade|construir habilidad|skill-building"],
      reversed: ["perfeccionismo|perfeccionismo|perfectionism", "trabalho tedioso|trabajo tedioso|tedious work", "falta de ambição|falta de ambición|lack of ambition", "atalho|atajo|cutting corners"],
    },
    nine: {
      upright: ["autossuficiência|autosuficiencia|self-sufficiency", "conforto merecido|comodidad merecida|earned comfort", "disciplina|disciplina|discipline", "independência|independencia|independence"],
      reversed: ["revés|revés|setback", "viver acima|vivir por encima|living beyond means", "solidão no sucesso|soledad en el éxito|loneliness in success", "dependência|dependencia|dependence"],
    },
    ten: {
      upright: ["legado|legado|legacy", "riqueza familiar|riqueza familiar|family wealth", "segurança longa|seguridad a largo plazo|long-term security", "herança|herencia|inheritance"],
      reversed: ["briga por dinheiro|pelea por dinero|family money dispute", "instabilidade|inestabilidad|instability", "perda de curto prazo|pérdida a corto plazo|short-term loss", "sucesso oco|éxito vacío|hollow success"],
    },
    page: {
      upright: ["estudo|estudio|study", "novo trabalho|nuevo trabajo|new job", "oportunidade prática|oportunidad práctica|practical opportunity", "aprendiz|aprendiz|student"],
      reversed: ["procrastinação|procrastinación|procrastination", "falta de progresso|falta de progreso|lack of progress", "sonhar com dinheiro|soñar con dinero|daydreaming about money", "aprendizado perdido|aprendizaje perdido|missed learning"],
    },
    knight: {
      upright: ["rotina|rutina|routine", "confiabilidade|confiabilidad|reliability", "trabalho constante|trabajo constante|steady work", "método|método|method"],
      reversed: ["estagnação|estancamiento|stagnation", "tédio|tedio|boredom", "perfeccionismo|perfeccionismo|perfectionism", "viver para o trabalho|vivir para el trabajo|workaholism"],
    },
    queen: {
      upright: ["prosperidade cuidada|prosperidad cuidada|nurtured prosperity", "cuidado prático|cuidado práctico|practical care", "abundância|abundancia|abundance", "recurso|recurso|resourcefulness"],
      reversed: ["sufocar com dinheiro|sofocar con dinero|smothering with money", "desequilíbrio casa-trabalho|desequilibrio casa-trabajo|work-home imbalance", "insegurança|inseguridad|insecurity", "descuido de si|descuido de sí|neglect of self"],
    },
    king: {
      upright: ["abundância|abundancia|abundance", "liderança prática|liderazgo práctico|practical leadership", "estabilidade|estabilidad|stability", "prover|proveer|providing"],
      reversed: ["ganância|codicia|greed", "materialismo|materialismo|materialism", "teimosia|terquedad|stubbornness", "controle pelo dinheiro|control por el dinero|financial control"],
    },
  },
};

function majorCards(): TarotCard[] {
  return MAJOR_ARCANA.map((name, number) => {
    const id = TAROT_CARD_IDS[number];
    if (!id) throw new Error("major id missing");
    return {
      id,
      arcana: "major",
      suit: null,
      number,
      names: MAJOR_NAMES[name],
      keywords: meanings(MAJOR[name]),
    };
  });
}

function minorCards(): TarotCard[] {
  const cards: TarotCard[] = [];
  for (const suit of SUITS) {
    MINOR_RANKS.forEach((rank, index) => {
      const id = `${suit}_${String(index + 1).padStart(2, "0")}_${rank}` as TarotCardId;
      cards.push({
        id,
        arcana: "minor",
        suit,
        number: index + 1,
        names: minorName(suit, rank),
        keywords: meanings(MINOR[suit][rank]),
      });
    });
  }
  return cards;
}

export const DECK: readonly TarotCard[] = [...majorCards(), ...minorCards()];

const byId = new Map(DECK.map((card) => [card.id, card]));

export function cardById(id: string): TarotCard | null {
  return byId.get(id as TarotCardId) ?? null;
}
