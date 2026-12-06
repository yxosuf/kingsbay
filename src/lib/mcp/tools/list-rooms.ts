import { defineTool, ToolError } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { staffDatabase } from '../supabase';
import { requireCompanyProperty } from '../access';

export default defineTool({
  name: 'list_rooms', title: 'List property rooms',
  description: 'List up to 100 rooms and current operational status for an accessible company property; this is not date-based booking availability.',
  inputSchema: { property_id: z.string().uuid().describe('Property ID returned by list_properties.') },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ property_id }, ctx) => {
    const { db, orgId } = await staffDatabase(ctx);
    const { data: property, error: propertyError } = await db.from('properties').select('organization_id,is_active').eq('id', property_id).eq('organization_id', orgId).maybeSingle();
    if (propertyError) throw new ToolError('Property access could not be verified.');
    requireCompanyProperty(property, orgId);
    const { data, error } = await db.from('rooms').select('id,room_number,room_type,status,housekeeping_status,max_guests').eq('property_id', property_id).order('room_number').limit(100);
    if (error) throw new ToolError('Could not load rooms.');
    const rooms = (data ?? []).map(r => ({ id: r.id, room_number: r.room_number, room_type: r.room_type, status: r.status, housekeeping_status: r.housekeeping_status, max_guests: r.max_guests }));
    return { content: [{ type: 'text', text: JSON.stringify(rooms) }], structuredContent: { rooms } };
  },
});