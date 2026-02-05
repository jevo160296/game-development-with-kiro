import { CraftingRecipe } from '../types';

/**
 * All crafting recipes in the game
 */
export const RECIPES: CraftingRecipe[] = [
  {
    inputs: ['stick', 'stone'],
    output: 'axe',
  },
  {
    inputs: ['stick', 'stick'],
    output: 'wood_bundle',
  },
];
