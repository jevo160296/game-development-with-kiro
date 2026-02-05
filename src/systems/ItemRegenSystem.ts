import { GameState, MapTile, ItemRegenTimer } from '../types';
import { ITEMS, ITEM_REGEN_CONFIG } from '../config/items';
import { MAP_CONFIG } from '../config/map';

/**
 * ItemRegenSystem handles automatic regeneration of collectible items on the map
 * 
 * Responsibilities:
 * - Track time since last spawn for each item type
 * - Spawn new items when below max count and timer expires
 * - Respect max count limits per item type
 * - Use different regeneration rates for different items
 */
export class ItemRegenSystem {
  /**
   * Initialize regeneration timers for all configured items
   */
  static initializeTimers(): ItemRegenTimer[] {
    return ITEM_REGEN_CONFIG.map(config => ({
      itemId: config.itemId,
      timeSinceLastSpawn: 0,
    }));
  }

  /**
   * Update regeneration timers and spawn items as needed
   * 
   * @param gameState - Current game state
   * @param deltaTime - Time elapsed since last update in seconds
   */
  static updateRegeneration(gameState: GameState, deltaTime: number): void {
    // Don't regenerate if game is over
    if (gameState.gameOver) {
      return;
    }

    // Update each item type's regeneration timer
    for (const timer of gameState.itemRegenTimers) {
      // Find the config for this item
      const config = ITEM_REGEN_CONFIG.find(c => c.itemId === timer.itemId);
      if (!config) continue;

      // Increment timer
      timer.timeSinceLastSpawn += deltaTime;

      // Check if it's time to spawn
      if (timer.timeSinceLastSpawn >= config.regenRate) {
        // Count current items of this type on the map
        const currentCount = this.countItemsOnMap(gameState.map, timer.itemId);

        // Spawn if below max count
        if (currentCount < config.maxCount) {
          const itemsToSpawn = Math.min(
            config.regenAmount,
            config.maxCount - currentCount
          );

          this.spawnItems(gameState.map, timer.itemId, itemsToSpawn);
        }

        // Reset timer
        timer.timeSinceLastSpawn = 0;
      }
    }
  }

  /**
   * Count how many items of a specific type are currently on the map
   * 
   * @param map - The game map
   * @param itemId - ID of the item to count
   * @returns Number of items of this type on the map
   */
  private static countItemsOnMap(map: MapTile[][], itemId: string): number {
    let count = 0;

    for (let y = 0; y < map.length; y++) {
      for (let x = 0; x < map[y].length; x++) {
        if (map[y][x].item?.id === itemId) {
          count++;
        }
      }
    }

    return count;
  }

  /**
   * Spawn a specific number of items on the map at random passable locations
   * 
   * @param map - The game map
   * @param itemId - ID of the item to spawn
   * @param count - Number of items to spawn
   */
  private static spawnItems(map: MapTile[][], itemId: string, count: number): void {
    const item = ITEMS[itemId];
    if (!item) {
      console.warn(`Item ${itemId} not found in ITEMS database`);
      return;
    }

    const { width, height, storePosition } = MAP_CONFIG;
    let spawned = 0;
    const maxAttempts = count * 20; // Prevent infinite loop
    let attempts = 0;

    while (spawned < count && attempts < maxAttempts) {
      attempts++;

      // Generate random position
      const x = Math.floor(Math.random() * width);
      const y = Math.floor(Math.random() * height);

      // Check if position is valid for item spawning
      const tile = map[y][x];
      const isStore = x === storePosition.x && y === storePosition.y;
      const hasItem = tile.item !== undefined;

      if (tile.passable && !isStore && !hasItem) {
        // Spawn the item
        map[y][x].item = item;
        spawned++;
      }
    }

    if (spawned < count) {
      console.warn(`Could only spawn ${spawned}/${count} ${itemId}s - map may be full`);
    }
  }

  /**
   * Get current item counts on the map for debugging/display
   * 
   * @param map - The game map
   * @returns Object mapping item IDs to their current counts
   */
  static getItemCounts(map: MapTile[][]): Record<string, number> {
    const counts: Record<string, number> = {};

    for (const config of ITEM_REGEN_CONFIG) {
      counts[config.itemId] = this.countItemsOnMap(map, config.itemId);
    }

    return counts;
  }
}
