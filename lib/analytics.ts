// Business engagement events for the Visit tab: a deliberate no-op.
//
// Collection is deferred (see docs/runbooks/visit-placements.md → Analytics). The
// call sites are wired now so turning it on later is one function body,
// not a hunt through the UI. Until then this sends nothing, stores
// nothing and creates no identifiers, so the privacy policy and the App
// Store "Data Not Collected" label stay accurate.
//
// Not yet called: business_impression (needs visibility measurement) and
// phone taps (no phone numbers in the data yet).

import type { PlacementType } from './placementRules';

export type BusinessEvent =
  | 'business_impression'
  | 'business_expand'
  | 'business_website_click'
  | 'business_directions_click'
  | 'business_menu_click'
  | 'business_cta_click'
  | 'business_offer_click';

export interface BusinessEventProps {
  businessId: string;
  placementType: PlacementType;
  placementId?: string;
  category: string;
  sourceScreen: 'visit';
  action?: string;             // e.g. 'order_online' for a cta_click
}

export function trackBusinessEvent(_event: BusinessEvent, _props: BusinessEventProps): void {
  // Intentionally empty.
}
