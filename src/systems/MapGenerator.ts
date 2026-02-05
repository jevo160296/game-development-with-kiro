import { MapTile, TileType, Position } from '../types';
import { MAP_CONFIG } from '../config/map';
import { ITEMS } from '../config/items';

/**
 * System for generating and managing the game map
 */
export class MapGenerator {
  /**
   * Creates a new map with the specified configuration
   * - Generates a 30x30 tile grid
   * - Places store at center position (15, 15)
   * - Adds boundary walls around map edges
   * - Adds some interior obstacles
   * 
   * @returns A 2D array of MapTiles representing the game world
   */
  static createMap(): MapTile[][] {
    const { width, height, storePosition } = MAP_CONFIG;
    
    // Initialize map with ground tiles
    const map: MapTile[][] = [];
    for (let y = 0; y < height; y++) {
      map[y] = [];
      for (let x = 0; x < width; x++) {
        map[y][x] = {
          type: TileType.Ground,
          passable: true,
        };
      }
    }

    // Add boundary walls
    for (let x = 0; x < width; x++) {
      // Top wall
      map[0][x] = {
        type: TileType.Wall,
        passable: false,
      };
      // Bottom wall
      map[height - 1][x] = {
        type: TileType.Wall,
        passable: false,
      };
    }
    
    for (let y = 0; y < height; y++) {
      // Left wall
      map[y][0] = {
        type: TileType.Wall,
        passable: false,
      };
      // Right wall
      map[y][width - 1] = {
        type: TileType.Wall,
        passable: false,
      };
    }

    // Add interior obstacles (some scattered walls)
    // Add a few small wall clusters for variety
    const obstacles: Position[] = [
      { x: 5, y: 5 },
      { x: 6, y: 5 },
      { x: 24, y: 5 },
      { x: 24, y: 6 },
      { x: 5, y: 24 },
      { x: 6, y: 24 },
      { x: 24, y: 24 },
      { x: 23, y: 24 },
      { x: 10, y: 15 },
      { x: 20, y: 15 },
      { x: 15, y: 10 },
      { x: 15, y: 20 },
    ];

    for (const pos of obstacles) {
      if (pos.x > 0 && pos.x < width - 1 && pos.y > 0 && pos.y < height - 1) {
        map[pos.y][pos.x] = {
          type: TileType.Wall,
          passable: false,
        };
      }
    }

    // Place store at center
    map[storePosition.y][storePosition.x] = {
      type: TileType.Store,
      passable: true,
    };

    return map;
  }

  /**
   * Spawns collectible items at random passable locations on the map
   * - Places items at random passable locations
   * - Ensures items don't spawn on walls or store
   * - Number of items determined by MAP_CONFIG.itemSpawnCount
   * 
   * @param map The map to spawn items on (will be modified in place)
   */
  static spawnItems(map: MapTile[][]): void {
    const { width, height, itemSpawnCount, storePosition } = MAP_CONFIG;
    const collectibleItems = [ITEMS.stick, ITEMS.stone];
    
    let itemsSpawned = 0;
    const maxAttempts = itemSpawnCount * 10; // Prevent infinite loop
    let attempts = 0;

    while (itemsSpawned < itemSpawnCount && attempts < maxAttempts) {
      attempts++;
      
      // Generate random position
      const x = Math.floor(Math.random() * width);
      const y = Math.floor(Math.random() * height);
      
      // Check if position is valid for item spawning
      const tile = map[y][x];
      const isStore = x === storePosition.x && y === storePosition.y;
      const hasItem = tile.item !== undefined;
      
      if (tile.passable && !isStore && !hasItem) {
        // Randomly select a collectible item
        const item = collectibleItems[Math.floor(Math.random() * collectibleItems.length)];
        map[y][x].item = item;
        itemsSpawned++;
      }
    }
  }

  /**
   * Checks if a position is passable (not a wall and within bounds)
   * 
   * @param position The position to check
   * @param map The game map
   * @returns True if the position is passable, false otherwise
   */
  static isPassable(position: Position, map: MapTile[][]): boolean {
    const { width, height } = MAP_CONFIG;
    
    // Check bounds
    if (position.x < 0 || position.x >= width || position.y < 0 || position.y >= height) {
      return false;
    }
    
    return map[position.y][position.x].passable;
  }

  /**
   * Gets all passable positions on the map (excluding store)
   * 
   * @param map The game map
   * @returns Array of passable positions
   */
  static getPassablePositions(map: MapTile[][]): Position[] {
    const { width, height, storePosition } = MAP_CONFIG;
    const positions: Position[] = [];
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const isStore = x === storePosition.x && y === storePosition.y;
        if (map[y][x].passable && !isStore) {
          positions.push({ x, y });
        }
      }
    }
    
    return positions;
  }
}
