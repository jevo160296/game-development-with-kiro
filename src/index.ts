/**
 * Main entry point for the survival crafting game
 * This file will be populated with the game initialization logic
 */

// Export all types
export * from './types';

// Export all configurations
export { ITEMS } from './config/items';
export { RECIPES } from './config/recipes';
export { SURVIVAL_CONFIG } from './config/survival';
export { MAP_CONFIG } from './config/map';

// Export game systems
export { MovementSystem } from './systems/MovementSystem';
export { InventorySystem } from './systems/InventorySystem';
export { CraftingSystem } from './systems/CraftingSystem';
export { StoreSystem } from './systems/StoreSystem';
export { SurvivalSystem } from './systems/SurvivalSystem';
export { GameManager } from './systems/GameManager';
export { MapGenerator } from './systems/MapGenerator';
