export function shouldOfferOnboarding(input: {
  isAdmin: boolean;
  settingsLoading: boolean;
  propertiesLoading: boolean;
  completed: boolean;
  propertyCount: number;
}): boolean {
  return input.isAdmin && !input.settingsLoading && !input.propertiesLoading
    && !input.completed && input.propertyCount === 0;
}