import { Item, ItemType } from '../types';

/**
 * Item regeneration configuration
 * Defines how items respawn on the map
 */
export interface ItemRegenConfig {
  itemId: string;
  maxCount: number;        // Maximum number of this item on the map
  regenRate: number;       // Time in seconds between spawns
  regenAmount: number;     // Number of items to spawn each time
}

/**
 * Regeneration settings for collectible items
 */
export const ITEM_REGEN_CONFIG: ItemRegenConfig[] = [
  {
    itemId: 'stick',
    maxCount: 15,           // Max 15 sticks on map
    regenRate: 5,           // Spawn every 5 seconds
    regenAmount: 1,         // Spawn 1 stick at a time
  },
  {
    itemId: 'stone',
    maxCount: 10,           // Max 10 stones on map
    regenRate: 8,           // Spawn every 8 seconds (slower than sticks)
    regenAmount: 1,         // Spawn 1 stone at a time
  },
];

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
    svgPath: '/assets/items/stick.svg',
  },
  stone: {
    id: 'stone',
    name: 'Stone',
    type: ItemType.Collectible,
    sellValue: 5,
    buyValue: 0,
    svgPath: '/assets/items/stone.svg',
  },
  axe: {
    id: 'axe',
    name: 'Axe',
    type: ItemType.Crafted,
    sellValue: 20,
    buyValue: 0,
    svgPath: '/assets/items/axe.svg',
  },
  wood_bundle: {
    id: 'wood_bundle',
    name: 'Wood Bundle',
    type: ItemType.Crafted,
    sellValue: 15,
    buyValue: 0,
    svgPath: '/assets/items/wood_bundle.svg',
  },
  food: {
    id: 'food',
    name: 'Food',
    type: ItemType.Food,
    sellValue: 0,
    buyValue: 10,
    statEffect: { hunger: 30 },
    svgPath: '/assets/items/food.svg',
  },
  bed: {
    id: 'bed',
    name: 'Bed',
    type: ItemType.Housing,
    sellValue: 0,
    buyValue: 15,
    statEffect: { sleep: 40 },
    svgPath: '/assets/items/bed.svg',
  },
  shirt: {
    id: 'shirt',
    name: 'Shirt',
    type: ItemType.Clothes,
    sellValue: 0,
    buyValue: 12,
    statEffect: { happiness: 35 },
    svgPath: '/assets/items/shirt.svg',
  },
};
