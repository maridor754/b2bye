/**
 * Company names on job boards come in many spellings:
 * "SQUARE ONE RESOURCES sp. z o.o.", "Square One Resources", "AVENGA (Agencja Pracy, nr KRAZ: 8448)".
 * normalizeCompany() reduces all of them to one comparable key.
 */

const LEGAL_FORMS = [
  'spolka z ograniczona odpowiedzialnoscia',
  'spolka komandytowo akcyjna',
  'spolka komandytowa',
  'spolka akcyjna',
  'spolka jawna',
  'spolka cywilna',
  'sp z o o',
  'sp zoo',
  'sp k',
  'sp j',
  'sp p',
  's k a',
  'ska',
  's a',
  'sa',
  'ltd',
  'limited',
  'gmbh',
  'inc',
  'llc',
  'plc',
  'b v',
  'bv',
  'n v',
  'nv',
  'ag',
  'ab',
  'as',
  'oy',
  's r o',
  'sro',
  's a r l',
  'sarl',
  'sas',
  'srl',
  'corp',
  'corporation',
];

/** Country words that boards append to the brand ("Sii Polska", "Capco Poland"). */
const COUNTRY_SUFFIXES = ['polska', 'poland', 'pl'];

const LEGAL_FORM_RE = new RegExp(`(?:\\s(?:${LEGAL_FORMS.join('|')}))+$`);
const COUNTRY_RE = new RegExp(`\\s(?:${COUNTRY_SUFFIXES.join('|')})$`);

export function normalizeCompany(raw: string): string {
  let s = raw
    .replace(/[łŁ]/g, (c) => (c === 'ł' ? 'l' : 'L'))
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    // Parenthesised remarks: "(Agencja Pracy, nr KRAZ: 8448)"
    .replace(/\([^)]*\)/g, ' ')
    .replace(/&/g, ' and ')
    // Everything that is not a letter or digit becomes a separator ("o.o." -> "o o").
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

  // Strip legal forms and country suffixes repeatedly: "emagine polska sp z o o" -> "emagine".
  for (let previous = ''; previous !== s;) {
    previous = s;
    s = s.replace(LEGAL_FORM_RE, '').replace(COUNTRY_RE, '').trim();
  }
  return s;
}
