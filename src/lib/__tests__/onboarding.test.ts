import { describe, expect, it } from 'vitest';
import { shouldOfferOnboarding } from '@/lib/onboarding';

const newAdmin = { isAdmin: true, settingsLoading: false, propertiesLoading: false, completed: false, propertyCount: 0 };

describe('Setup eligibility', () => {
  it('offers setup to a new admin with zero properties', () => {
    expect(shouldOfferOnboarding(newAdmin)).toBe(true);
  });
  it('never offers setup before properties finish loading', () => {
    expect(shouldOfferOnboarding({ ...newAdmin, propertiesLoading: true })).toBe(false);
  });
  it('waits for saved completion settings', () => {
    expect(shouldOfferOnboarding({ ...newAdmin, settingsLoading: true })).toBe(false);
  });
  it('does not offer setup after completion or skip', () => {
    expect(shouldOfferOnboarding({ ...newAdmin, completed: true })).toBe(false);
  });
  it('does not offer setup to an existing two-property company', () => {
    expect(shouldOfferOnboarding({ ...newAdmin, propertyCount: 2 })).toBe(false);
  });
  it('does not offer admin setup to a viewer or other non-admin', () => {
    expect(shouldOfferOnboarding({ ...newAdmin, isAdmin: false })).toBe(false);
  });
});