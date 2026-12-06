import { defineTool, ToolError } from '@lovable.dev/mcp-js';
import { staffDatabase } from '../supabase';

export default defineTool({
  name: 'list_properties', title: 'List company properties',
  description: 'List up to 100 active properties accessible to the signed-in staff member in their company.',
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_args, ctx) => {
    const { db, orgId } = await staffDatabase(ctx);
    const { data, error } = await db.from('properties').select('id,name,property_type,location').eq('organization_id', orgId).eq('is_active', true).order('name').limit(100);
    if (error) throw new ToolError('Could not load properties.');
    const properties = (data ?? []).map(p => ({ id: p.id, name: p.name, property_type: p.property_type, location: p.location }));
    return { content: [{ type: 'text', text: JSON.stringify(properties) }], structuredContent: { properties } };
  },
});