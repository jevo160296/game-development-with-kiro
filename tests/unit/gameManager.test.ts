import { describe, it, expect, beforeEach } from 'vitest';
import { GameManager } from '../../src/systems/GameManager';
import { GameState, Character, MapTile, TileType } from '../../src/types';

describe('GameManager', () => {
  let gameManager: GameManager;
  let gameState: GameState;

  beforeEach(() => {
    gameManager = new GameManager();
    
    // Create a basic game state for testing
    const character: Character = {
      position: { x: 5, y: 5 },
      inventory: {
        items: [],
        maxCapacity: 10,
      },
      stats: {
        hunger: 100,
        sleep: 100,
        happiness: 100,
      },
      money: 0,
    };

    const testMap: MapTile[][] = Array(10).fill(null).map(() =>
      Array(10).fill(null).map(() => ({
        type: TileType.Ground,
        passable: true,
      }))
    );

    gameState = {
      character,
      map: testMap,
      craftingRecipes: [],
      gameOver: false,
      lastUpdateTime: Date.now(),
      itemRegenTimers: [],
    };
  });

  describe('isGameOver', () => {
    it('should return false when hunger is above 0', () => {
      gameState.character.stats.hunger = 50;
      expect(gameManager.isGameOver(gameState)).toBe(false);
    });

    it('should return false when hunger is at maximum', () => {
      gameState.character.stats.hunger = 100;
      expect(gameManager.isGameOver(gameState)).toBe(false);
    });

    it('should return true when hunger reaches 0', () => {
      gameState.character.stats.hunger = 0;
      expect(gameManager.isGameOver(gameState)).toBe(true);
    });

    it('should return true when hunger is negative', () => {
      gameState.character.stats.hunger = -5;
      expect(gameManager.isGameOver(gameState)).toBe(true);
    });

    it('should only check hunger, not other stats', () => {
      gameState.character.stats.hunger = 50;
      gameState.character.stats.sleep = 0;
      gameState.character.stats.happiness = 0;
      expect(gameManager.isGameOver(gameState)).toBe(false);
    });

    it('should return true even when other stats are at maximum', () => {
      gameState.character.stats.hunger = 0;
      gameState.character.stats.sleep = 100;
      gameState.character.stats.happiness = 100;
      expect(gameManager.isGameOver(gameState)).toBe(true);
    });
  });

  describe('updateGameOverState', () => {
    it('should set gameOver to true when hunger reaches 0', () => {
      gameState.character.stats.hunger = 0;
      gameState.gameOver = false;

      const updated = gameManager.updateGameOverState(gameState);

      expect(updated.gameOver).toBe(true);
    });

    it('should keep gameOver false when hunger is above 0', () => {
      gameState.character.stats.hunger = 50;
      gameState.gameOver = false;

      const updated = gameManager.updateGameOverState(gameState);

      expect(updated.gameOver).toBe(false);
    });

    it('should not modify state when gameOver flag is already correct', () => {
      gameState.character.stats.hunger = 50;
      gameState.gameOver = false;

      const updated = gameManager.updateGameOverState(gameState);

      // Should return the same object when no change needed
      expect(updated).toBe(gameState);
    });

    it('should return new state object when gameOver flag changes', () => {
      gameState.character.stats.hunger = 0;
      gameState.gameOver = false;

      const updated = gameManager.updateGameOverState(gameState);

      // Should return a new object when state changes
      expect(updated).not.toBe(gameState);
      expect(updated.gameOver).toBe(true);
    });

    it('should preserve all other state properties', () => {
      gameState.character.stats.hunger = 0;
      gameState.gameOver = false;
      const originalCharacter = gameState.character;
      const originalMap = gameState.map;
      const originalRecipes = gameState.craftingRecipes;
      const originalTime = gameState.lastUpdateTime;

      const updated = gameManager.updateGameOverState(gameState);

      expect(updated.character).toBe(originalCharacter);
      expect(updated.map).toBe(originalMap);
      expect(updated.craftingRecipes).toBe(originalRecipes);
      expect(updated.lastUpdateTime).toBe(originalTime);
    });

    it('should handle transition from alive to dead', () => {
      // Start alive
      gameState.character.stats.hunger = 1;
      gameState.gameOver = false;

      let updated = gameManager.updateGameOverState(gameState);
      expect(updated.gameOver).toBe(false);

      // Hunger drops to 0
      updated.character.stats.hunger = 0;
      updated = gameManager.updateGameOverState(updated);
      expect(updated.gameOver).toBe(true);
    });
  });

  describe('canPerformActions', () => {
    it('should return true when game is not over', () => {
      gameState.gameOver = false;
      expect(gameManager.canPerformActions(gameState)).toBe(true);
    });

    it('should return false when game is over', () => {
      gameState.gameOver = true;
      expect(gameManager.canPerformActions(gameState)).toBe(false);
    });

    it('should return true even when hunger is low but not 0', () => {
      gameState.character.stats.hunger = 1;
      gameState.gameOver = false;
      expect(gameManager.canPerformActions(gameState)).toBe(true);
    });

    it('should return false when gameOver flag is set regardless of stats', () => {
      gameState.character.stats.hunger = 100;
      gameState.gameOver = true;
      expect(gameManager.canPerformActions(gameState)).toBe(false);
    });
  });

  describe('integration scenarios', () => {
    it('should handle complete game over workflow', () => {
      // Start with healthy character
      gameState.character.stats.hunger = 10;
      gameState.gameOver = false;

      // Check that actions are allowed
      expect(gameManager.canPerformActions(gameState)).toBe(true);

      // Hunger drops to 0
      gameState.character.stats.hunger = 0;

      // Update game over state
      const updated = gameManager.updateGameOverState(gameState);

      // Game should be over
      expect(updated.gameOver).toBe(true);
      expect(gameManager.isGameOver(updated)).toBe(true);
      expect(gameManager.canPerformActions(updated)).toBe(false);
    });

    it('should detect game over immediately when hunger is 0', () => {
      gameState.character.stats.hunger = 0;
      gameState.gameOver = false;

      // isGameOver should detect it
      expect(gameManager.isGameOver(gameState)).toBe(true);

      // updateGameOverState should set the flag
      const updated = gameManager.updateGameOverState(gameState);
      expect(updated.gameOver).toBe(true);

      // canPerformActions should block actions
      expect(gameManager.canPerformActions(updated)).toBe(false);
    });

    it('should maintain game over state once set', () => {
      gameState.character.stats.hunger = 0;
      gameState.gameOver = false;

      // Trigger game over
      let updated = gameManager.updateGameOverState(gameState);
      expect(updated.gameOver).toBe(true);

      // Even if hunger somehow increases (shouldn't happen in real game)
      // the gameOver flag should remain until explicitly reset
      updated.character.stats.hunger = 50;
      
      // canPerformActions still checks the flag
      expect(gameManager.canPerformActions(updated)).toBe(false);
    });
  });
});
