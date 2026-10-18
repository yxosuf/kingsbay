export function guestPortalPath(slug: string, destination = '') {
  return `/book/${encodeURIComponent(slug)}${destination ? `/${destination}` : ''}`;
}

export function belongsToPortal(organizationId: string | null, portalId: string) {
  return organizationId !== null && organizationId === portalId;
}