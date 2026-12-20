/**
 * Fotos reales de Curiosity que se ganan en el juego, en alta resolución,
 * del archivo de imágenes de la NASA (images.nasa.gov, NASA/JPL-Caltech).
 * Cada una tiene la foto entera (`src`) y un recorte 4:3 para las tarjetas
 * (`card`), sin los bordes negros de los mosaicos.
 */
export type Rarity = "comun" | "rara" | "epica" | "legendaria";

export type MarsPhoto = {
  id: string;
  src: string;
  card: string;
  title: string;
  credit: string;
  rarity: Rarity;
  /** Tamaño de la foto entera. */
  w: number;
  h: number;
};

const RAW: Omit<MarsPhoto, "src" | "card">[] = [
  { id: "pia26559", rarity: "legendaria", title: "Primera vuelta de 360° por el boxwork", credit: "NASA/JPL-Caltech/MSSS · PIA26559", w: 2924, h: 773 },
  { id: "pia26680", rarity: "legendaria", title: "Postal desde el boxwork", credit: "NASA/JPL-Caltech · PIA26680", w: 2400, h: 1350 },
  { id: "pia23898", rarity: "epica", title: "Mount Sharp en todo su tamaño", credit: "NASA/JPL-Caltech/MSSS · PIA23898", w: 6743, h: 1400 },
  { id: "pia24173", rarity: "epica", title: "Selfie en Mary Anning", credit: "NASA/JPL-Caltech/MSSS · PIA24173", w: 1260, h: 1500 },
  { id: "pia25175", rarity: "epica", title: "Rocas lomo de caimán", credit: "NASA/JPL-Caltech/MSSS · PIA25175", w: 2400, h: 1368 },
  { id: "pia25415", rarity: "epica", title: "Acantilados de Paraitepuy", credit: "NASA/JPL-Caltech/MSSS · PIA25415", w: 2073, h: 1226 },
  { id: "pia26558", rarity: "rara", title: "Boxwork fracturado de cerca", credit: "NASA/JPL-Caltech/MSSS · PIA26558", w: 1824, h: 1500 },
  { id: "pia26560", rarity: "rara", title: "Crestas de boxwork a lo lejos", credit: "NASA/JPL-Caltech/MSSS · PIA26560", w: 7476, h: 1400 },
  { id: "pia26364", rarity: "rara", title: "La torre Fascination", credit: "NASA/JPL-Caltech/MSSS · PIA26364", w: 3792, h: 1111 },
  { id: "pia24937", rarity: "rara", title: "Postal en blanco y azul", credit: "NASA/JPL-Caltech · PIA24937", w: 1932, h: 1087 },
  { id: "pia26632", rarity: "rara", title: "Paisaje mientras habla con un orbitador", credit: "NASA/JPL-Caltech · PIA26632", w: 2400, h: 1350 },
  { id: "pia26246", rarity: "rara", title: "Llegada al canal Gediz Vallis", credit: "NASA/JPL-Caltech · PIA26246", w: 3884, h: 1400 },
  { id: "pia26552", rarity: "comun", title: "Camino al boxwork", credit: "NASA/JPL-Caltech/MSSS · PIA26552", w: 4994, h: 511 },
  { id: "pia19839", rarity: "comun", title: "Estratos al pie de Mount Sharp", credit: "NASA/JPL-Caltech/MSSS · PIA19839", w: 2472, h: 1134 },
  { id: "pia20322", rarity: "comun", title: "Arenisca con bultos", credit: "NASA/JPL-Caltech/MSSS · PIA20322", w: 2242, h: 1500 },
  { id: "pia20765", rarity: "comun", title: "Entrada a Murray Buttes", credit: "NASA/JPL-Caltech/MSSS · PIA20765", w: 5741, h: 1400 },
  { id: "pia21041", rarity: "comun", title: "Adiós a Murray Buttes", credit: "NASA/JPL-Caltech/MSSS · PIA21041", w: 1344, h: 1200 },
  { id: "pia21717", rarity: "comun", title: "La cresta Vera Rubin", credit: "NASA/JPL-Caltech/MSSS · PIA21717", w: 10000, h: 727 },
  { id: "pia23047", rarity: "comun", title: "Sobre la unidad de arcilla", credit: "NASA/JPL-Caltech/MSSS · PIA23047", w: 1328, h: 1184 },
  { id: "pia23137", rarity: "comun", title: "Ondas en la arcilla", credit: "NASA/JPL-Caltech/MSSS · PIA23137", w: 5699, h: 1322 },
  { id: "pia25288", rarity: "comun", title: "Fractura con forma de puerta", credit: "NASA/JPL-Caltech/MSSS · PIA25288", w: 4654, h: 1400 },
  { id: "pia25362", rarity: "comun", title: "Rocas como dedos", credit: "NASA/JPL-Caltech/MSSS · PIA25362", w: 1338, h: 1193 },
  { id: "pia25413", rarity: "comun", title: "Paso de Paraitepuy", credit: "NASA/JPL-Caltech/MSSS · PIA25413", w: 2916, h: 864 },
  { id: "pia26247", rarity: "comun", title: "Mirando cuesta abajo", credit: "NASA/JPL-Caltech · PIA26247", w: 3196, h: 1400 },
  { id: "pia26367", rarity: "comun", title: "El canal Gediz Vallis", credit: "NASA/JPL-Caltech/MSSS · PIA26367", w: 3231, h: 1170 },
  { id: "pia26477", rarity: "comun", title: "Recorriendo Texoli", credit: "NASA/JPL-Caltech/MSSS · PIA26477", w: 6926, h: 984 },
  { id: "pia26671", rarity: "comun", title: "El borde del cráter Gale", credit: "NASA/JPL-Caltech/MSSS · PIA26671", w: 10000, h: 1001 },
  { id: "pia22486", rarity: "comun", title: "Selfie con polvo", credit: "NASA/JPL-Caltech/MSSS · PIA22486", w: 1958, h: 1500 },
];

export const PHOTOS: MarsPhoto[] = RAW.map((p) => ({ ...p, src: `/imagenes/album2/${p.id}.jpg`, card: `/imagenes/album2/${p.id}-card.jpg` }));

export const PHOTO_BY_ID: Record<string, MarsPhoto | undefined> = Object.fromEntries(PHOTOS.map((p) => [p.id, p]));

export const RARITY_ORDER: Rarity[] = ["legendaria", "epica", "rara", "comun"];

export const PHOTO_POOL: Record<Rarity, string[]> = {
  comun: PHOTOS.filter((p) => p.rarity === "comun").map((p) => p.id),
  rara: PHOTOS.filter((p) => p.rarity === "rara").map((p) => p.id),
  epica: PHOTOS.filter((p) => p.rarity === "epica").map((p) => p.id),
  legendaria: PHOTOS.filter((p) => p.rarity === "legendaria").map((p) => p.id),
};
