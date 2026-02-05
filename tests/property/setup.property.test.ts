import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

describe('Property-Based Testing Setup', () => {
  it('should run fast-check property tests', () => {
    // Simple property: reversing a string twice returns the original
    fc.assert(
      fc.property(fc.string(), (str) => {
        const reversed = str.split('').reverse().join('');
        const doubleReversed = reversed.split('').reverse().join('');
        expect(doubleReversed).toBe(str);
      }),
      { numRuns: 100 }
    );
  });

  it('should generate valid positions', () => {
    // Test that we can generate position objects
    const positionArbitrary = fc.record({
      x: fc.integer({ min: 0, max: 29 }),
      y: fc.integer({ min: 0, max: 29 }),
    });

    fc.assert(
      fc.property(positionArbitrary, (pos) => {
        expect(pos.x).toBeGreaterThanOrEqual(0);
        expect(pos.x).toBeLessThanOrEqual(29);
        expect(pos.y).toBeGreaterThanOrEqual(0);
        expect(pos.y).toBeLessThanOrEqual(29);
      }),
      { numRuns: 100 }
    );
  });

  it('should generate valid survival stats', () => {
    // Test that we can generate survival stats in valid range
    const statsArbitrary = fc.record({
      hunger: fc.integer({ min: 0, max: 100 }),
      sleep: fc.integer({ min: 0, max: 100 }),
      happiness: fc.integer({ min: 0, max: 100 }),
    });

    fc.assert(
      fc.property(statsArbitrary, (stats) => {
        expect(stats.hunger).toBeGreaterThanOrEqual(0);
        expect(stats.hunger).toBeLessThanOrEqual(100);
        expect(stats.sleep).toBeGreaterThanOrEqual(0);
        expect(stats.sleep).toBeLessThanOrEqual(100);
        expect(stats.happiness).toBeGreaterThanOrEqual(0);
        expect(stats.happiness).toBeLessThanOrEqual(100);
      }),
      { numRuns: 100 }
    );
  });
});
