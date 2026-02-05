import { describe, it, expect } from 'vitest';
import { MapGenerator } from '../../src/systems/MapGenerator';
import { MovementSystem } from '../../src/systems/MovementSystem';
import { MAP_CONFIG } from '../../src/config/map';

describe('Map Integration', () => {
  it('should create a playable map with movement', () => {
    // Generate map
    const map = MapGenerator.createMap();
    MapGenerator.spawnItems(map);
    
    // Create movement system
    const movementSystem = new MovementSystem();
    
    // Start character at a passable position near center
    let position = { x: 14, y: 14 };
    
    // Verify starting position is passable
    expect(map[position.y][position.x].passable).toBe(true);
    
    // Try moving in various directions
    const newPosition = movementSystem.move(position, 'right', map);
    
    // Should be able to move to store (which is passable)
    expect(newPosition.x).toBe(15);
    expect(newPosition.y).toBe(14);
  });

  it('should prevent movement into walls', () => {
    const map = MapGenerator.createMap();
    const movementSystem = new MovementSystem();
    
    // Start at position next to top wall
    const position = { x: 5, y: 1 };
    
    // Try to move up into wall
    const newPosition = movementSystem.move(position, 'up', map);
    
    // Position should not change
    expect(newPosition).toEqual(position);
  });

  it('should allow collecting items from map', () => {
    const map = MapGenerator.createMap();
    MapGenerator.spawnItems(map);
    
    // Find a tile with an item
    let itemPosition = null;
    for (let y = 0; y < MAP_CONFIG.height; y++) {
      for (let x = 0; x < MAP_CONFIG.width; x++) {
        if (map[y][x].item) {
          itemPosition = { x, y };
          break;
        }
      }
      if (itemPosition) break;
    }
    
    expect(itemPosition).not.toBeNull();
    
    if (itemPosition) {
      // Verify item exists
      const item = map[itemPosition.y][itemPosition.x].item;
      expect(item).toBeDefined();
      expect(['stick', 'stone']).toContain(item!.id);
      
      // Simulate collection by removing item
      map[itemPosition.y][itemPosition.x].item = undefined;
      
      // Verify item is removed
      expect(map[itemPosition.y][itemPosition.x].item).toBeUndefined();
    }
  });

  it('should have store accessible from adjacent tiles', () => {
    const map = MapGenerator.createMap();
    const movementSystem = new MovementSystem();
    const { storePosition } = MAP_CONFIG;
    
    // Test all four directions around store
    const adjacentPositions = [
      { x: storePosition.x - 1, y: storePosition.y }, // left
      { x: storePosition.x + 1, y: storePosition.y }, // right
      { x: storePosition.x, y: storePosition.y - 1 }, // up
      { x: storePosition.x, y: storePosition.y + 1 }, // down
    ];
    
    for (const pos of adjacentPositions) {
      // Should be able to move from adjacent position to store
      const canMoveToStore = movementSystem.canMove(pos, 
        pos.x < storePosition.x ? 'right' :
        pos.x > storePosition.x ? 'left' :
        pos.y < storePosition.y ? 'down' : 'up',
        map
      );
      
      expect(canMoveToStore).toBe(true);
    }
  });

  it('should have enough passable space for gameplay', () => {
    const map = MapGenerator.createMap();
    const passablePositions = MapGenerator.getPassablePositions(map);
    
    // Should have plenty of room to move around
    // With 30x30 map (900 tiles), boundary walls (116 tiles), 
    // and some interior obstacles, we should have at least 700 passable tiles
    expect(passablePositions.length).toBeGreaterThan(700);
  });
});
