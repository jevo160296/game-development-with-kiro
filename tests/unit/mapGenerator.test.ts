import { describe, it, expect } from 'vitest';
import { MapGenerator } from '../../src/systems/MapGenerator';
import { TileType } from '../../src/types';
import { MAP_CONFIG } from '../../src/config/map';

describe('MapGenerator', () => {
  describe('createMap', () => {
    it('should create a map with correct dimensions', () => {
      const map = MapGenerator.createMap();
      
      expect(map.length).toBe(MAP_CONFIG.height);
      expect(map[0].length).toBe(MAP_CONFIG.width);
    });

    it('should place store at center position', () => {
      const map = MapGenerator.createMap();
      const { storePosition } = MAP_CONFIG;
      
      const storeTile = map[storePosition.y][storePosition.x];
      expect(storeTile.type).toBe(TileType.Store);
      expect(storeTile.passable).toBe(true);
    });

    it('should create boundary walls around map edges', () => {
      const map = MapGenerator.createMap();
      const { width, height } = MAP_CONFIG;
      
      // Check top and bottom walls
      for (let x = 0; x < width; x++) {
        expect(map[0][x].type).toBe(TileType.Wall);
        expect(map[0][x].passable).toBe(false);
        expect(map[height - 1][x].type).toBe(TileType.Wall);
        expect(map[height - 1][x].passable).toBe(false);
      }
      
      // Check left and right walls
      for (let y = 0; y < height; y++) {
        expect(map[y][0].type).toBe(TileType.Wall);
        expect(map[y][0].passable).toBe(false);
        expect(map[y][width - 1].type).toBe(TileType.Wall);
        expect(map[y][width - 1].passable).toBe(false);
      }
    });

    it('should have interior obstacles', () => {
      const map = MapGenerator.createMap();
      
      // Count interior walls (excluding boundaries)
      let interiorWalls = 0;
      for (let y = 1; y < MAP_CONFIG.height - 1; y++) {
        for (let x = 1; x < MAP_CONFIG.width - 1; x++) {
          if (map[y][x].type === TileType.Wall) {
            interiorWalls++;
          }
        }
      }
      
      // Should have some interior obstacles
      expect(interiorWalls).toBeGreaterThan(0);
    });

    it('should have passable ground tiles in interior', () => {
      const map = MapGenerator.createMap();
      
      // Count passable tiles
      let passableTiles = 0;
      for (let y = 1; y < MAP_CONFIG.height - 1; y++) {
        for (let x = 1; x < MAP_CONFIG.width - 1; x++) {
          if (map[y][x].passable) {
            passableTiles++;
          }
        }
      }
      
      // Should have many passable tiles for gameplay
      expect(passableTiles).toBeGreaterThan(100);
    });
  });

  describe('spawnItems', () => {
    it('should spawn the configured number of items', () => {
      const map = MapGenerator.createMap();
      MapGenerator.spawnItems(map);
      
      // Count items on map
      let itemCount = 0;
      for (let y = 0; y < MAP_CONFIG.height; y++) {
        for (let x = 0; x < MAP_CONFIG.width; x++) {
          if (map[y][x].item) {
            itemCount++;
          }
        }
      }
      
      expect(itemCount).toBe(MAP_CONFIG.itemSpawnCount);
    });

    it('should not spawn items on walls', () => {
      const map = MapGenerator.createMap();
      MapGenerator.spawnItems(map);
      
      // Check that no walls have items
      for (let y = 0; y < MAP_CONFIG.height; y++) {
        for (let x = 0; x < MAP_CONFIG.width; x++) {
          if (map[y][x].type === TileType.Wall) {
            expect(map[y][x].item).toBeUndefined();
          }
        }
      }
    });

    it('should not spawn items on store tile', () => {
      const map = MapGenerator.createMap();
      MapGenerator.spawnItems(map);
      
      const { storePosition } = MAP_CONFIG;
      const storeTile = map[storePosition.y][storePosition.x];
      
      expect(storeTile.item).toBeUndefined();
    });

    it('should only spawn collectible items', () => {
      const map = MapGenerator.createMap();
      MapGenerator.spawnItems(map);
      
      // Check all spawned items are collectibles (stick or stone)
      for (let y = 0; y < MAP_CONFIG.height; y++) {
        for (let x = 0; x < MAP_CONFIG.width; x++) {
          const item = map[y][x].item;
          if (item) {
            expect(['stick', 'stone']).toContain(item.id);
          }
        }
      }
    });
  });

  describe('isPassable', () => {
    it('should return false for positions out of bounds', () => {
      const map = MapGenerator.createMap();
      
      expect(MapGenerator.isPassable({ x: -1, y: 5 }, map)).toBe(false);
      expect(MapGenerator.isPassable({ x: 5, y: -1 }, map)).toBe(false);
      expect(MapGenerator.isPassable({ x: 30, y: 5 }, map)).toBe(false);
      expect(MapGenerator.isPassable({ x: 5, y: 30 }, map)).toBe(false);
    });

    it('should return false for wall tiles', () => {
      const map = MapGenerator.createMap();
      
      // Test boundary walls
      expect(MapGenerator.isPassable({ x: 0, y: 5 }, map)).toBe(false);
      expect(MapGenerator.isPassable({ x: 29, y: 5 }, map)).toBe(false);
      expect(MapGenerator.isPassable({ x: 5, y: 0 }, map)).toBe(false);
      expect(MapGenerator.isPassable({ x: 5, y: 29 }, map)).toBe(false);
    });

    it('should return true for passable tiles', () => {
      const map = MapGenerator.createMap();
      
      // Test some interior ground tiles
      expect(MapGenerator.isPassable({ x: 1, y: 1 }, map)).toBe(true);
      expect(MapGenerator.isPassable({ x: 15, y: 15 }, map)).toBe(true); // Store is passable
    });
  });

  describe('getPassablePositions', () => {
    it('should return array of passable positions', () => {
      const map = MapGenerator.createMap();
      const positions = MapGenerator.getPassablePositions(map);
      
      expect(positions.length).toBeGreaterThan(0);
      
      // Verify all returned positions are actually passable
      for (const pos of positions) {
        expect(map[pos.y][pos.x].passable).toBe(true);
      }
    });

    it('should exclude store position', () => {
      const map = MapGenerator.createMap();
      const positions = MapGenerator.getPassablePositions(map);
      const { storePosition } = MAP_CONFIG;
      
      const hasStore = positions.some(
        pos => pos.x === storePosition.x && pos.y === storePosition.y
      );
      
      expect(hasStore).toBe(false);
    });

    it('should exclude wall positions', () => {
      const map = MapGenerator.createMap();
      const positions = MapGenerator.getPassablePositions(map);
      
      // Verify no walls in returned positions
      for (const pos of positions) {
        expect(map[pos.y][pos.x].type).not.toBe(TileType.Wall);
      }
    });
  });
});
