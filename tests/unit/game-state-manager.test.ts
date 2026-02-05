import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { GameStateManager } from '../../src/systems/GameStateManager';
import { GameState } from '../../src/types';
import { SURVIVAL_CONFIG } from '../../src/config/survival';
import { RECIPES } from '../../src/config/recipes';

describe('GameStateManager', () => {
  // Clear localStorage before and after each test
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  describe('initializeNewGame', () => {
    it('should create a new game state with default values', () => {
      const state = GameStateManager.initializeNewGame();

      // Check character initialization
      expect(state.character.position).toEqual({ x: 1, y: 1 });
      expect(state.character.inventory.items).toEqual([]);
      expect(state.character.inventory.maxCapacity).toBe(10);
      expect(state.character.money).toBe(0);

      // Check survival stats initialization
      expect(state.character.stats.hunger).toBe(SURVIVAL_CONFIG.initialHunger);
      expect(state.character.stats.sleep).toBe(SURVIVAL_CONFIG.initialSleep);
      expect(state.character.stats.happiness).toBe(SURVIVAL_CONFIG.initialHappiness);

      // Check game state initialization
      expect(state.gameOver).toBe(false);
      expect(state.craftingRecipes).toEqual(RECIPES);
      expect(state.lastUpdateTime).toBeGreaterThan(0);

      // Check map initialization
      expect(state.map).toBeDefined();
      expect(state.map.length).toBe(30);
      expect(state.map[0].length).toBe(30);
    });

    it('should create a map with boundary walls', () => {
      const state = GameStateManager.initializeNewGame();
      const map = state.map;

      // Check top and bottom walls
      for (let x = 0; x < 30; x++) {
        expect(map[0][x].passable).toBe(false);
        expect(map[29][x].passable).toBe(false);
      }

      // Check left and right walls
      for (let y = 0; y < 30; y++) {
        expect(map[y][0].passable).toBe(false);
        expect(map[y][29].passable).toBe(false);
      }
    });

    it('should place store at center position', () => {
      const state = GameStateManager.initializeNewGame();
      const storeTile = state.map[15][15];

      expect(storeTile.type).toBe('store');
      expect(storeTile.passable).toBe(true);
    });

    it('should spawn items on the map', () => {
      const state = GameStateManager.initializeNewGame();
      let itemCount = 0;

      for (let y = 0; y < 30; y++) {
        for (let x = 0; x < 30; x++) {
          if (state.map[y][x].item) {
            itemCount++;
          }
        }
      }

      // Should have spawned some items (exact count may vary due to randomness)
      expect(itemCount).toBeGreaterThan(0);
    });
  });

  describe('saveState', () => {
    it('should save game state to localStorage', () => {
      const state = GameStateManager.initializeNewGame();
      GameStateManager.saveState(state);

      const saved = localStorage.getItem('survival-crafting-game-state');
      expect(saved).toBeDefined();
      expect(saved).not.toBeNull();
    });

    it('should serialize state to valid JSON', () => {
      const state = GameStateManager.initializeNewGame();
      GameStateManager.saveState(state);

      const saved = localStorage.getItem('survival-crafting-game-state');
      expect(() => JSON.parse(saved!)).not.toThrow();
    });
  });

  describe('loadState', () => {
    it('should return null when no save exists', () => {
      const loaded = GameStateManager.loadState();
      expect(loaded).toBeNull();
    });

    it('should load previously saved state', () => {
      const originalState = GameStateManager.initializeNewGame();
      
      // Modify state to make it unique
      originalState.character.position = { x: 5, y: 10 };
      originalState.character.money = 100;
      originalState.character.stats.hunger = 75;
      
      GameStateManager.saveState(originalState);
      const loadedState = GameStateManager.loadState();

      expect(loadedState).not.toBeNull();
      expect(loadedState!.character.position).toEqual({ x: 5, y: 10 });
      expect(loadedState!.character.money).toBe(100);
      expect(loadedState!.character.stats.hunger).toBe(75);
    });

    it('should return null for corrupted save data', () => {
      localStorage.setItem('survival-crafting-game-state', 'invalid json {{{');
      const loaded = GameStateManager.loadState();
      expect(loaded).toBeNull();
    });

    it('should return null for invalid game state structure', () => {
      const invalidState = { foo: 'bar' };
      localStorage.setItem('survival-crafting-game-state', JSON.stringify(invalidState));
      
      const loaded = GameStateManager.loadState();
      expect(loaded).toBeNull();
    });
  });

  describe('resetGame', () => {
    it('should create a new game and save it', () => {
      // Create and save an existing game
      const oldState = GameStateManager.initializeNewGame();
      oldState.character.money = 500;
      oldState.gameOver = true;
      GameStateManager.saveState(oldState);

      // Reset the game
      const newState = GameStateManager.resetGame();

      // Should have default values
      expect(newState.character.money).toBe(0);
      expect(newState.gameOver).toBe(false);
      expect(newState.character.stats.hunger).toBe(SURVIVAL_CONFIG.initialHunger);

      // Should be saved to localStorage
      const loaded = GameStateManager.loadState();
      expect(loaded).not.toBeNull();
      expect(loaded!.character.money).toBe(0);
      expect(loaded!.gameOver).toBe(false);
    });
  });

  describe('save-load round trip', () => {
    it('should preserve all game state through save and load', () => {
      const originalState = GameStateManager.initializeNewGame();
      
      // Modify various aspects of the state
      originalState.character.position = { x: 12, y: 18 };
      originalState.character.money = 250;
      originalState.character.stats.hunger = 60;
      originalState.character.stats.sleep = 45;
      originalState.character.stats.happiness = 80;
      originalState.gameOver = false;
      originalState.lastUpdateTime = 1234567890;

      // Save and load
      GameStateManager.saveState(originalState);
      const loadedState = GameStateManager.loadState();

      // Verify all properties are preserved
      expect(loadedState).not.toBeNull();
      expect(loadedState!.character.position).toEqual(originalState.character.position);
      expect(loadedState!.character.money).toBe(originalState.character.money);
      expect(loadedState!.character.stats.hunger).toBe(originalState.character.stats.hunger);
      expect(loadedState!.character.stats.sleep).toBe(originalState.character.stats.sleep);
      expect(loadedState!.character.stats.happiness).toBe(originalState.character.stats.happiness);
      expect(loadedState!.gameOver).toBe(originalState.gameOver);
      expect(loadedState!.lastUpdateTime).toBe(originalState.lastUpdateTime);
      expect(loadedState!.craftingRecipes).toEqual(originalState.craftingRecipes);
    });

    it('should preserve inventory items through save and load', () => {
      const originalState = GameStateManager.initializeNewGame();
      
      // Add items to inventory
      originalState.character.inventory.items = [
        { id: 'stick', name: 'Stick', type: 'collectible' as any, sellValue: 5, buyValue: 0 },
        { id: 'stone', name: 'Stone', type: 'collectible' as any, sellValue: 5, buyValue: 0 },
      ];

      // Save and load
      GameStateManager.saveState(originalState);
      const loadedState = GameStateManager.loadState();

      // Verify inventory is preserved
      expect(loadedState).not.toBeNull();
      expect(loadedState!.character.inventory.items.length).toBe(2);
      expect(loadedState!.character.inventory.items[0].id).toBe('stick');
      expect(loadedState!.character.inventory.items[1].id).toBe('stone');
    });
  });
});
