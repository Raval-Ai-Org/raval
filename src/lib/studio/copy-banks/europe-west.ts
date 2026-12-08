// Spanish, Portuguese, French, German, Italian and Dutch.
import type { CopyBank, Fix } from "./types";

const URLS = /https?:\/\/\S+|www\.\S+/gu;

const invertedMarks = (text: string): string[] =>
  /\p{L}\s*\?/u.test(text.replace(URLS, "")) && !text.includes("¿")
    ? ['A Spanish question opens with "¿"']
    : [];

const spanishSpelling: readonly Fix[] = [
  ["a travez", "a través"],
  ["atravez", "a través"],
  ["haiga", "haya"],
  ["dijistes", "dijiste"],
  ["nesecitas", "necesitas"],
  ["aprobecha", "aprovecha"],
];

const spanishCalques: readonly Fix[] = [
  ["te tenemos cubierto", "nosotros nos encargamos"],
  ["te tenemos cubierta", "nosotros nos encargamos"],
  ["en el mundo acelerado de hoy", "di la situación real del cliente"],
  ["en el acelerado mundo de hoy", "di la situación real del cliente"],
  ["desbloquea tu potencial", "di lo que la persona podrá hacer"],
  ["cambiador de juego", "di qué cambia de verdad"],
];

export const spanish: CopyBank = {
  line: "Natural Spanish, not translated English: tú for consumers, usted for formal sectors, never mixed; open ¿ and ¡; buttons like Compra ahora, Reserva tu cita, Escríbenos; offers like 2x1, Envío gratis.",
  formality:
    "tú for consumer brands, usted where the sector is formal; vos only for Rioplatense voices.",
  buttons: ["Compra ahora", "Pide ya", "Reserva tu cita", "Más información", "Escríbenos"],
  offers: "20 % de descuento, 2x1, Envío gratis.",
  numbers: "Spain 1.234,56 €; Mexico $1,234.56. Dates as 7 de diciembre, month in lower case.",
  spelling: spanishSpelling,
  calques: spanishCalques,
  textCheck: invertedMarks,
};

export const spanishSpain: CopyBank = {
  ...spanish,
  line: "Spanish from Spain: tú, vosotros for groups, móvil and ordenador (not celular or computadora); prices like 19,99 €; open ¿ and ¡; buttons like Compra ya, Pide cita, Escríbenos.",
  calques: [...spanishCalques, ["tu celular", "tu móvil"], ["computadora", "ordenador"]],
};

export const spanishLatam: CopyBank = {
  ...spanish,
  line: "Latin American Spanish: tú (usted where formal), ustedes for groups, never vosotros; celular and computadora; open ¿ and ¡; buttons like Compra ahora, Agenda tu cita, Escríbenos.",
  calques: [...spanishCalques, ["vosotros", "ustedes"], ["tu ordenador", "tu computadora"]],
};

const portugueseSpelling: readonly Fix[] = [
  ["concerteza", "com certeza"],
  ["apartir", "a partir"],
  ["derrepente", "de repente"],
  ["excessão", "exceção"],
  ["menas", "menos"],
];

const portugueseCalques: readonly Fix[] = [
  ["temos você coberto", "deixe com a gente"],
  ["temos você coberta", "deixe com a gente"],
  ["no mundo acelerado de hoje", "diga a situação real do cliente"],
  ["mudador de jogo", "diga o que muda de verdade"],
];

export const portuguese: CopyBank = {
  line: "Natural Portuguese, Brazilian unless the brand is in Portugal: você, warm and direct; buttons like Compre agora, Peça já, Saiba mais; offers like Frete grátis; write com certeza, a partir.",
  formality: "você in Brazil.",
  buttons: ["Compre agora", "Peça já", "Agende seu horário", "Saiba mais", "Fale conosco"],
  offers: "20% de desconto, Leve 2 pague 1, Frete grátis.",
  numbers: "R$ 1.234,56.",
  spelling: portugueseSpelling,
  calques: portugueseCalques,
};

export const portugueseBrazil: CopyBank = {
  ...portuguese,
  line: "Brazilian Portuguese: você, warm and direct; celular, frete grátis, cadastre-se; prices like R$ 19,90; buttons like Compre agora, Peça já, Saiba mais, Fale conosco.",
  calques: [
    ...portugueseCalques,
    ["telemóvel", "celular"],
    ["portes grátis", "frete grátis"],
    ["registe-se", "cadastre-se"],
  ],
};

export const portuguesePortugal: CopyBank = {
  ...portuguese,
  line: 'European Portuguese: tu, or polite third person without saying "você"; telemóvel, portes grátis, registe-se; prices like 19,90 €; buttons like Comprar agora, Marque já, Saiba mais, Contacte-nos.',
  formality: "tu, or the third person with the pronoun left out.",
  buttons: ["Comprar agora", "Encomende já", "Marque já", "Saiba mais", "Contacte-nos"],
  offers: "20% de desconto, Leve 2 pague 1, Portes grátis.",
  numbers: "1 234,56 €.",
  calques: [
    ...portugueseCalques,
    ["seu celular", "o seu telemóvel"],
    ["teu celular", "o teu telemóvel"],
    ["frete grátis", "portes grátis"],
    ["cadastre-se", "registe-se"],
  ],
};

export const french: CopyBank = {
  line: "Natural French: vous (tu only for a young voice, never mixed); space before ? ! : in France; prices like 19,90 €; buttons like J'en profite, Réserver, En savoir plus; offers like Livraison offerte.",
  formality: "vous by default.",
  buttons: ["Commander", "J'en profite", "Réserver", "Découvrir", "En savoir plus"],
  offers: "-20 %, 1 acheté = 1 offert, Livraison offerte.",
  numbers: "1 234,56 €. Dates as 7 décembre, month in lower case.",
  spelling: [
    ["parmis", "parmi"],
    ["malgrés", "malgré"],
    ["acceuil", "accueil"],
    ["biensûr", "bien sûr"],
    ["quelque soit", "quel que soit"],
  ],
  calques: [
    [/(?<!\p{L})(?:nous vous avons|on vous a) couverte?s?(?!\p{L}| de)/u, "on s'occupe de tout"],
    ["monde au rythme effréné d'aujourd'hui", "dites la situation réelle du client"],
    ["monde en évolution rapide d'aujourd'hui", "dites la situation réelle du client"],
    ["changeur de jeu", "dites ce qui change vraiment"],
  ],
};

export const german: CopyBank = {
  line: "Natural German: pick du or Sie and keep it (Sie for formal and B2B); compounds written as one word; prices like 19,90 €; buttons like Jetzt bestellen, Termin buchen, Mehr erfahren.",
  formality: "du or Sie, never both in one piece.",
  buttons: ["Jetzt kaufen", "Jetzt bestellen", "Termin buchen", "Jetzt entdecken", "Mehr erfahren"],
  offers: "20 % Rabatt, 2 für 1, Versandkostenfrei.",
  numbers: "1.234,56 €; dates as 7. Dezember. Swiss German writes ss for ß.",
  spelling: [
    ["standart", "Standard"],
    ["seperat", "separat"],
    ["wiederspiegeln", "widerspiegeln"],
    ["vorraus", "voraus"],
    ["garnicht", "gar nicht"],
  ],
  calques: [
    [/(?<!\p{L})wir haben (?:dich|sie|euch) abgedeckt(?!\p{L})/u, "Wir kümmern uns darum"],
    ["in der heutigen schnelllebigen welt", "die echte Situation der Kundschaft nennen"],
    ["spielveränderer", "sagen, was sich wirklich ändert"],
  ],
};

export const italian: CopyBank = {
  line: "Natural Italian: tu for consumers (Lei if formal); perché with acute accent, qual è without apostrophe, un po'; buttons like Ordina ora, Prenota, Scopri di più; offers like Spedizione gratuita.",
  formality: "tu by default, voi for groups, Lei where formal.",
  buttons: ["Acquista ora", "Ordina ora", "Prenota", "Scopri di più", "Contattaci"],
  offers: "Sconto del 20%, 3x2, Spedizione gratuita.",
  numbers: "1.234,56 €. Dates as 7 dicembre.",
  spelling: [
    ["qual'è", "qual è"],
    ["un pò", "un po'"],
    ["perchè", "perché"],
    ["poichè", "poiché"],
    ["sopratutto", "soprattutto"],
    ["pultroppo", "purtroppo"],
    ["accellerare", "accelerare"],
  ],
  calques: [
    ["ti abbiamo coperto", "ci pensiamo noi"],
    ["nel mondo frenetico di oggi", "di' la situazione vera del cliente"],
    ["cambiatore di gioco", "di' cosa cambia davvero"],
  ],
};

export const dutch: CopyBank = {
  line: "Natural Dutch: je/jij for consumers (u if formal), compounds as one word; prices like € 19,95; buttons like Bestel nu, Plan een afspraak, Meer weten; offers like Gratis verzending.",
  formality: "je/jij by default, u where formal.",
  buttons: ["Bestel nu", "Koop nu", "Plan een afspraak", "Meer weten", "Ontdek meer"],
  offers: "20% korting, 2e halve prijs, Gratis verzending.",
  numbers: "€ 1.234,56.",
  spelling: [
    ["onmiddelijk", "onmiddellijk"],
    ["intresse", "interesse"],
    ["persé", "per se"],
  ],
  calques: [
    [/(?<!\p{L})(?:we|wij) hebben (?:je|u|jullie) gedekt(?!\p{L})/u, "wij regelen het"],
    ["in de snelle wereld van vandaag", "noem de echte situatie van de klant"],
    ["spelveranderaar", "zeg wat er echt verandert"],
  ],
};
