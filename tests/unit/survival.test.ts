import { describe, it, expect, beforeEach } from 'vitest';
import { SurvivalSystem } from '../../src/systems/SurvivalSystem';
import { SurvivalStats, Item, ItemType } from '../../src/types';
import { ITEMS } from '../../src/config/items';
import { SURVIVAL_CONFIG } from '../../src/config/survival';

describe('SurvivalSystem', () => {
  let survivalSystem: SurvivalSystem;
  let stats: SurvivalStats;

  beforeEach(() => {
    survivalSystem = new SurvivalSystem();
    stats = {
      hunger: 100,
      sleep: 100,
      happiness: 100,
    };
  });

  describe('clampStats', () => {
    it('should clamp stats above 100 to 100', () => {
      const overflowStats: SurvivalStats = {
        hunger: 150,
        sleep: 120,
        happiness: 200,
      };

      const clamped = survivalSystem.clampStats(overflowStats);

      expect(clamped.hunger).toBe(100);
      expect(clamped.sleep).toBe(100);
      expect(clamped.happiness).toBe(100);
    });

    it('should clamp stats below 0 to 0', () => {
      const negativeStats: SurvivalStats = {
        hunger: -10,
        sleep: -50,
        happiness: -5,
      };

      const clamped = survivalSystem.clampStats(negativeStats);

      expect(clamped.hunger).toBe(0);
      expect(clamped.sleep).toBe(0);
      expect(clamped.happiness).toBe(0);
    });

    it('should not modify stats already in valid range', () => {
      const validStats: SurvivalStats = {
        hunger: 50,
        sleep: 75,
        happiness: 25,
      };

      const clamped = survivalSystem.clampStats(validStats);

      expect(clamped.hunger).toBe(50);
      expect(clamped.sleep).toBe(75);
      expect(clamped.happiness).toBe(25);
    });

    it('should handle boundary values correctly', () => {
      const boundaryStats: SurvivalStats = {
        hunger: 0,
        sleep: 100,
        happiness: 0,
      };

      const clamped = survivalSystem.clampStats(boundaryStats);

      expect(clamped.hunger).toBe(0);
      expect(clamped.sleep).toBe(100);
      expect(clamped.happiness).toBe(0);
    });
  });

  describe('isDead', () => {
    it('should return true when hunger is 0', () => {
      stats.hunger = 0;
      expect(survivalSystem.isDead(stats)).toBe(true);
    });

    it('should return true when hunger is negative', () => {
      stats.hunger = -5;
      expect(survivalSystem.isDead(stats)).toBe(true);
    });

    it('should return false when hunger is above 0', () => {
      stats.hunger = 1;
      expect(survivalSystem.isDead(stats)).toBe(false);
    });

    it('should return false when hunger is at maximum', () => {
      stats.hunger = 100;
      expect(survivalSystem.isDead(stats)).toBe(false);
    });

    it('should only check hunger, not other stats', () => {
      stats.hunger = 50;
      stats.sleep = 0;
      stats.happiness = 0;
      expect(survivalSystem.isDead(stats)).toBe(false);
    });
  });

  describe('updateStats - basic decay', () => {
    it('should decay sleep and happiness over time', () => {
      const deltaTime = 1; // 1 second

      const updated = survivalSystem.updateStats(stats, deltaTime);

      // Sleep decays at 2 points/second
      expect(updated.sleep).toBe(100 - SURVIVAL_CONFIG.sleepDecayRate * deltaTime);
      // Happiness decays at 1.5 points/second
      expect(updated.happiness).toBe(100 - SURVIVAL_CONFIG.happinessDecayRate * deltaTime);
      // Hunger should not decay when sleep and happiness are above 0
      expect(updated.hunger).toBe(100);
    });

    it('should not decay hunger when both sleep and happiness are above 0', () => {
      stats.sleep = 50;
      stats.happiness = 50;
      const deltaTime = 5;

      const updated = survivalSystem.updateStats(stats, deltaTime);

      expect(updated.hunger).toBe(100);
    });

    it('should handle zero delta time', () => {
      const updated = survivalSystem.updateStats(stats, 0);

      expect(updated.hunger).toBe(100);
      expect(updated.sleep).toBe(100);
      expect(updated.happiness).toBe(100);
    });

    it('should handle negative delta time as zero', () => {
      const updated = survivalSystem.updateStats(stats, -5);

      expect(updated.hunger).toBe(100);
      expect(updated.sleep).toBe(100);
      expect(updated.happiness).toBe(100);
    });

    it('should decay stats proportionally to delta time', () => {
      const deltaTime = 10;

      const updated = survivalSystem.updateStats(stats, deltaTime);

      expect(updated.sleep).toBe(100 - SURVIVAL_CONFIG.sleepDecayRate * 10);
      expect(updated.happiness).toBe(100 - SURVIVAL_CONFIG.happinessDecayRate * 10);
    });
  });

  describe('updateStats - hunger decay when sleep is 0', () => {
    it('should decay hunger when sleep reaches 0', () => {
      stats.sleep = 0;
      stats.happiness = 50;
      const deltaTime = 1;

      const updated = survivalSystem.updateStats(stats, deltaTime);

      expect(updated.hunger).toBe(100 - SURVIVAL_CONFIG.hungerDecayRate * deltaTime);
    });

    it('should continue decaying sleep even when at 0', () => {
      stats.sleep = 0;
      stats.happiness = 50;
      const deltaTime = 1;

      const updated = survivalSystem.updateStats(stats, deltaTime);

      // Sleep should be clamped at 0
      expect(updated.sleep).toBe(0);
    });
  });

  describe('updateStats - hunger decay when happiness is 0', () => {
    it('should decay hunger when happiness reaches 0', () => {
      stats.sleep = 50;
      stats.happiness = 0;
      const deltaTime = 1;

      const updated = survivalSystem.updateStats(stats, deltaTime);

      expect(updated.hunger).toBe(100 - SURVIVAL_CONFIG.hungerDecayRate * deltaTime);
    });

    it('should continue decaying happiness even when at 0', () => {
      stats.sleep = 50;
      stats.happiness = 0;
      const deltaTime = 1;

      const updated = survivalSystem.updateStats(stats, deltaTime);

      // Happiness should be clamped at 0
      expect(updated.happiness).toBe(0);
    });
  });

  describe('updateStats - accelerated hunger decay when both are 0', () => {
    it('should decay hunger faster when both sleep and happiness are 0', () => {
      stats.sleep = 0;
      stats.happiness = 0;
      const deltaTime = 1;

      const updated = survivalSystem.updateStats(stats, deltaTime);

      expect(updated.hunger).toBe(100 - SURVIVAL_CONFIG.hungerDecayRateBoth * deltaTime);
    });

    it('should use accelerated rate over normal rate', () => {
      stats.sleep = 0;
      stats.happiness = 0;
      const deltaTime = 2;

      const updated = survivalSystem.updateStats(stats, deltaTime);

      // Should use hungerDecayRateBoth (3) not hungerDecayRate (1)
      expect(updated.hunger).toBe(100 - SURVIVAL_CONFIG.hungerDecayRateBoth * 2);
    });
  });

  describe('updateStats - stat clamping', () => {
    it('should clamp stats to 0 when they decay below 0', () => {
      stats.sleep = 1;
      stats.happiness = 1;
      const deltaTime = 10; // Large delta to push stats negative

      const updated = survivalSystem.updateStats(stats, deltaTime);

      expect(updated.sleep).toBe(0);
      expect(updated.happiness).toBe(0);
      expect(updated.hunger).toBeGreaterThanOrEqual(0);
    });

    it('should not allow stats to exceed 100', () => {
      // This shouldn't happen in updateStats, but clampStats is called
      const updated = survivalSystem.updateStats(stats, 1);

      expect(updated.hunger).toBeLessThanOrEqual(100);
      expect(updated.sleep).toBeLessThanOrEqual(100);
      expect(updated.happiness).toBeLessThanOrEqual(100);
    });
  });

  describe('consumeItem - food items', () => {
    it('should increase hunger when consuming food', () => {
      stats.hunger = 50;
      const food = ITEMS.food; // statEffect: { hunger: 30 }

      const updated = survivalSystem.consumeItem(stats, food);

      expect(updated.hunger).toBe(80); // 50 + 30
      expect(updated.sleep).toBe(100); // unchanged
      expect(updated.happiness).toBe(100); // unchanged
    });

    it('should clamp hunger to 100 when consuming food', () => {
      stats.hunger = 85;
      const food = ITEMS.food; // statEffect: { hunger: 30 }

      const updated = survivalSystem.consumeItem(stats, food);

      expect(updated.hunger).toBe(100); // clamped from 115
    });

    it('should work when hunger is at 0', () => {
      stats.hunger = 0;
      const food = ITEMS.food; // statEffect: { hunger: 30 }

      const updated = survivalSystem.consumeItem(stats, food);

      expect(updated.hunger).toBe(30);
    });
  });

  describe('consumeItem - housing items', () => {
    it('should increase sleep when using housing', () => {
      stats.sleep = 40;
      const bed = ITEMS.bed; // statEffect: { sleep: 40 }

      const updated = survivalSystem.consumeItem(stats, bed);

      expect(updated.sleep).toBe(80); // 40 + 40
      expect(updated.hunger).toBe(100); // unchanged
      expect(updated.happiness).toBe(100); // unchanged
    });

    it('should clamp sleep to 100 when using housing', () => {
      stats.sleep = 70;
      const bed = ITEMS.bed; // statEffect: { sleep: 40 }

      const updated = survivalSystem.consumeItem(stats, bed);

      expect(updated.sleep).toBe(100); // clamped from 110
    });
  });

  describe('consumeItem - clothes items', () => {
    it('should increase happiness when using clothes', () => {
      stats.happiness = 30;
      const shirt = ITEMS.shirt; // statEffect: { happiness: 35 }

      const updated = survivalSystem.consumeItem(stats, shirt);

      expect(updated.happiness).toBe(65); // 30 + 35
      expect(updated.hunger).toBe(100); // unchanged
      expect(updated.sleep).toBe(100); // unchanged
    });

    it('should clamp happiness to 100 when using clothes', () => {
      stats.happiness = 80;
      const shirt = ITEMS.shirt; // statEffect: { happiness: 35 }

      const updated = survivalSystem.consumeItem(stats, shirt);

      expect(updated.happiness).toBe(100); // clamped from 115
    });
  });

  describe('consumeItem - items without stat effects', () => {
    it('should not modify stats when consuming item without stat effect', () => {
      const stick = ITEMS.stick; // no statEffect

      const updated = survivalSystem.consumeItem(stats, stick);

      expect(updated.hunger).toBe(100);
      expect(updated.sleep).toBe(100);
      expect(updated.happiness).toBe(100);
    });

    it('should return a copy of stats, not the original', () => {
      const stick = ITEMS.stick;

      const updated = survivalSystem.consumeItem(stats, stick);

      expect(updated).not.toBe(stats);
      expect(updated).toEqual(stats);
    });
  });

  describe('consumeItem - edge cases', () => {
    it('should handle consuming items when stats are at max', () => {
      const food = ITEMS.food;

      const updated = survivalSystem.consumeItem(stats, food);

      expect(updated.hunger).toBe(100);
      expect(updated.sleep).toBe(100);
      expect(updated.happiness).toBe(100);
    });

    it('should handle consuming items when stats are at min', () => {
      stats.hunger = 0;
      stats.sleep = 0;
      stats.happiness = 0;

      const food = ITEMS.food;
      const updated = survivalSystem.consumeItem(stats, food);

      expect(updated.hunger).toBe(30);
      expect(updated.sleep).toBe(0);
      expect(updated.happiness).toBe(0);
    });

    it('should not mutate the original stats object', () => {
      const originalStats = { ...stats };
      const food = ITEMS.food;

      survivalSystem.consumeItem(stats, food);

      expect(stats).toEqual(originalStats);
    });
  });

  describe('integration scenarios', () => {
    it('should handle complete survival cycle', () => {
      // Start with full stats
      let current = { ...stats };

      // Time passes, stats decay
      let time_passed = 10;
      let expected_sleep = current.sleep - SURVIVAL_CONFIG.sleepDecayRate * time_passed;
      let expected_happiness = current.happiness - SURVIVAL_CONFIG.happinessDecayRate * time_passed;
      current = survivalSystem.updateStats(current, time_passed);
      expect(current.sleep).toBe(expected_sleep);
      expect(current.happiness).toBe(expected_happiness); // 100 - 15

      // More time passes
      time_passed = 50;
      expected_sleep = Math.max(current.sleep - SURVIVAL_CONFIG.sleepDecayRate * time_passed, 0);
      expected_happiness = Math.max(current.happiness - SURVIVAL_CONFIG.happinessDecayRate * time_passed, 0);
      current = survivalSystem.updateStats(current, time_passed);
      expect(current.sleep).toBe(expected_sleep);
      expect(current.happiness).toBe(expected_happiness);

      // More time passes happiness and sleep will reach 0
      time_passed = 1000;
      expected_sleep = Math.max(current.sleep - SURVIVAL_CONFIG.sleepDecayRate * time_passed, 0);
      expected_happiness = Math.max(current.happiness - SURVIVAL_CONFIG.happinessDecayRate * time_passed, 0);
      current = survivalSystem.updateStats(current, time_passed);
      expect(current.sleep).toBe(0);
      expect(current.happiness).toBe(0);

      // Even more time, happiness reaches 0, hunger starts decaying
      time_passed = 50;
      expected_sleep = Math.max(current.sleep - SURVIVAL_CONFIG.sleepDecayRate * time_passed, 0);
      expected_happiness = Math.max(current.happiness - SURVIVAL_CONFIG.happinessDecayRate * time_passed, 0);
      let expected_hunger = Math.max(current.hunger - SURVIVAL_CONFIG.hungerDecayRateBoth * time_passed, 0);
      current = survivalSystem.updateStats(current, time_passed);
      expect(current.sleep).toBe(0);
      expect(current.happiness).toBe(0); // 10 - 15, clamped to 0
      expect(current.hunger).toBe(expected_hunger); // 100 - 30 (normal rate, only sleep was 0 at start)

      // Use bed to restore sleep
      expect(ITEMS['bed'].statEffect?.sleep).not.toBeUndefined()
      expect(ITEMS['bed'].statEffect?.sleep).not.toBeNull();
      expected_sleep = current.sleep + (ITEMS['bed'].statEffect?.sleep ?? 0);
      current = survivalSystem.consumeItem(current, ITEMS.bed);
      expect(current.sleep).toBe(expected_sleep);

      // Hunger decay slows down (only happiness is 0 now)
      time_passed = 1;
      expected_hunger = Math.max(current.hunger - SURVIVAL_CONFIG.hungerDecayRate * time_passed, 0);
      current = survivalSystem.updateStats(current, time_passed);
      expect(current.hunger).toBe(expected_hunger); // 70 - 30 (normal rate)

      // Use shirt to restore happiness
      expect(ITEMS['shirt'].statEffect?.happiness).not.toBeUndefined();
      expect(ITEMS['shirt'].statEffect?.happiness).not.toBeNull();
      expected_happiness = current.happiness + (ITEMS['shirt'].statEffect?.happiness ?? 0);
      current = survivalSystem.consumeItem(current, ITEMS.shirt);
      expect(current.happiness).toBe(expected_happiness);

      // Hunger stops decaying
      time_passed = 10;
      expected_hunger = current.hunger;
      current = survivalSystem.updateStats(current, time_passed);
      expect(current.hunger).toBe(expected_hunger); // unchanged

      // Eat food to restore hunger
      expect(ITEMS['food'].statEffect?.hunger).not.toBeUndefined();
      expect(ITEMS['food'].statEffect?.hunger).not.toBeNull();
      expected_hunger = current.hunger + (ITEMS['food'].statEffect?.hunger ?? 0);
      current = survivalSystem.consumeItem(current, ITEMS.food);
      expect(current.hunger).toBe(expected_hunger); // 40 + 30
    });

    it('should handle death scenario', () => {
      stats.sleep = 0;
      stats.happiness = 0;
      stats.hunger = 10;

      // Hunger decays at accelerated rate
      const updated = survivalSystem.updateStats(stats, 50);
      expect(updated.hunger).toBe(0); // 10 - 10

      // Character is dead
      expect(survivalSystem.isDead(updated)).toBe(true);
    });

    it('should prevent death by consuming food in time', () => {
      stats.sleep = 0;
      stats.happiness = 0;
      stats.hunger = 15;

      // Hunger decays
      let time_passed = 2;
      let expected_hunger = stats.hunger - SURVIVAL_CONFIG.hungerDecayRateBoth * time_passed;
      let current = survivalSystem.updateStats(stats, time_passed);
      expect(current.hunger).toBe(expected_hunger); // 15 - 10

      // Eat food before dying
      expect(ITEMS['food'].statEffect?.hunger).not.toBeUndefined();
      expect(ITEMS['food'].statEffect?.hunger).not.toBeNull();
      expected_hunger = current.hunger + (ITEMS['food'].statEffect?.hunger ?? 0)
      current = survivalSystem.consumeItem(current, ITEMS.food);
      expect(current.hunger).toBe(expected_hunger); // 5 + 30

      // Not dead
      expect(survivalSystem.isDead(current)).toBe(false);
    });
  });
});