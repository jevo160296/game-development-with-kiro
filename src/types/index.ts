/**
 * Core type definitions for the survival crafting game
 */

/**
 * Represents a 2D position on the game map
 */
export interface Position {
  x: number;
  y: number;
}

/**
 * Survival statistics for the character (all values 0-100)
 */
export interface SurvivalStats {
  hunger: number;    // 0-100, death at 0
  sleep: number;     // 0-100, affects hunger decay
  happiness: number; // 0-100, affects hunger decay
}

/**
 * Types of items in the game
 */
export enum ItemType {
  Collectible = "collectible",
  Crafted = "crafted",
  Food = "food",
  Housing = "housing",
  Clothes = "clothes"
}

/**
 * Effect an item has on survival stats when consumed
 */
export interface StatEffect {
  hunger?: number;
  sleep?: number;
  happiness?: number;
}

/**
 * Represents an item in the game
 */
export interface Item {
  id: string;
  name: string;
  type: ItemType;
  sellValue: number;
  buyValue: number;
  statEffect?: StatEffect;
  svgPath?: string;  // Optional path to SVG file for rendering
}

/**
 * Character inventory with capacity limit
 */
export interface Inventory {
  items: Item[];
  maxCapacity: number;
}

/**
 * The player character
 */
export interface Character {
  position: Position;
  inventory: Inventory;
  stats: SurvivalStats;
  money: number;
}

/**
 * Recipe for crafting items
 */
export interface CraftingRecipe {
  inputs: string[];  // Item IDs required
  output: string;    // Item ID produced
}

/**
 * Result of a crafting attempt
 */
export interface CraftResult {
  success: boolean;
  craftedItem?: Item;
  message: string;
}

/**
 * Types of map tiles
 */
export enum TileType {
  Ground = "ground",
  Wall = "wall",
  Store = "store",
  Road = "road"
}

/**
 * A single tile on the game map
 */
export interface MapTile {
  type: TileType;
  passable: boolean;
  item?: Item;
}

/**
 * Item regeneration timer tracking
 */
export interface ItemRegenTimer {
  itemId: string;
  timeSinceLastSpawn: number;  // Time in seconds since last spawn
}

/**
 * Complete game state
 */
export interface GameState {
  character: Character;
  map: MapTile[][];
  craftingRecipes: CraftingRecipe[];
  gameOver: boolean;
  lastUpdateTime: number;
  itemRegenTimers: ItemRegenTimer[];  // Track regeneration timers for each item type
}

/**
 * Direction for character movement
 */
export type Direction = 'up' | 'down' | 'left' | 'right';

/**
 * Configuration for map generation
 */
export interface MapConfig {
  width: number;
  height: number;
  tileSize: number;
  storePosition: Position;
  itemSpawnCount: number;
}
