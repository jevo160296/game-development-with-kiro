import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { SurvivalSystem } from '../../src/systems/SurvivalSystem';
import { SurvivalStats, Item, ItemType } from '../../src/types';
import { ITEMS } from '../../src/config/items';
import { SURVIVAL_CONFIG } from '../../src/config/survival';

describe('Survival System Properties', () => {
  let survivalSystem: SurvivalSystem;

  beforeEach(() => {
    survivalSystem = new SurvivalSystem();
  });

  /**
   * Helper function to create arbitrary survival stats
   */
  function survivalStatsArbitrary(): fc.Arbitrary<SurvivalStats> {
    return fc.record({
      hunger: fc.float({ min: -50, max: 150, noNaN: true }), // Allow out of bounds for testing clamping
      sleep: fc.float({ min: -50, max: 150, noNaN: true }),
      happiness: fc.float({ min: -50, max: 150, noNaN: true })
    });
  }

  /**
   * Helper function to create arbitrary valid survival stats (within bounds)
   */
  function validSurvivalStatsArbitrary(): fc.Arbitrary<SurvivalStats> {
    return fc.record({
      hunger: fc.float({ min: 0, max: 100, noNaN: true }),
      sleep: fc.float({ min: 0, max: 100, noNaN: true }),
      happiness: fc.float({ min: 0, max: 100, noNaN: true })
    });
  }

  /**
   * Helper function to create arbitrary items with stat effects
   */
  function itemWithStatEffectArbitrary(): fc.Arbitrary<Item> {
    return fc.record({
      id: fc.stringOf(fc.char(), { minLength: 1, maxLength: 20 }),
      name: fc.string({ minLength: 1, maxLength: 30 }),
      type: fc.constantFrom(ItemType.Food, ItemType.Housing, ItemType.Clothes),
      sellValue: fc.integer({ min: 0, max: 100 }),
      buyValue: fc.integer({ min: 0, max: 100 }),
      statEffect: fc.record({
        hunger: fc.option(fc.integer({ min: 0, max: 100 })),
        sleep: fc.option(fc.integer({ min: 0, max: 100 })),
        happiness: fc.option(fc.integer({ min: 0, max: 100 }))
      })
    });
  }

  describe('Property 12: Stats are always bounded', () => {
    /**
     * **Validates: Requirements 6.1, 7.4**
     * 
     * For any game state and any operation (time update, item consumption, initialization),
     * all survival stats (hunger, sleep, happiness) should remain within the range [0, 100].
     */
    it('should clamp stats to [0, 100] range for any input', () => {
      // Feature: survival-crafting-game, Property 12: Stats are always bounded
      
      fc.assert(
        fc.property(
          survivalStatsArbitrary(),
          (stats) => {
            const clamped = survivalSystem.clampStats(stats);
            
            // All stats should be within [0, 100]
            expect(clamped.hunger).toBeGreaterThanOrEqual(0);
            expect(clamped.hunger).toBeLessThanOrEqual(100);
            expect(clamped.sleep).toBeGreaterThanOrEqual(0);
            expect(clamped.sleep).toBeLessThanOrEqual(100);
            expect(clamped.happiness).toBeGreaterThanOrEqual(0);
            expect(clamped.happiness).toBeLessThanOrEqual(100);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain bounds after time updates', () => {
      // Feature: survival-crafting-game, Property 12: Stats are always bounded
      
      fc.assert(
        fc.property(
          validSurvivalStatsArbitrary(),
          fc.float({ min: 0, max: 100, noNaN: true }), // delta time
          (stats, deltaTime) => {
            const updated = survivalSystem.updateStats(stats, deltaTime);
            
            // All stats should remain within [0, 100]
            expect(updated.hunger).toBeGreaterThanOrEqual(0);
            expect(updated.hunger).toBeLessThanOrEqual(100);
            expect(updated.sleep).toBeGreaterThanOrEqual(0);
            expect(updated.sleep).toBeLessThanOrEqual(100);
            expect(updated.happiness).toBeGreaterThanOrEqual(0);
            expect(updated.happiness).toBeLessThanOrEqual(100);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain bounds after consuming items', () => {
      // Feature: survival-crafting-game, Property 12: Stats are always bounded
      
      fc.assert(
        fc.property(
          validSurvivalStatsArbitrary(),
          itemWithStatEffectArbitrary(),
          (stats, item) => {
            const updated = survivalSystem.consumeItem(stats, item);
            
            // All stats should remain within [0, 100]
            expect(updated.hunger).toBeGreaterThanOrEqual(0);
            expect(updated.hunger).toBeLessThanOrEqual(100);
            expect(updated.sleep).toBeGreaterThanOrEqual(0);
            expect(updated.sleep).toBeLessThanOrEqual(100);
            expect(updated.happiness).toBeGreaterThanOrEqual(0);
            expect(updated.happiness).toBeLessThanOrEqual(100);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 13: Time decay reduces stats', () => {
    /**
     * **Validates: Requirements 6.2**
     * 
     * For any positive time delta, updating stats should decrease sleep and happiness
     * by the expected amount based on decay rates.
     */
    it('should decay sleep and happiness for any positive time delta', () => {
      // Feature: survival-crafting-game, Property 13: Time decay reduces stats
      
      fc.assert(
        fc.property(
          validSurvivalStatsArbitrary(),
          fc.float({ min: Math.fround(0.1), max: Math.fround(50), noNaN: true }), // positive delta time
          (stats, deltaTime) => {
            const updated = survivalSystem.updateStats(stats, deltaTime);
            
            // Sleep should decrease (or stay at 0 if already 0)
            expect(updated.sleep).toBeLessThanOrEqual(stats.sleep);
            
            // Happiness should decrease (or stay at 0 if already 0)
            expect(updated.happiness).toBeLessThanOrEqual(stats.happiness);
            
            // If stats were above 0, they should have decreased
            if (stats.sleep > 0) {
              const expectedSleepDecay = SURVIVAL_CONFIG.sleepDecayRate * deltaTime;
              const expectedSleep = Math.max(0, stats.sleep - expectedSleepDecay);
              expect(updated.sleep).toBeCloseTo(expectedSleep, 5);
            }
            
            if (stats.happiness > 0) {
              const expectedHappinessDecay = SURVIVAL_CONFIG.happinessDecayRate * deltaTime;
              const expectedHappiness = Math.max(0, stats.happiness - expectedHappinessDecay);
              expect(updated.happiness).toBeCloseTo(expectedHappiness, 5);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not decay stats for zero time delta', () => {
      // Feature: survival-crafting-game, Property 13: Time decay reduces stats
      
      fc.assert(
        fc.property(
          validSurvivalStatsArbitrary(),
          (stats) => {
            const updated = survivalSystem.updateStats(stats, 0);
            
            // Stats should remain unchanged (except hunger might not decay if sleep/happiness > 0)
            expect(updated.sleep).toBe(stats.sleep);
            expect(updated.happiness).toBe(stats.happiness);
            expect(updated.hunger).toBe(stats.hunger);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should treat negative time delta as zero', () => {
      // Feature: survival-crafting-game, Property 13: Time decay reduces stats
      
      fc.assert(
        fc.property(
          validSurvivalStatsArbitrary(),
          fc.float({ min: Math.fround(-100), max: Math.fround(-0.1), noNaN: true }), // negative delta time
          (stats, deltaTime) => {
            const updated = survivalSystem.updateStats(stats, deltaTime);
            
            // Stats should remain unchanged
            expect(updated.sleep).toBe(stats.sleep);
            expect(updated.happiness).toBe(stats.happiness);
            expect(updated.hunger).toBe(stats.hunger);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 14: Zero sleep triggers hunger decay', () => {
    /**
     * **Validates: Requirements 6.3**
     * 
     * For any game state where sleep = 0 and time passes, hunger should decrease over time.
     */
    it('should decay hunger when sleep is 0 and time passes', () => {
      // Feature: survival-crafting-game, Property 14: Zero sleep triggers hunger decay
      
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(0.1), max: Math.fround(100), noNaN: true }), // hunger > 0
          fc.float({ min: Math.fround(0.1), max: Math.fround(100), noNaN: true }), // happiness > 0
          fc.float({ min: Math.fround(0.1), max: Math.fround(10), noNaN: true }),  // positive delta time
          (hunger, happiness, deltaTime) => {
            const stats: SurvivalStats = {
              hunger,
              sleep: 0, // sleep is 0
              happiness
            };
            
            const updated = survivalSystem.updateStats(stats, deltaTime);
            
            // Hunger should have decreased
            expect(updated.hunger).toBeLessThan(stats.hunger);
            
            // Expected hunger decay
            const expectedDecay = SURVIVAL_CONFIG.hungerDecayRate * deltaTime;
            const expectedHunger = Math.max(0, stats.hunger - expectedDecay);
            expect(updated.hunger).toBeCloseTo(expectedHunger, 5);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not decay hunger when sleep is above 0 and happiness is above 0', () => {
      // Feature: survival-crafting-game, Property 14: Zero sleep triggers hunger decay
      
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(0.1), max: Math.fround(100), noNaN: true }), // hunger
          fc.float({ min: Math.fround(0.1), max: Math.fround(100), noNaN: true }), // sleep > 0
          fc.float({ min: Math.fround(0.1), max: Math.fround(100), noNaN: true }), // happiness > 0
          fc.float({ min: Math.fround(0.1), max: Math.fround(10), noNaN: true }),  // positive delta time
          (hunger, sleep, happiness, deltaTime) => {
            const stats: SurvivalStats = {
              hunger,
              sleep,
              happiness
            };
            
            const updated = survivalSystem.updateStats(stats, deltaTime);
            
            // Hunger should not have decreased (both sleep and happiness > 0)
            expect(updated.hunger).toBe(stats.hunger);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 15: Zero happiness triggers hunger decay', () => {
    /**
     * **Validates: Requirements 6.4**
     * 
     * For any game state where happiness = 0 and time passes, hunger should decrease over time.
     */
    it('should decay hunger when happiness is 0 and time passes', () => {
      // Feature: survival-crafting-game, Property 15: Zero happiness triggers hunger decay
      
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(0.1), max: Math.fround(100), noNaN: true }), // hunger > 0
          fc.float({ min: Math.fround(0.1), max: Math.fround(100), noNaN: true }), // sleep > 0
          fc.float({ min: Math.fround(0.1), max: Math.fround(10), noNaN: true }),  // positive delta time
          (hunger, sleep, deltaTime) => {
            const stats: SurvivalStats = {
              hunger,
              sleep,
              happiness: 0 // happiness is 0
            };
            
            const updated = survivalSystem.updateStats(stats, deltaTime);
            
            // Hunger should have decreased
            expect(updated.hunger).toBeLessThan(stats.hunger);
            
            // Expected hunger decay
            const expectedDecay = SURVIVAL_CONFIG.hungerDecayRate * deltaTime;
            const expectedHunger = Math.max(0, stats.hunger - expectedDecay);
            expect(updated.hunger).toBeCloseTo(expectedHunger, 5);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should use accelerated decay when both sleep and happiness are 0', () => {
      // Feature: survival-crafting-game, Property 15: Zero happiness triggers hunger decay
      
      fc.assert(
        fc.property(
          fc.float({ min: Math.fround(10), max: Math.fround(100), noNaN: true }), // hunger high enough to see difference
          fc.float({ min: Math.fround(0.1), max: Math.fround(5), noNaN: true }),  // small delta time
          (hunger, deltaTime) => {
            const stats: SurvivalStats = {
              hunger,
              sleep: 0,
              happiness: 0
            };
            
            const updated = survivalSystem.updateStats(stats, deltaTime);
            
            // Hunger should have decreased at accelerated rate
            const expectedDecay = SURVIVAL_CONFIG.hungerDecayRateBoth * deltaTime;
            const expectedHunger = Math.max(0, stats.hunger - expectedDecay);
            expect(updated.hunger).toBeCloseTo(expectedHunger, 5);
            
            // Verify it's using the accelerated rate, not normal rate
            const normalDecay = SURVIVAL_CONFIG.hungerDecayRate * deltaTime;
            expect(expectedDecay).toBeGreaterThan(normalDecay);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 16: Consuming food increases hunger', () => {
    /**
     * **Validates: Requirements 7.1**
     * 
     * For any food item with a hunger stat effect, consuming it should increase hunger
     * by the specified amount (clamped to 100) and remove the item from inventory.
     */
    it('should increase hunger when consuming food items', () => {
      // Feature: survival-crafting-game, Property 16: Consuming food increases hunger
      
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 100, noNaN: true }),
          fc.integer({ min: 1, max: 100 }),
          (initialHunger, hungerBoost) => {
            const stats: SurvivalStats = {
              hunger: initialHunger,
              sleep: 50,
              happiness: 50
            };
            
            const foodItem: Item = {
              id: 'test-food',
              name: 'Test Food',
              type: ItemType.Food,
              sellValue: 0,
              buyValue: 10,
              statEffect: { hunger: hungerBoost }
            };
            
            const updated = survivalSystem.consumeItem(stats, foodItem);
            
            // Hunger should have increased (clamped to 100)
            const expectedHunger = Math.min(100, initialHunger + hungerBoost);
            expect(updated.hunger).toBeCloseTo(expectedHunger, 5);
            
            // Other stats should be unchanged
            expect(updated.sleep).toBe(stats.sleep);
            expect(updated.happiness).toBe(stats.happiness);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should clamp hunger to 100 when consuming food', () => {
      // Feature: survival-crafting-game, Property 16: Consuming food increases hunger
      
      fc.assert(
        fc.property(
          fc.float({ min: 50, max: 100, noNaN: true }),
          fc.integer({ min: 30, max: 100 }),
          (initialHunger, hungerBoost) => {
            const stats: SurvivalStats = {
              hunger: initialHunger,
              sleep: 50,
              happiness: 50
            };
            
            const foodItem: Item = {
              id: 'test-food',
              name: 'Test Food',
              type: ItemType.Food,
              sellValue: 0,
              buyValue: 10,
              statEffect: { hunger: hungerBoost }
            };
            
            const updated = survivalSystem.consumeItem(stats, foodItem);
            
            // Hunger should never exceed 100
            expect(updated.hunger).toBeLessThanOrEqual(100);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 17: Using housing increases sleep', () => {
    /**
     * **Validates: Requirements 7.2**
     * 
     * For any housing item with a sleep stat effect, using it should increase sleep
     * by the specified amount (clamped to 100) and remove the item from inventory.
     */
    it('should increase sleep when using housing items', () => {
      // Feature: survival-crafting-game, Property 17: Using housing increases sleep
      
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 100, noNaN: true }),
          fc.integer({ min: 1, max: 100 }),
          (initialSleep, sleepBoost) => {
            const stats: SurvivalStats = {
              hunger: 50,
              sleep: initialSleep,
              happiness: 50
            };
            
            const housingItem: Item = {
              id: 'test-bed',
              name: 'Test Bed',
              type: ItemType.Housing,
              sellValue: 0,
              buyValue: 15,
              statEffect: { sleep: sleepBoost }
            };
            
            const updated = survivalSystem.consumeItem(stats, housingItem);
            
            // Sleep should have increased (clamped to 100)
            const expectedSleep = Math.min(100, initialSleep + sleepBoost);
            expect(updated.sleep).toBeCloseTo(expectedSleep, 5);
            
            // Other stats should be unchanged
            expect(updated.hunger).toBe(stats.hunger);
            expect(updated.happiness).toBe(stats.happiness);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should clamp sleep to 100 when using housing', () => {
      // Feature: survival-crafting-game, Property 17: Using housing increases sleep
      
      fc.assert(
        fc.property(
          fc.float({ min: 50, max: 100, noNaN: true }),
          fc.integer({ min: 30, max: 100 }),
          (initialSleep, sleepBoost) => {
            const stats: SurvivalStats = {
              hunger: 50,
              sleep: initialSleep,
              happiness: 50
            };
            
            const housingItem: Item = {
              id: 'test-bed',
              name: 'Test Bed',
              type: ItemType.Housing,
              sellValue: 0,
              buyValue: 15,
              statEffect: { sleep: sleepBoost }
            };
            
            const updated = survivalSystem.consumeItem(stats, housingItem);
            
            // Sleep should never exceed 100
            expect(updated.sleep).toBeLessThanOrEqual(100);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 18: Using clothes increases happiness', () => {
    /**
     * **Validates: Requirements 7.3**
     * 
     * For any clothes item with a happiness stat effect, using it should increase happiness
     * by the specified amount (clamped to 100) and remove the item from inventory.
     */
    it('should increase happiness when using clothes items', () => {
      // Feature: survival-crafting-game, Property 18: Using clothes increases happiness
      
      fc.assert(
        fc.property(
          fc.float({ min: 0, max: 100, noNaN: true }),
          fc.integer({ min: 1, max: 100 }),
          (initialHappiness, happinessBoost) => {
            const stats: SurvivalStats = {
              hunger: 50,
              sleep: 50,
              happiness: initialHappiness
            };
            
            const clothesItem: Item = {
              id: 'test-shirt',
              name: 'Test Shirt',
              type: ItemType.Clothes,
              sellValue: 0,
              buyValue: 12,
              statEffect: { happiness: happinessBoost }
            };
            
            const updated = survivalSystem.consumeItem(stats, clothesItem);
            
            // Happiness should have increased (clamped to 100)
            const expectedHappiness = Math.min(100, initialHappiness + happinessBoost);
            expect(updated.happiness).toBeCloseTo(expectedHappiness, 5);
            
            // Other stats should be unchanged
            expect(updated.hunger).toBe(stats.hunger);
            expect(updated.sleep).toBe(stats.sleep);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should clamp happiness to 100 when using clothes', () => {
      // Feature: survival-crafting-game, Property 18: Using clothes increases happiness
      
      fc.assert(
        fc.property(
          fc.float({ min: 50, max: 100, noNaN: true }),
          fc.integer({ min: 30, max: 100 }),
          (initialHappiness, happinessBoost) => {
            const stats: SurvivalStats = {
              hunger: 50,
              sleep: 50,
              happiness: initialHappiness
            };
            
            const clothesItem: Item = {
              id: 'test-shirt',
              name: 'Test Shirt',
              type: ItemType.Clothes,
              sellValue: 0,
              buyValue: 12,
              statEffect: { happiness: happinessBoost }
            };
            
            const updated = survivalSystem.consumeItem(stats, clothesItem);
            
            // Happiness should never exceed 100
            expect(updated.happiness).toBeLessThanOrEqual(100);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Additional Survival Properties', () => {
    it('should not mutate original stats during updates', () => {
      // Stats objects should be immutable
      
      fc.assert(
        fc.property(
          validSurvivalStatsArbitrary(),
          fc.float({ min: 0, max: 10 }),
          (stats, deltaTime) => {
            const original = { ...stats };
            
            survivalSystem.updateStats(stats, deltaTime);
            
            // Original should be unchanged
            expect(stats).toEqual(original);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not mutate original stats during item consumption', () => {
      // Stats objects should be immutable
      
      fc.assert(
        fc.property(
          validSurvivalStatsArbitrary(),
          itemWithStatEffectArbitrary(),
          (stats, item) => {
            const original = { ...stats };
            
            survivalSystem.consumeItem(stats, item);
            
            // Original should be unchanged
            expect(stats).toEqual(original);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly identify death condition', () => {
      // isDead should return true iff hunger <= 0
      
      fc.assert(
        fc.property(
          survivalStatsArbitrary(),
          (stats) => {
            const isDead = survivalSystem.isDead(stats);
            
            if (stats.hunger <= 0) {
              expect(isDead).toBe(true);
            } else {
              expect(isDead).toBe(false);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain stat relationships through multiple updates', () => {
      // Multiple updates should compound correctly
      
      fc.assert(
        fc.property(
          validSurvivalStatsArbitrary(),
          fc.array(fc.float({ min: Math.fround(0.1), max: Math.fround(5), noNaN: true }), { minLength: 1, maxLength: 10 }),
          (initialStats, deltaTimeArray) => {
            let current = { ...initialStats };
            
            for (const deltaTime of deltaTimeArray) {
              current = survivalSystem.updateStats(current, deltaTime);
              
              // Stats should always be valid
              expect(current.hunger).toBeGreaterThanOrEqual(0);
              expect(current.hunger).toBeLessThanOrEqual(100);
              expect(current.sleep).toBeGreaterThanOrEqual(0);
              expect(current.sleep).toBeLessThanOrEqual(100);
              expect(current.happiness).toBeGreaterThanOrEqual(0);
              expect(current.happiness).toBeLessThanOrEqual(100);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
