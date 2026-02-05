import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { GameManager } from '../../src/systems/GameManager';
import { GameState, Character, SurvivalStats, Inventory, MapTile, TileType, Position } from '../../src/types';

describe('Game Manager Properties', () => {
  let gameManager: GameManager;

  beforeEach(() => {
    gameManager = new GameManager();
  });

  /**
   * Helper function to create arbitrary survival stats
   */
  function survivalStatsArbitrary(): fc.Arbitrary<SurvivalStats> {
    return fc.record({
      hunger: fc.float({ min: -50, max: 150, noNaN: true }),
      sleep: fc.float({ min: 0, max: 100, noNaN: true }),
      happiness: fc.float({ min: 0, max: 100, noNaN: true })
    });
  }

  /**
   * Helper function to create arbitrary character
   */
  function characterArbitrary(): fc.Arbitrary<Character> {
    return fc.record({
      position: fc.record({
        x: fc.integer({ min: 0, max: 29 }),
        y: fc.integer({ min: 0, max: 29 })
      }),
      inventory: fc.record({
        items: fc.array(fc.constant({ id: 'stick', name: 'Stick', type: 'collectible' as const, sellValue: 5, buyValue: 0 }), { maxLength: 10 }),
        maxCapacity: fc.constant(10)
      }),
      stats: survivalStatsArbitrary(),
      money: fc.integer({ min: 0, max: 1000 })
    });
  }

  /**
   * Helper function to create a simple test map
   */
  function createTestMap(): MapTile[][] {
    const map: MapTile[][] = [];
    for (let y = 0; y < 30; y++) {
      map[y] = [];
      for (let x = 0; x < 30; x++) {
        map[y][x] = {
          type: TileType.Ground,
          passable: true
        };
      }
    }
    return map;
  }

  /**
   * Helper function to create arbitrary game state
   */
  function gameStateArbitrary(): fc.Arbitrary<GameState> {
    return fc.record({
      character: characterArbitrary(),
      map: fc.constant(createTestMap()),
      craftingRecipes: fc.constant([]),
      gameOver: fc.boolean(),
      lastUpdateTime: fc.integer({ min: 0, max: Date.now() }),
      itemRegenTimers: fc.constant([])
    });
  }

  describe('Property 19: Zero hunger triggers game over', () => {
    /**
     * **Validates: Requirements 8.1**
     * 
     * For any game state, when hunger reaches 0, the gameOver flag should be set to true.
     */
    it('should set gameOver to true when hunger reaches 0 or below', () => {
      // Feature: survival-crafting-game, Property 19: Zero hunger triggers game over
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          (state) => {
            // Set hunger to 0 or below
            state.character.stats.hunger = fc.sample(fc.float({ min: -50, max: 0, noNaN: true }), 1)[0];
            state.gameOver = false; // Start with game not over
            
            const updated = gameManager.updateGameOverState(state);
            
            // Game over should be triggered
            expect(updated.gameOver).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should detect game over immediately when hunger is 0', () => {
      // Feature: survival-crafting-game, Property 19: Zero hunger triggers game over
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          (state) => {
            // Set hunger to exactly 0
            state.character.stats.hunger = 0;
            
            // isGameOver should detect it
            expect(gameManager.isGameOver(state)).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not trigger game over when hunger is above 0', () => {
      // Feature: survival-crafting-game, Property 19: Zero hunger triggers game over
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          fc.float({ min: Math.fround(0.01), max: 100, noNaN: true }),
          (state, hunger) => {
            state.character.stats.hunger = hunger;
            state.gameOver = false;
            
            const updated = gameManager.updateGameOverState(state);
            
            // Game over should NOT be triggered
            expect(updated.gameOver).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain game over state once triggered', () => {
      // Feature: survival-crafting-game, Property 19: Zero hunger triggers game over
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          (state) => {
            // Set hunger to 0 and game over to true
            state.character.stats.hunger = 0;
            state.gameOver = true;
            
            const updated = gameManager.updateGameOverState(state);
            
            // Game over should remain true
            expect(updated.gameOver).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should trigger game over regardless of other stats', () => {
      // Feature: survival-crafting-game, Property 19: Zero hunger triggers game over
      
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 100, noNaN: true }),
          fc.float({ min: 0, max: 100, noNaN: true }),
          (sleep, happiness) => {
            const state: GameState = {
              character: {
                position: { x: 0, y: 0 },
                inventory: { items: [], maxCapacity: 10 },
                stats: {
                  hunger: 0,
                  sleep,
                  happiness
                },
                money: 0
              },
              map: createTestMap(),
              craftingRecipes: [],
              gameOver: false,
              lastUpdateTime: Date.now(),
              itemRegenTimers: []
            };
            
            const updated = gameManager.updateGameOverState(state);
            
            // Game over should be triggered regardless of sleep/happiness
            expect(updated.gameOver).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 20: Game over halts gameplay', () => {
    /**
     * **Validates: Requirements 8.2**
     * 
     * For any game state where gameOver is true, no game state mutations should be allowed
     * (movement, crafting, buying, selling should all be rejected).
     */
    it('should block actions when game is over', () => {
      // Feature: survival-crafting-game, Property 20: Game over halts gameplay
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          (state) => {
            // Set game over to true
            state.gameOver = true;
            
            // canPerformActions should return false
            expect(gameManager.canPerformActions(state)).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should allow actions when game is not over', () => {
      // Feature: survival-crafting-game, Property 20: Game over halts gameplay
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          (state) => {
            // Set game over to false
            state.gameOver = false;
            
            // canPerformActions should return true
            expect(gameManager.canPerformActions(state)).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should block actions regardless of hunger level when gameOver is true', () => {
      // Feature: survival-crafting-game, Property 20: Game over halts gameplay
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          fc.float({ min: 0, max: 100, noNaN: true }),
          (state, hunger) => {
            // Set game over to true but hunger to any value
            state.gameOver = true;
            state.character.stats.hunger = hunger;
            
            // Actions should still be blocked
            expect(gameManager.canPerformActions(state)).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should allow actions when hunger is low but game is not over', () => {
      // Feature: survival-crafting-game, Property 20: Game over halts gameplay
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          fc.float({ min: Math.fround(0.01), max: 10, noNaN: true }),
          (state, hunger) => {
            // Set low hunger but game not over
            state.character.stats.hunger = hunger;
            state.gameOver = false;
            
            // Actions should be allowed
            expect(gameManager.canPerformActions(state)).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should consistently report game over status', () => {
      // Feature: survival-crafting-game, Property 20: Game over halts gameplay
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          (state) => {
            // isGameOver and canPerformActions should be consistent
            const isOver = gameManager.isGameOver(state);
            const canAct = gameManager.canPerformActions(state);
            
            // If game is over, actions should be blocked
            if (isOver) {
              // Update state to reflect game over
              const updated = gameManager.updateGameOverState(state);
              expect(gameManager.canPerformActions(updated)).toBe(false);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Additional Game Manager Properties', () => {
    it('should not mutate original state when updating game over flag', () => {
      // State objects should be immutable
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          (state) => {
            const originalGameOver = state.gameOver;
            const originalCharacter = state.character;
            const originalMap = state.map;
            
            gameManager.updateGameOverState(state);
            
            // Original state should be unchanged
            expect(state.gameOver).toBe(originalGameOver);
            expect(state.character).toBe(originalCharacter);
            expect(state.map).toBe(originalMap);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve all state properties except gameOver flag', () => {
      // Only gameOver flag should change
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          (state) => {
            const originalCharacter = state.character;
            const originalMap = state.map;
            const originalRecipes = state.craftingRecipes;
            const originalTime = state.lastUpdateTime;
            
            const updated = gameManager.updateGameOverState(state);
            
            // All other properties should be preserved
            expect(updated.character).toBe(originalCharacter);
            expect(updated.map).toBe(originalMap);
            expect(updated.craftingRecipes).toBe(originalRecipes);
            expect(updated.lastUpdateTime).toBe(originalTime);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return same object when gameOver flag does not need to change', () => {
      // Optimization: avoid creating new objects when not needed
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          (state) => {
            // Set state to match what it should be
            const shouldBeOver = gameManager.isGameOver(state);
            state.gameOver = shouldBeOver;
            
            const updated = gameManager.updateGameOverState(state);
            
            // Should return same object when no change needed
            expect(updated).toBe(state);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle edge case of hunger exactly at 0', () => {
      // Boundary condition testing
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          (state) => {
            state.character.stats.hunger = 0;
            
            // Should be detected as game over
            expect(gameManager.isGameOver(state)).toBe(true);
            
            // Should update flag correctly
            const updated = gameManager.updateGameOverState(state);
            expect(updated.gameOver).toBe(true);
            
            // Should block actions
            expect(gameManager.canPerformActions(updated)).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle complete game over workflow', () => {
      // Integration of all game over methods
      
      fc.assert(
        fc.property(
          gameStateArbitrary(),
          fc.float({ min: Math.fround(0.01), max: 100, noNaN: true }),
          (state, initialHunger) => {
            // Start with healthy character
            state.character.stats.hunger = initialHunger;
            state.gameOver = false;
            
            // Actions should be allowed
            expect(gameManager.canPerformActions(state)).toBe(true);
            
            // Simulate hunger reaching 0
            state.character.stats.hunger = 0;
            
            // Update game over state
            const updated = gameManager.updateGameOverState(state);
            
            // Game should be over
            expect(updated.gameOver).toBe(true);
            expect(gameManager.isGameOver(updated)).toBe(true);
            expect(gameManager.canPerformActions(updated)).toBe(false);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
