/**
 * Configuration for survival stats and decay rates
 */
export const SURVIVAL_CONFIG = {
  // Initial stat values
  initialHunger: 100,
  initialSleep: 100,
  initialHappiness: 100,

  // Decay rates (points per second)
  sleepDecayRate: 0.1,
  happinessDecayRate: 0.1,
  hungerDecayRate: 1,      // when sleep OR happiness is 0
  hungerDecayRateBoth: 3,  // when BOTH sleep AND happiness are 0
};
