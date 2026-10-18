import { describe, expect, it } from 'vitest';
import { belongsToPortal, guestPortalPath } from '../guestPortal';

describe('company guest portals', () => {
  it('does not accept another company profile', () => {
    expect(belongsToPortal('company-a', 'company-b')).toBe(false);
    expect(belongsToPortal('company-a', 'company-a')).toBe(true);
    expect(belongsToPortal(null, 'company-a')).toBe(false);
  });
  it('keeps booking links in the selected company', () => {
    expect(guestPortalPath('kings-bay', 'bookings/123')).toBe('/book/kings-bay/bookings/123');
    expect(guestPortalPath('another-villa', 'login')).toBe('/book/another-villa/login');
  });
});