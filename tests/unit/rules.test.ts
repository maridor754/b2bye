import { AGENCY_MARKER } from '../../src/core/rules/agency-marker-rule';
import type { OfferData } from '../../src/core/types';
import { rules } from './helpers';

const offer = (company: string): OfferData => ({ site: 'test', company });

describe('rule set', () => {
  it('hides default-list companies in enabled categories', () => {
    expect(rules().evaluate(offer('ACME STAFFING Sp. z o.o.'))).toMatchObject({
      action: 'hide',
      ruleId: 'default-list',
      category: 'staffing-agency',
    });
  });

  it('keeps companies from categories that are off by default', () => {
    expect(rules().evaluate(offer('Big Vendor'))).toBeUndefined();
    expect(
      rules({ categories: { 'it-services-vendor': true } }).evaluate(offer('Big Vendor')),
    ).toMatchObject({
      action: 'hide',
    });
  });

  it('respects categories switched off by the user', () => {
    expect(
      rules({ categories: { 'it-contracting': false } }).evaluate(offer('Body Lease')),
    ).toBeUndefined();
  });

  it('hides companies from the user list', () => {
    const set = rules({}, { blocked: [{ name: 'Product Co', addedAt: 0 }] });
    expect(set.evaluate(offer('PRODUCT CO S.A.'))).toMatchObject({
      action: 'hide',
      ruleId: 'user-block',
    });
  });

  it('lets "never hide" override every hiding rule', () => {
    const set = rules({}, { allowed: [{ name: 'acme staffing', addedAt: 0 }] });
    expect(set.evaluate(offer('Acme Staffing (Agencja Pracy, nr KRAZ: 1)'))).toMatchObject({
      action: 'keep',
      ruleId: 'user-allow',
    });
  });

  it('detects self-declared agency markers', () => {
    expect(rules().evaluate(offer('Unknown Ltd (Agencja Pracy, nr KRAZ: 123)'))).toMatchObject({
      action: 'hide',
      ruleId: 'agency-marker',
    });
    expect(
      rules({ detectAgencyMarkers: false }).evaluate(offer('Unknown (nr KRAZ: 1)')),
    ).toBeUndefined();
    expect(
      rules({ categories: { 'staffing-agency': false } }).evaluate(offer('Unknown (nr KRAZ: 1)')),
    ).toBeUndefined();
  });

  it('does not treat unrelated words as agency markers', () => {
    for (const name of ['Krazy Games', 'Agencja Kosmiczna', 'Kraków Tech']) {
      expect(AGENCY_MARKER.test(name)).toBe(false);
    }
  });

  it('leaves unknown companies alone', () => {
    expect(rules().evaluate(offer('Product Co'))).toBeUndefined();
  });
});
