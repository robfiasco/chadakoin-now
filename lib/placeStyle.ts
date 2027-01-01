// One place for how a Visit listing looks by category: its filter bucket,
// accent color and icon. The UI asks these functions instead of deciding
// per business.

import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { Place } from '../data/places';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export type FilterCat = 'all' | 'eat' | 'drink' | 'stay' | 'explore' | 'cannabis';
export type PlaceCat = Exclude<FilterCat, 'all'>;

// Per-category accent colors, the same on every theme.
export const CAT_COLOR: Record<PlaceCat, string> = {
  eat:      '#fbbf24',  // amber
  drink:    '#f97316',  // orange
  stay:     '#60a5fa',  // blue
  explore:  '#a78bfa',  // purple
  cannabis: '#34d399',  // green
};

const CAT_ICON: Record<PlaceCat, IconName> = {
  eat:      'restaurant-outline',
  drink:    'wine-outline',
  stay:     'bed-outline',
  explore:  'compass-outline',
  cannabis: 'leaf-outline',
};

export const FALLBACK_ICON: IconName = 'storefront-outline';
export const PARK_ICON: IconName = 'leaf-outline';
export const HOTEL_ICON: IconName = 'bed-outline';

export function mapCategory(place: Place): PlaceCat {
  const cats = place.categories;
  if (cats.includes('stay'))                          return 'stay';
  if (cats.includes('cannabis'))                      return 'cannabis';
  if (cats.includes('arts') || cats.includes('activity')) return 'explore';
  if (cats.includes('drinks')) return 'drink';
  return 'eat'; // food, coffee, mixed eat+drink
}

const hasGlyph = (name: string) => Object.prototype.hasOwnProperty.call(Ionicons.glyphMap, name);

// A place's own `icon` (pizza, coffee, beer…) is the subcategory; the
// category default covers a missing or misspelled one.
export function placeIcon(place: Place): IconName {
  if (place.icon && hasGlyph(place.icon)) return place.icon as IconName;
  return CAT_ICON[mapCategory(place)] ?? FALLBACK_ICON;
}

export function placeColor(place: Place): string {
  return CAT_COLOR[mapCategory(place)];
}

export { shortAddress } from './shortAddress';
