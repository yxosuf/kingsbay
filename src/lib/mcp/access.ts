import { ToolError } from '@lovable.dev/mcp-js';

export function requireActiveCompany(member: { org_id: string; status: string } | null, company: { status: string } | null): string {
  if (!member || member.status !== 'active' || company?.status !== 'active') {
    throw new ToolError('An active staff account in an active company is required.');
  }
  return member.org_id;
}

export function requireCompanyProperty(property: { organization_id: string; is_active: boolean } | null, orgId: string): void {
  if (!property || !property.is_active || property.organization_id !== orgId) {
    throw new ToolError('Property is not accessible to your company.');
  }
}