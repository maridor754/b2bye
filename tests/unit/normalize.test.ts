import { normalizeCompany } from '../../src/core/normalize';

describe('normalizeCompany', () => {
  it.each([
    ['SQUARE ONE RESOURCES sp. z o.o.', 'square one resources'],
    ['Square One Resources', 'square one resources'],
    ['AVENGA (Agencja Pracy, nr KRAZ: 8448)', 'avenga'],
    ['emagine Polska', 'emagine'],
    ['Scalo Sp. z o.o.', 'scalo'],
    ['IT CONNECT Sp. z o.o. Sp. k.', 'it connect'],
    ['YARD CORPORATE SPÓŁKA Z OGRANICZONĄ ODPOWIEDZIALNOŚCIĄ', 'yard corporate'],
    ['B2B.NET S.A.', 'b2b net'],
    ['Connectis_', 'connectis'],
    ['Łódzka Firma Ślusarska', 'lodzka firma slusarska'],
    ['Samsung R&D Institute Poland', 'samsung r and d institute'],
    ['"SPOŁEM" POWSZECHNA SPÓŁDZIELNIA', 'spolem powszechna spoldzielnia'],
  ])('%s -> %s', (raw, expected) => {
    expect(normalizeCompany(raw)).toBe(expected);
  });

  it('keeps brand words that only look like suffixes mid-name', () => {
    expect(normalizeCompany('SA Solutions')).toBe('sa solutions');
    expect(normalizeCompany('Polska Grupa Energetyczna')).toBe('polska grupa energetyczna');
  });

  it('returns empty string for punctuation-only input', () => {
    expect(normalizeCompany(' ... ')).toBe('');
  });
});
