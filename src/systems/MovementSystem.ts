import { Position, Direction, MapTile } from '../types';

/**
 * MovementSystem handles character movement logic
 * 
 * Responsibilities:
 * - Validate movement requests against map boundaries (Requirement 1.4)
 * - Check tile passability (Requirement 1.2)
 * - Calculate new positions based on direction input (Requirement 1.1)
 * - Prevent movement through walls or out of bounds (Requirement 1.2, 1.4)
 */
export class MovementSystem {
  /**
   * Check if a position is within the map boundaries
   * @param position - The position to check
   * @param map - The game map
   * @returns true if position is within bounds, false otherwise
   */
  isWithinBounds(position: Position, map: MapTile[][]): boolean {
    if (map.length === 0) {
      return false;
    }
    
    const height = map.length;
    const width = map[0].length;
    
    return position.x >= 0 && 
           position.x < width && 
           position.y >= 0 && 
           position.y < height;
  }

  /**
   * Calculate the target position based on current position and direction
   * @param position - Current position
   * @param direction - Direction to move
   * @returns The target position
   */
  private getTargetPosition(position: Position, direction: Direction): Position {
    const target = { ...position };
    
    switch (direction) {
      case 'up':
        target.y -= 1;
        break;
      case 'down':
        target.y += 1;
        break;
      case 'left':
        target.x -= 1;
        break;
      case 'right':
        target.x += 1;
        break;
    }
    
    return target;
  }

  /**
   * Check if movement in a given direction is valid
   * Validates against map boundaries and tile passability
   * 
   * @param position - Current position
   * @param direction - Direction to move
   * @param map - The game map
   * @returns true if movement is valid, false otherwise
   */
  canMove(position: Position, direction: Direction, map: MapTile[][]): boolean {
    const target = this.getTargetPosition(position, direction);
    
    // Check if target is within bounds
    if (!this.isWithinBounds(target, map)) {
      return false;
    }
    
    // Check if target tile is passable
    const targetTile = map[target.y][target.x];
    return targetTile.passable;
  }

  /**
   * Move the character in the specified direction
   * Returns the new position if movement is valid, or the current position if invalid
   * 
   * @param position - Current position
   * @param direction - Direction to move
   * @param map - The game map
   * @returns The new position (same as current if movement is invalid)
   */
  move(position: Position, direction: Direction, map: MapTile[][]): Position {
    if (!this.canMove(position, direction, map)) {
      // Movement is invalid, return current position unchanged
      return { ...position };
    }
    
    // Movement is valid, return new position
    return this.getTargetPosition(position, direction);
  }
}
