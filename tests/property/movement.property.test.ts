import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { MovementSystem } from '../../src/systems/MovementSystem';
import { MapTile, TileType, Position, Direction } from '../../src/types';

describe('Movement System Properties', () => {
  let movementSystem: MovementSystem;

  beforeEach(() => {
    movementSystem = new MovementSystem();
  });

  /**
   * Helper function to create a test map with configurable size
   * Creates a map with walls on the border and passable ground inside
   */
  function createTestMap(width: number, height: number): MapTile[][] {
    const map: MapTile[][] = [];
    
    for (let y = 0; y < height; y++) {
      const row: MapTile[] = [];
      for (let x = 0; x < width; x++) {
        // Walls on the border, ground inside
        const isWall = x === 0 || x === width - 1 || y === 0 || y === height - 1;
        row.push({
          type: isWall ? TileType.Wall : TileType.Ground,
          passable: !isWall
        });
      }
      map.push(row);
    }
    
    return map;
  }

  /**
   * Helper function to check if a position is passable on the map
   */
  function isPassable(position: Position, map: MapTile[][]): boolean {
    if (position.y < 0 || position.y >= map.length) return false;
    if (position.x < 0 || position.x >= map[0].length) return false;
    return map[position.y][position.x].passable;
  }

  /**
   * Helper function to calculate expected position after movement
   */
  function calculateExpectedPosition(position: Position, direction: Direction): Position {
    const expected = { ...position };
    switch (direction) {
      case 'up':
        expected.y -= 1;
        break;
      case 'down':
        expected.y += 1;
        break;
      case 'left':
        expected.x -= 1;
        break;
      case 'right':
        expected.x += 1;
        break;
    }
    return expected;
  }

  describe('Property 1: Valid movement updates position', () => {
    /**
     * **Validates: Requirements 1.1**
     * 
     * For any valid starting position and direction, when movement is applied,
     * the character position should change by exactly one tile in the specified direction.
     */
    it('should move exactly one tile in the specified direction when movement is valid', () => {
      // Feature: survival-crafting-game, Property 1: Valid movement updates position
      
      // Create a 10x10 map for testing
      const map = createTestMap(10, 10);
      
      // Generate arbitrary positions inside the passable area (not on borders)
      const positionArbitrary = fc.record({
        x: fc.integer({ min: 2, max: 7 }), // Stay away from borders
        y: fc.integer({ min: 2, max: 7 })
      });
      
      const directionArbitrary = fc.constantFrom<Direction>('up', 'down', 'left', 'right');
      
      fc.assert(
        fc.property(positionArbitrary, directionArbitrary, (position, direction) => {
          // Calculate expected new position
          const expected = calculateExpectedPosition(position, direction);
          
          // Only test if the target position is passable (valid movement)
          if (isPassable(expected, map)) {
            const newPos = movementSystem.move(position, direction, map);
            
            // The new position should match the expected position
            expect(newPos).toEqual(expected);
            
            // Verify it moved exactly one tile
            const deltaX = Math.abs(newPos.x - position.x);
            const deltaY = Math.abs(newPos.y - position.y);
            const totalDelta = deltaX + deltaY;
            
            expect(totalDelta).toBe(1); // Moved exactly one tile
          }
        }),
        { numRuns: 100 }
      );
    });

    it('should move in the correct direction for each cardinal direction', () => {
      // Feature: survival-crafting-game, Property 1: Valid movement updates position
      
      const map = createTestMap(10, 10);
      const centerPosition: Position = { x: 5, y: 5 };
      
      fc.assert(
        fc.property(fc.constantFrom<Direction>('up', 'down', 'left', 'right'), (direction) => {
          const newPos = movementSystem.move(centerPosition, direction, map);
          
          switch (direction) {
            case 'up':
              expect(newPos.y).toBe(centerPosition.y - 1);
              expect(newPos.x).toBe(centerPosition.x);
              break;
            case 'down':
              expect(newPos.y).toBe(centerPosition.y + 1);
              expect(newPos.x).toBe(centerPosition.x);
              break;
            case 'left':
              expect(newPos.x).toBe(centerPosition.x - 1);
              expect(newPos.y).toBe(centerPosition.y);
              break;
            case 'right':
              expect(newPos.x).toBe(centerPosition.x + 1);
              expect(newPos.y).toBe(centerPosition.y);
              break;
          }
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 2: Movement validation prevents invalid positions', () => {
    /**
     * **Validates: Requirements 1.2, 1.4**
     * 
     * For any position and direction, if the target position is impassable
     * (wall, boundary, or out of bounds), movement should be rejected and
     * the character position should remain unchanged.
     */
    it('should return unchanged position when target is impassable or out of bounds', () => {
      // Feature: survival-crafting-game, Property 2: Movement validation prevents invalid positions
      
      const map = createTestMap(10, 10);
      
      // Generate arbitrary positions across the entire map
      const positionArbitrary = fc.record({
        x: fc.integer({ min: 0, max: 9 }),
        y: fc.integer({ min: 0, max: 9 })
      });
      
      const directionArbitrary = fc.constantFrom<Direction>('up', 'down', 'left', 'right');
      
      fc.assert(
        fc.property(positionArbitrary, directionArbitrary, (position, direction) => {
          const expected = calculateExpectedPosition(position, direction);
          const targetPassable = isPassable(expected, map);
          
          const newPos = movementSystem.move(position, direction, map);
          
          if (!targetPassable) {
            // If target is not passable, position should remain unchanged
            expect(newPos).toEqual(position);
          }
        }),
        { numRuns: 100 }
      );
    });

    it('should prevent movement through walls', () => {
      // Feature: survival-crafting-game, Property 2: Movement validation prevents invalid positions
      
      const map = createTestMap(10, 10);
      
      // Generate positions on the inner edge (next to walls)
      const edgePositionArbitrary = fc.oneof(
        // Top edge (y=1, x varies)
        fc.record({ x: fc.integer({ min: 1, max: 8 }), y: fc.constant(1) }),
        // Bottom edge (y=8, x varies)
        fc.record({ x: fc.integer({ min: 1, max: 8 }), y: fc.constant(8) }),
        // Left edge (x=1, y varies)
        fc.record({ x: fc.constant(1), y: fc.integer({ min: 1, max: 8 }) }),
        // Right edge (x=8, y varies)
        fc.record({ x: fc.constant(8), y: fc.integer({ min: 1, max: 8 }) })
      );
      
      fc.assert(
        fc.property(edgePositionArbitrary, (position) => {
          // Try to move towards the wall
          let directionToWall: Direction;
          
          if (position.y === 1) directionToWall = 'up';
          else if (position.y === 8) directionToWall = 'down';
          else if (position.x === 1) directionToWall = 'left';
          else directionToWall = 'right';
          
          const newPos = movementSystem.move(position, directionToWall, map);
          
          // Position should not change when trying to move into a wall
          expect(newPos).toEqual(position);
        }),
        { numRuns: 100 }
      );
    });

    it('should prevent movement out of map boundaries', () => {
      // Feature: survival-crafting-game, Property 2: Movement validation prevents invalid positions
      
      // Test with various map sizes
      const mapSizeArbitrary = fc.integer({ min: 3, max: 20 });
      
      fc.assert(
        fc.property(mapSizeArbitrary, (size) => {
          const map = createTestMap(size, size);
          
          // Test corner positions trying to move out of bounds
          const corners = [
            { pos: { x: 0, y: 0 }, directions: ['up', 'left'] as Direction[] },
            { pos: { x: size - 1, y: 0 }, directions: ['up', 'right'] as Direction[] },
            { pos: { x: 0, y: size - 1 }, directions: ['down', 'left'] as Direction[] },
            { pos: { x: size - 1, y: size - 1 }, directions: ['down', 'right'] as Direction[] }
          ];
          
          for (const corner of corners) {
            for (const direction of corner.directions) {
              const newPos = movementSystem.move(corner.pos, direction, map);
              // Position should not change when trying to move out of bounds
              expect(newPos).toEqual(corner.pos);
            }
          }
        }),
        { numRuns: 50 }
      );
    });

    it('should validate canMove returns false for invalid movements', () => {
      // Feature: survival-crafting-game, Property 2: Movement validation prevents invalid positions
      
      const map = createTestMap(10, 10);
      
      const positionArbitrary = fc.record({
        x: fc.integer({ min: 0, max: 9 }),
        y: fc.integer({ min: 0, max: 9 })
      });
      
      const directionArbitrary = fc.constantFrom<Direction>('up', 'down', 'left', 'right');
      
      fc.assert(
        fc.property(positionArbitrary, directionArbitrary, (position, direction) => {
          const expected = calculateExpectedPosition(position, direction);
          const targetPassable = isPassable(expected, map);
          
          const canMove = movementSystem.canMove(position, direction, map);
          
          if (!targetPassable) {
            // canMove should return false for impassable targets
            expect(canMove).toBe(false);
          } else {
            // canMove should return true for passable targets
            expect(canMove).toBe(true);
          }
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('Additional Movement Properties', () => {
    it('should never mutate the original position object', () => {
      // Immutability property: movement should not modify the input position
      
      const map = createTestMap(10, 10);
      
      const positionArbitrary = fc.record({
        x: fc.integer({ min: 0, max: 9 }),
        y: fc.integer({ min: 0, max: 9 })
      });
      
      const directionArbitrary = fc.constantFrom<Direction>('up', 'down', 'left', 'right');
      
      fc.assert(
        fc.property(positionArbitrary, directionArbitrary, (position, direction) => {
          const originalX = position.x;
          const originalY = position.y;
          
          movementSystem.move(position, direction, map);
          
          // Original position should be unchanged
          expect(position.x).toBe(originalX);
          expect(position.y).toBe(originalY);
        }),
        { numRuns: 100 }
      );
    });

    it('should be consistent: calling move twice with same inputs produces same result', () => {
      // Determinism property: same inputs should always produce same outputs
      
      const map = createTestMap(10, 10);
      
      const positionArbitrary = fc.record({
        x: fc.integer({ min: 0, max: 9 }),
        y: fc.integer({ min: 0, max: 9 })
      });
      
      const directionArbitrary = fc.constantFrom<Direction>('up', 'down', 'left', 'right');
      
      fc.assert(
        fc.property(positionArbitrary, directionArbitrary, (position, direction) => {
          const result1 = movementSystem.move(position, direction, map);
          const result2 = movementSystem.move(position, direction, map);
          
          // Both calls should produce identical results
          expect(result1).toEqual(result2);
        }),
        { numRuns: 100 }
      );
    });
  });
});
