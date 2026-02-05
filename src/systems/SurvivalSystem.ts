import { SurvivalStats, Item } from '../types';
import { SURVIVAL_CONFIG } from '../config/survival';

/**
 * System responsible for managing survival stats (hunger, sleep, happiness)
 * Handles time-based decay, item consumption, and death conditions
 */
export class SurvivalSystem {
  /**
   * Updates survival stats based on elapsed time
   * - Sleep and happiness decay at constant rates
   * - Hunger decays when sleep or happiness reach 0
   * - Hunger decays faster when both sleep and happiness are 0
   * 
   * @param stats - Current survival stats
   * @param deltaTime - Time elapsed in seconds
   * @returns Updated survival stats
   */
  updateStats(stats: SurvivalStats, deltaTime: number): SurvivalStats {
    // Treat negative time as 0 (no decay)
    if (deltaTime < 0) {
      deltaTime = 0;
    }

    // Create a copy to avoid mutating the input
    const updated = { ...stats };

    // Determine hunger decay based on CURRENT sleep and happiness (at start of update)
    const sleepIsZero = stats.sleep <= 0;
    const happinessIsZero = stats.happiness <= 0;

    if (sleepIsZero && happinessIsZero) {
      // Both are 0: accelerated hunger decay
      updated.hunger -= SURVIVAL_CONFIG.hungerDecayRateBoth * deltaTime;
    } else if (sleepIsZero || happinessIsZero) {
      // One is 0: normal hunger decay
      updated.hunger -= SURVIVAL_CONFIG.hungerDecayRate * deltaTime;
    }
    // If both sleep and happiness are above 0, hunger doesn't decay

    // Decay sleep and happiness
    updated.sleep -= SURVIVAL_CONFIG.sleepDecayRate * deltaTime;
    updated.happiness -= SURVIVAL_CONFIG.happinessDecayRate * deltaTime;

    // Clamp all stats to valid range
    return this.clampStats(updated);
  }

  /**
   * Applies an item's stat effects to the character's survival stats
   * Removes the item from inventory (handled by caller)
   * 
   * @param stats - Current survival stats
   * @param item - Item being consumed
   * @returns Updated survival stats with item effects applied
   */
  consumeItem(stats: SurvivalStats, item: Item): SurvivalStats {
    // If item has no stat effect, return unchanged stats
    if (!item.statEffect) {
      return { ...stats };
    }

    // Create a copy and apply effects
    const updated = { ...stats };

    if (item.statEffect.hunger !== undefined) {
      updated.hunger += item.statEffect.hunger;
    }

    if (item.statEffect.sleep !== undefined) {
      updated.sleep += item.statEffect.sleep;
    }

    if (item.statEffect.happiness !== undefined) {
      updated.happiness += item.statEffect.happiness;
    }

    // Clamp all stats to valid range (0-100)
    return this.clampStats(updated);
  }

  /**
   * Checks if the character is dead (hunger reached 0)
   * 
   * @param stats - Current survival stats
   * @returns true if character is dead, false otherwise
   */
  isDead(stats: SurvivalStats): boolean {
    return stats.hunger <= 0;
  }

  /**
   * Clamps all survival stats to the valid range [0, 100]
   * 
   * @param stats - Survival stats to clamp
   * @returns Stats with all values clamped to [0, 100]
   */
  clampStats(stats: SurvivalStats): SurvivalStats {
    return {
      hunger: Math.max(0, Math.min(100, stats.hunger)),
      sleep: Math.max(0, Math.min(100, stats.sleep)),
      happiness: Math.max(0, Math.min(100, stats.happiness)),
    };
  }
}
