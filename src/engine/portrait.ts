import { Gender } from './types';

export interface PortraitConfig {
  skin: string;
  face: string;
  cover: 'rambut' | 'hijab';
  hairStyle: string;
  hairColor: string;
  hijabStyle: string;
  hijabColor: string;
  eyes: string;
  brows: string;
  nose: string;
  mouth: string;
  top: string;
  topColor: string;
  accessory: string;
}

export const INK = '#35241E';
export const INK2 = '#5E4338';

export const SKINS = [
  { id: 'terang', label: 'Terang', c: '#FFE4C9' },
  { id: 'langsat', label: 'Langsat', c: '#F7CFA9' },
  { id: 'sawomuda', label: 'Sawo Muda', c: '#E9B086' },
  { id: 'sawo', label: 'Sawo Matang', c: '#D8946D' },
  { id: 'coklat', label: 'Cokelat', c: '#C37A58' },
  { id: 'coklattua', label: 'Cokelat Tua', c: '#A46347' },
];

export const FACES = [
  { id: 'bulat', label: 'Bulat' },
  { id: 'oval', label: 'Oval' },
  { id: 'lonjong', label: 'Lonjong' },
  { id: 'kotak', label: 'Persegi' },
];

export const HAIR_STYLES = [
  { id: 'pendek', label: 'Pendek' },
  { id: 'samping', label: 'Belah Samping' },
  { id: 'undercut', label: 'Undercut' },
  { id: 'ikal', label: 'Ikal' },
  { id: 'keriting', label: 'Keriting' },
  { id: 'cepak', label: 'Cepak' },
  { id: 'mohawk', label: 'Mohawk' },
  { id: 'botak', label: 'Botak' },
  { id: 'tengah', label: 'Belah Tengah' },
  { id: 'bob', label: 'Bob' },
  { id: 'layer', label: 'Layer' },
  { id: 'panjang', label: 'Panjang' },
  { id: 'gelombang', label: 'Gelombang' },
  { id: 'kuncir1', label: 'Kuncir Samping' },
  { id: 'kuncir2', label: 'Kuncir Dua' },
  { id: 'kuncirtinggi', label: 'Kuncir Tinggi' },
  { id: 'kepang2', label: 'Kepang Dua' },
  { id: 'sanggul', label: 'Sanggul' },
  { id: 'pixie', label: 'Pixie' },
];

export const HAIR_COLORS = [
  { id: 'hitam', label: 'Hitam', c: '#3B2D28' },
  { id: 'coklattua', label: 'Espresso', c: '#5B3B2B' },
  { id: 'coklatmuda', label: 'Chestnut', c: '#A3653E' },
  { id: 'merahbata', label: 'Mahoni', c: '#B2563C' },
  { id: 'perak', label: 'Tembaga', c: '#CD7746' },
  { id: 'pirang', label: 'Madu', c: '#D8A84C' },
  { id: 'birutua', label: 'Biru Batu', c: '#587086' },
  { id: 'toska', label: 'Hijau', c: '#5B7352' },
  { id: 'uban', label: 'Perak Uban', c: '#CBD5E1' },
];

export const HIJAB_STYLES = [
  { id: 'segiempat', label: 'Segi Empat' },
  { id: 'pashmina', label: 'Pashmina' },
  { id: 'bergo', label: 'Bergo' },
  { id: 'syari', label: "Syar'i" },
  { id: 'turban', label: 'Turban' },
];

export const EYES = [
  { id: 'berbinar', label: 'Berbinar' },
  { id: 'bulat', label: 'Bulat' },
  { id: 'normal', label: 'Kalem' },
  { id: 'sipit', label: 'Senyum' },
  { id: 'tajam', label: 'Tajam' },
  { id: 'ngantuk', label: 'Sayu' },
  { id: 'melotot', label: 'Kaget' },
];

export const BROWS = [
  { id: 'lengkung', label: 'Lengkung' },
  { id: 'lurus', label: 'Lurus' },
  { id: 'tebal', label: 'Tebal' },
  { id: 'khawatir', label: 'Khawatir' },
  { id: 'marah', label: 'Tegas' },
];

export const NOSES = [
  { id: 'kecil', label: 'Kecil' },
  { id: 'mancung', label: 'Mancung' },
  { id: 'bulat', label: 'Bulat' },
  { id: 'pesek', label: 'Mungil' },
];

export const MOUTHS = [
  { id: 'senyum', label: 'Senyum' },
  { id: 'gigi', label: 'Nyengir' },
  { id: 'tertawa', label: 'Tertawa' },
  { id: 'datar', label: 'Kalem' },
  { id: 'cemberut', label: 'Cemberut' },
];

export const CLOTH_COLORS = [
  { id: 'merah', label: 'Terakota', c: '#C96A4B' },
  { id: 'jingga', label: 'Mustard', c: '#D9A33A' },
  { id: 'kuning', label: 'Madu', c: '#E6BF5E' },
  { id: 'hijau', label: 'Daun', c: '#5E8B56' },
  { id: 'toska', label: 'Teal', c: '#3B877C' },
  { id: 'biru', label: 'Nila', c: '#556FA3' },
  { id: 'dongker', label: 'Navy', c: '#274666' },
  { id: 'ungu', label: 'Lilac', c: '#957AAE' },
  { id: 'pink', label: 'Marun', c: '#944857' },
  { id: 'coklat', label: 'Cokelat', c: '#A36640' },
  { id: 'krem', label: 'Gading', c: '#F2E7D0' },
  { id: 'putih', label: 'Putih', c: '#FAF9F4' },
  { id: 'abu', label: 'Arang', c: '#47454D' },
  { id: 'hitam', label: 'Hitam', c: '#2D2B30' },
];

export const TOPS = [
  { id: 'kaos', label: 'Kaos' },
  { id: 'garis', label: 'Garis' },
  { id: 'kemeja', label: 'Kemeja' },
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'sweater', label: 'Sweater' },
  { id: 'jaket', label: 'Jaket' },
  { id: 'blazer', label: 'Blazer' },
  { id: 'batik', label: 'Batik' },
  { id: 'kebaya', label: 'Kebaya' },
  { id: 'gamis', label: 'Gamis' },
  { id: 'bajukoko', label: 'Baju Koko' },
  { id: 'seragamsekolah', label: 'Seragam' },
];

export const ACCESSORIES = [
  { id: 'tidakada', label: 'Tanpa' },
  { id: 'kacamata', label: 'Kacamata' },
  { id: 'kacamatahitam', label: 'Kacamata Hitam' },
  { id: 'topi', label: 'Topi' },
  { id: 'beanie', label: 'Kupluk' },
  { id: 'peci', label: 'Peci' },
  { id: 'anting', label: 'Anting' },
];

function pick<T>(arr: T[], rand: () => number = Math.random): T {
  return arr[Math.floor(rand() * arr.length)];
}

export function defaultPortrait(gender: Gender): PortraitConfig {
  return gender === 'M'
    ? {
        skin: 'sawo',
        face: 'oval',
        cover: 'rambut',
        hairStyle: 'undercut',
        hairColor: 'hitam',
        hijabStyle: 'segiempat',
        hijabColor: 'biru',
        eyes: 'berbinar',
        brows: 'lengkung',
        nose: 'kecil',
        mouth: 'senyum',
        top: 'kaos',
        topColor: 'biru',
        accessory: 'tidakada',
      }
    : {
        skin: 'sawomuda',
        face: 'bulat',
        cover: 'rambut',
        hairStyle: 'bob',
        hairColor: 'hitam',
        hijabStyle: 'segiempat',
        hijabColor: 'pink',
        eyes: 'berbinar',
        brows: 'lengkung',
        nose: 'kecil',
        mouth: 'senyum',
        top: 'sweater',
        topColor: 'kuning',
        accessory: 'tidakada',
      };
}

export function randomPortrait(
  gender: Gender,
  opts?: { age?: number; role?: string; forceSkin?: string; rand?: () => number }
): PortraitConfig {
  const rand = opts?.rand ?? Math.random;
  const age = opts?.age ?? 22;
  const role = opts?.role ?? '';
  const maleHairs = ['pendek', 'samping', 'undercut', 'ikal', 'keriting', 'cepak'];
  const femaleHairs = ['bob', 'panjang', 'gelombang', 'layer', 'tengah', 'kuncir1', 'kuncir2', 'sanggul', 'pixie'];
  const useHijab = gender === 'F' && age >= 12 && rand() < 0.42;

  let top =
    gender === 'M'
      ? pick(['kaos', 'kemeja', 'hoodie', 'jaket', 'batik', 'bajukoko'], rand)
      : pick(['kaos', 'sweater', 'kemeja', 'batik', 'gamis', 'kebaya', 'hoodie'], rand);
  if (role === 'ayah' || role === 'bos') top = pick(['batik', 'kemeja', 'blazer', 'bajukoko'], rand);
  if (role === 'ibu' || role === 'pengasuh' || role === 'tante') top = pick(['kebaya', 'batik', 'gamis', 'sweater'], rand);
  if (age >= 6 && age <= 17) top = 'seragamsekolah';

  const accPool =
    useHijab
      ? ['tidakada', 'tidakada', 'tidakada', 'kacamata']
      : gender === 'M'
      ? age >= 40
        ? ['tidakada', 'kacamata', 'peci', 'tidakada']
        : ['tidakada', 'tidakada', 'kacamata', 'topi', 'beanie', 'peci']
      : ['tidakada', 'tidakada', 'kacamata', 'anting'];

  return {
    skin: opts?.forceSkin ?? pick(SKINS, rand).id,
    face: pick(FACES, rand).id,
    cover: useHijab ? 'hijab' : 'rambut',
    hairStyle: gender === 'M' ? pick(maleHairs, rand) : pick(femaleHairs, rand),
    hairColor: age >= 62 ? 'uban' : pick(HAIR_COLORS.slice(0, 4), rand).id,
    hijabStyle: pick(HIJAB_STYLES, rand).id,
    hijabColor: pick(CLOTH_COLORS, rand).id,
    eyes: pick(['berbinar', 'bulat', 'normal', 'sipit'], rand),
    brows: gender === 'M' ? pick(['lurus', 'tebal', 'lengkung'], rand) : pick(['lengkung', 'lurus'], rand),
    nose: pick(NOSES, rand).id,
    mouth: pick(['senyum', 'gigi', 'datar'], rand),
    top,
    topColor: pick(CLOTH_COLORS, rand).id,
    accessory: age < 5 ? 'tidakada' : pick(accPool, rand),
  };
}
