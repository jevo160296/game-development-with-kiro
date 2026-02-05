import { describe, it, expect, beforeEach } from 'vitest';
import { MovementSystem } from '../../src/systems/MovementSystem';
import { MapTile, TileType, Position } from '../../src/types';

describe('MovementSystem', () => {
  let movementSystem: MovementSystem;
  let testMap: MapTile[][];

  beforeEach(() => {
    movementSystem = new MovementSystem();
    
    // Create a simple 5x5 test map
    // Layout:
    // W W W W W  (W = Wall, G = Ground, S = Store)
    // W G G G W
    // W G S G W
    // W G G G W
    // W W W W W
    testMap = [
      [
        { type: TileType.Wall, passable: false },
        { type: TileType.Wall, passable: false },
        { type: TileType.Wall, passable: false },
        { type: TileType.Wall, passable: false },
        { type: TileType.Wall, passable: false }
      ],
      [
        { type: TileType.Wall, passable: false },
        { type: TileType.Ground, passable: true },
        { type: TileType.Ground, passable: true },
        { type: TileType.Ground, passable: true },
        { type: TileType.Wall, passable: false }
      ],
      [
        { type: TileType.Wall, passable: false },
        { type: TileType.Ground, passable: true },
        { type: TileType.Store, passable: true },
        { type: TileType.Ground, passable: true },
        { type: TileType.Wall, passable: false }
      ],
      [
        { type: TileType.Wall, passable: false },
        { type: TileType.Ground, passable: true },
        { type: TileType.Ground, passable: true },
        { type: TileType.Ground, passable: true },
        { type: TileType.Wall, passable: false }
      ],
      [
        { type: TileType.Wall, passable: false },
        { type: TileType.Wall, passable: false },
        { type: TileType.Wall, passable: false },
        { type: TileType.Wall, passable: false },
        { type: TileType.Wall, passable: false }
      ]
    ];
  });

  describe('isWithinBounds', () => {
    it('should return true for positions within map boundaries', () => {
      expect(movementSystem.isWithinBounds({ x: 0, y: 0 }, testMap)).toBe(true);
      expect(movementSystem.isWithinBounds({ x: 2, y: 2 }, testMap)).toBe(true);
      expect(movementSystem.isWithinBounds({ x: 4, y: 4 }, testMap)).toBe(true);
    });

    it('should return false for positions outside map boundaries', () => {
      expect(movementSystem.isWithinBounds({ x: -1, y: 0 }, testMap)).toBe(false);
      expect(movementSystem.isWithinBounds({ x: 0, y: -1 }, testMap)).toBe(false);
      expect(movementSystem.isWithinBounds({ x: 5, y: 0 }, testMap)).toBe(false);
      expect(movementSystem.isWithinBounds({ x: 0, y: 5 }, testMap)).toBe(false);
      expect(movementSystem.isWithinBounds({ x: 10, y: 10 }, testMap)).toBe(false);
    });

    it('should return false for empty map', () => {
      expect(movementSystem.isWithinBounds({ x: 0, y: 0 }, [])).toBe(false);
    });
  });

  describe('canMove', () => {
    it('should return true for valid movement to passable tiles', () => {
      const position: Position = { x: 2, y: 2 }; // Center (store)
      
      expect(movementSystem.canMove(position, 'up', testMap)).toBe(true);
      expect(movementSystem.canMove(position, 'down', testMap)).toBe(true);
      expect(movementSystem.canMove(position, 'left', testMap)).toBe(true);
      expect(movementSystem.canMove(position, 'right', testMap)).toBe(true);
    });

    it('should return false for movement into walls', () => {
      const position: Position = { x: 1, y: 1 }; // Top-left passable tile
      
      expect(movementSystem.canMove(position, 'up', testMap)).toBe(false); // Wall above
      expect(movementSystem.canMove(position, 'left', testMap)).toBe(false); // Wall to left
    });

    it('should return false for movement out of bounds', () => {
      const position: Position = { x: 0, y: 0 }; // Top-left corner
      
      expect(movementSystem.canMove(position, 'up', testMap)).toBe(false);
      expect(movementSystem.canMove(position, 'left', testMap)).toBe(false);
    });

    it('should return false for movement from edge positions', () => {
      const bottomRight: Position = { x: 4, y: 4 };
      
      expect(movementSystem.canMove(bottomRight, 'down', testMap)).toBe(false);
      expect(movementSystem.canMove(bottomRight, 'right', testMap)).toBe(false);
    });
  });

  describe('move', () => {
    it('should update position when moving in valid directions', () => {
      const startPos: Position = { x: 2, y: 2 };
      
      // Move up
      let newPos = movementSystem.move(startPos, 'up', testMap);
      expect(newPos).toEqual({ x: 2, y: 1 });
      
      // Move down
      newPos = movementSystem.move(startPos, 'down', testMap);
      expect(newPos).toEqual({ x: 2, y: 3 });
      
      // Move left
      newPos = movementSystem.move(startPos, 'left', testMap);
      expect(newPos).toEqual({ x: 1, y: 2 });
      
      // Move right
      newPos = movementSystem.move(startPos, 'right', testMap);
      expect(newPos).toEqual({ x: 3, y: 2 });
    });

    it('should return unchanged position when moving into walls', () => {
      const position: Position = { x: 1, y: 1 };
      
      // Try to move up into wall
      let newPos = movementSystem.move(position, 'up', testMap);
      expect(newPos).toEqual(position);
      
      // Try to move left into wall
      newPos = movementSystem.move(position, 'left', testMap);
      expect(newPos).toEqual(position);
    });

    it('should return unchanged position when moving out of bounds', () => {
      const position: Position = { x: 0, y: 0 };
      
      // Try to move up (out of bounds)
      let newPos = movementSystem.move(position, 'up', testMap);
      expect(newPos).toEqual(position);
      
      // Try to move left (out of bounds)
      newPos = movementSystem.move(position, 'left', testMap);
      expect(newPos).toEqual(position);
    });

    it('should allow movement to store tiles', () => {
      const position: Position = { x: 2, y: 1 };
      
      // Move down to store
      const newPos = movementSystem.move(position, 'down', testMap);
      expect(newPos).toEqual({ x: 2, y: 2 });
    });

    it('should handle all four directions correctly', () => {
      const center: Position = { x: 2, y: 2 };
      
      // Test each direction moves exactly one tile
      expect(movementSystem.move(center, 'up', testMap)).toEqual({ x: 2, y: 1 });
      expect(movementSystem.move(center, 'down', testMap)).toEqual({ x: 2, y: 3 });
      expect(movementSystem.move(center, 'left', testMap)).toEqual({ x: 1, y: 2 });
      expect(movementSystem.move(center, 'right', testMap)).toEqual({ x: 3, y: 2 });
    });

    it('should not mutate the original position object', () => {
      const position: Position = { x: 2, y: 2 };
      const originalX = position.x;
      const originalY = position.y;
      
      movementSystem.move(position, 'up', testMap);
      
      // Original position should be unchanged
      expect(position.x).toBe(originalX);
      expect(position.y).toBe(originalY);
    });
  });

  describe('edge cases', () => {
    it('should handle movement at map boundaries correctly', () => {
      // Top-left passable tile
      const topLeft: Position = { x: 1, y: 1 };
      expect(movementSystem.move(topLeft, 'up', testMap)).toEqual(topLeft); // Wall
      expect(movementSystem.move(topLeft, 'left', testMap)).toEqual(topLeft); // Wall
      expect(movementSystem.move(topLeft, 'down', testMap)).toEqual({ x: 1, y: 2 }); // Valid
      expect(movementSystem.move(topLeft, 'right', testMap)).toEqual({ x: 2, y: 1 }); // Valid
      
      // Bottom-right passable tile
      const bottomRight: Position = { x: 3, y: 3 };
      expect(movementSystem.move(bottomRight, 'down', testMap)).toEqual(bottomRight); // Wall
      expect(movementSystem.move(bottomRight, 'right', testMap)).toEqual(bottomRight); // Wall
      expect(movementSystem.move(bottomRight, 'up', testMap)).toEqual({ x: 3, y: 2 }); // Valid
      expect(movementSystem.move(bottomRight, 'left', testMap)).toEqual({ x: 2, y: 3 }); // Valid
    });

    it('should handle 1x1 map', () => {
      const tinyMap: MapTile[][] = [
        [{ type: TileType.Ground, passable: true }]
      ];
      
      const position: Position = { x: 0, y: 0 };
      
      // All movements should be blocked (out of bounds)
      expect(movementSystem.move(position, 'up', tinyMap)).toEqual(position);
      expect(movementSystem.move(position, 'down', tinyMap)).toEqual(position);
      expect(movementSystem.move(position, 'left', tinyMap)).toEqual(position);
      expect(movementSystem.move(position, 'right', tinyMap)).toEqual(position);
    });
  });
});
