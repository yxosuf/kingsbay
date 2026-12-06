import { describe, expect, it } from 'vitest';
import { requireActiveCompany, requireCompanyProperty } from '../mcp/access';
describe('MCP company boundaries', () => {
  it('rejects guests without staff membership', () => {
    expect(() => requireActiveCompany(null, { status: 'active' })).toThrow();
  });
  it('rejects suspended companies', () => {
    expect(() => requireActiveCompany({ org_id: 'kai-beach', status: 'active' }, { status: 'suspended' })).toThrow();
  });
  it('allows an active company staff member including read-only roles', () => {
    expect(requireActiveCompany({ org_id: 'kai-beach', status: 'active' }, { status: 'active' })).toBe('kai-beach');
  });
  it('rejects another company property', () => {
    expect(() => requireCompanyProperty({ organization_id: 'kings-bay', is_active: true }, 'kai-beach')).toThrow();
  });
  it('allows only active properties of the same company', () => {
    expect(() => requireCompanyProperty({ organization_id: 'kai-beach', is_active: true }, 'kai-beach')).not.toThrow();
    expect(() => requireCompanyProperty({ organization_id: 'kai-beach', is_active: false }, 'kai-beach')).toThrow();
  });
});