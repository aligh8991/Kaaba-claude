import type { MessageKey } from '../../i18n/locales/en';

/** How a person looks. Kept small and simple: gender, skin tone and outfit color. */
export type Gender = 'male' | 'female';

export interface Appearance {
  gender: Gender;
  /** Index into SKIN_TONES. */
  skin: number;
  /** Index into OUTFITS[gender]. */
  outfit: number;
}

export interface OutfitOption {
  id: string;
  labelKey: MessageKey;
  /** Main cloth color and its shaded variant. */
  color: number;
  shade: number;
}

export const SKIN_TONES: readonly number[] = [0xf5d5b8, 0xe0b48a, 0xc68e63, 0x9a6540, 0x6b432b];

/**
 * Men wear a white two-piece Ihram (white, cream or light gray cloth). Women wear modest full-body
 * clothing; white is a design choice, not a requirement, so a dark option is offered too.
 */
export const OUTFITS: Record<Gender, readonly OutfitOption[]> = {
  male: [
    { id: 'white', labelKey: 'character.outfit.white', color: 0xf4f1ea, shade: 0xcfc9ba },
    { id: 'cream', labelKey: 'character.outfit.cream', color: 0xe8dcc0, shade: 0xc2b48f },
    { id: 'gray', labelKey: 'character.outfit.gray', color: 0xcfd2d4, shade: 0xa3a7ab },
  ],
  female: [
    { id: 'white', labelKey: 'character.outfit.white', color: 0xf4f1ea, shade: 0xcfc9ba },
    { id: 'cream', labelKey: 'character.outfit.cream', color: 0xe8dcc0, shade: 0xc2b48f },
    { id: 'black', labelKey: 'character.outfit.black', color: 0x2a262e, shade: 0x151217 },
  ],
};

export const DEFAULT_APPEARANCE: Appearance = { gender: 'male', skin: 1, outfit: 0 };

export function appearanceKey(a: Appearance): string {
  return `${a.gender}-${a.skin}-${a.outfit}`;
}

/** Accepts only a complete, in-range appearance (used when reading saved data). */
export function parseAppearance(value: unknown): Appearance | null {
  if (!value || typeof value !== 'object') return null;
  const { gender, skin, outfit } = value as Record<string, unknown>;
  if (gender !== 'male' && gender !== 'female') return null;
  if (!Number.isInteger(skin) || (skin as number) < 0 || (skin as number) >= SKIN_TONES.length) return null;
  if (!Number.isInteger(outfit) || (outfit as number) < 0 || (outfit as number) >= OUTFITS[gender].length) return null;
  return { gender, skin: skin as number, outfit: outfit as number };
}

/** A varied, repeatable appearance for crowd members. */
export function randomAppearance(rng: () => number): Appearance {
  const gender: Gender = rng() < 0.58 ? 'male' : 'female';
  return {
    gender,
    skin: Math.floor(rng() * SKIN_TONES.length),
    outfit: Math.floor(rng() * OUTFITS[gender].length),
  };
}
