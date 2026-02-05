import { Item, ItemType } from '../types';

/**
 * Database of all items in the game
 */
export const ITEMS: Record<string, Item> = {
  stick: {
    id: 'stick',
    name: 'Stick',
    type: ItemType.Collectible,
    sellValue: 5,
    buyValue: 0,
  },
  stone: {
    id: 'stone',
    name: 'Stone',
    type: ItemType.Collectible,
    sellValue: 5,
    buyValue: 0,
  },
  axe: {
    id: 'axe',
    name: 'Axe',
    type: ItemType.Crafted,
    sellValue: 20,
    buyValue: 0,
  },
  wood_bundle: {
    id: 'wood_bundle',
    name: 'Wood Bundle',
    type: ItemType.Crafted,
    sellValue: 15,
    buyValue: 0,
  },
  food: {
    id: 'food',
    name: 'Food',
    type: ItemType.Food,
    sellValue: 0,
    buyValue: 10,
    statEffect: { hunger: 30 },
  },
  bed: {
    id: 'bed',
    name: 'Bed',
    type: ItemType.Housing,
    sellValue: 0,
    buyValue: 15,
    statEffect: { sleep: 40 },
  },
  shirt: {
    id: 'shirt',
    name: 'Shirt',
    type: ItemType.Clothes,
    sellValue: 0,
    buyValue: 12,
    statEffect: { happiness: 35 },
  },
};
