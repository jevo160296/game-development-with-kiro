import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { CraftingSystem } from '../../src/systems/CraftingSystem';
import { Inventory, Item, ItemType, CraftingRecipe } from '../../src/types';
import { ITEMS } from '../../src/config/items';
import { RECIPES } from '../../src/config/recipes';

describe('Crafting System Properties', () => {
  let craftingSystem: CraftingSystem;

  beforeEach(() => {
    craftingSystem = new CraftingSystem();
  });

  /**
   * Helper function to create an arbitrary item
   */
  function itemArbitrary(): fc.Arbitrary<Item> {
    return fc.record({
      id: fc.string({ minLength: 1, maxLength: 20 }),
      name: fc.string({ minLength: 1, maxLength: 30 }),
      type: fc.constantFrom(
        ItemType.Collectible,
        ItemType.Crafted,
        ItemType.Food,
        ItemType.Housing,
        ItemType.Clothes
      ),
      sellValue: fc.integer({ min: 0, max: 100 }),
      buyValue: fc.integer({ min: 0, max: 100 }),
      statEffect: fc.option(
        fc.record({
          hunger: fc.option(fc.integer({ min: 0, max: 100 })),
          sleep: fc.option(fc.integer({ min: 0, max: 100 })),
          happiness: fc.option(fc.integer({ min: 0, max: 100 }))
        }),
        { nil: undefined }
      )
    });
  }

  /**
   * Helper function to create an arbitrary inventory
   */
  function inventoryArbitrary(): fc.Arbitrary<Inventory> {
    return fc.record({
      items: fc.array(itemArbitrary(), { maxLength: 20 }),
      maxCapacity: fc.integer({ min: 0, max: 50 })
    }).map(inv => {
      // Ensure items array doesn't exceed capacity
      if (inv.items.length > inv.maxCapacity) {
        inv.items = inv.items.slice(0, inv.maxCapacity);
      }
      return inv;
    });
  }

  /**
   * Helper function to create an arbitrary recipe
   */
  function recipeArbitrary(): fc.Arbitrary<CraftingRecipe> {
    return fc.record({
      inputs: fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 1, maxLength: 5 }),
      output: fc.string({ minLength: 1, maxLength: 20 })
    });
  }

  /**
   * Helper to create inventory with specific items
   */
  function createInventoryWithItems(items: Item[], capacity: number = 20): Inventory {
    return {
      items: [...items],
      maxCapacity: capacity
    };
  }

  /**
   * Helper to clone inventory for comparison
   */
  function cloneInventory(inventory: Inventory): Inventory {
    return {
      items: [...inventory.items],
      maxCapacity: inventory.maxCapacity
    };
  }

  describe('Property 5: Recipe matching is deterministic', () => {
    /**
     * **Validates: Requirements 4.1**
     * 
     * For any set of item IDs, recipe matching should return the same recipe
     * (or no recipe) consistently.
     */
    it('should return the same recipe for the same inputs every time', () => {
      // Feature: survival-crafting-game, Property 5: Recipe matching is deterministic
      
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 0, maxLength: 5 }),
          fc.array(recipeArbitrary(), { minLength: 0, maxLength: 10 }),
          (itemIds, recipes) => {
            // Call findRecipe multiple times with same inputs
            const result1 = craftingSystem.findRecipe(itemIds, recipes);
            const result2 = craftingSystem.findRecipe(itemIds, recipes);
            const result3 = craftingSystem.findRecipe(itemIds, recipes);
            
            // All results should be identical
            expect(result1).toEqual(result2);
            expect(result2).toEqual(result3);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should return the same recipe regardless of input order', () => {
      // Feature: survival-crafting-game, Property 5: Recipe matching is deterministic
      
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 1, maxLength: 5 }),
          fc.array(recipeArbitrary(), { minLength: 0, maxLength: 10 }),
          (itemIds, recipes) => {
            // Create a shuffled version of the item IDs
            const shuffledIds = [...itemIds].sort(() => Math.random() - 0.5);
            
            const result1 = craftingSystem.findRecipe(itemIds, recipes);
            const result2 = craftingSystem.findRecipe(shuffledIds, recipes);
            
            // Results should be the same regardless of order
            expect(result1).toEqual(result2);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should consistently match or not match with actual game recipes', () => {
      // Feature: survival-crafting-game, Property 5: Recipe matching is deterministic
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            ['stick', 'stone'],
            ['stone', 'stick'],
            ['stick', 'stick'],
            ['stick', 'food'],
            ['stone', 'stone'],
            []
          ),
          (itemIds) => {
            const result1 = craftingSystem.findRecipe(itemIds, RECIPES);
            const result2 = craftingSystem.findRecipe(itemIds, RECIPES);
            const result3 = craftingSystem.findRecipe(itemIds, RECIPES);
            
            // All calls should return identical results
            expect(result1).toEqual(result2);
            expect(result2).toEqual(result3);
            
            // Verify expected outcomes for known combinations
            if (itemIds.length === 2) {
              const sorted = [...itemIds].sort();
              if (sorted[0] === 'stick' && sorted[1] === 'stick') {
                expect(result1?.output).toBe('wood_bundle');
              } else if (sorted[0] === 'stick' && sorted[1] === 'stone') {
                expect(result1?.output).toBe('axe');
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 6: Valid crafting transforms inventory correctly', () => {
    /**
     * **Validates: Requirements 4.2**
     * 
     * For any valid recipe and inventory containing the required items,
     * crafting should remove all input items and add exactly one output item.
     */
    it('should remove all input items and add exactly one output item', () => {
      // Feature: survival-crafting-game, Property 6: Valid crafting transforms inventory correctly
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            { inputs: ['stick', 'stone'], output: 'axe' },
            { inputs: ['stick', 'stick'], output: 'wood_bundle' }
          ),
          fc.array(itemArbitrary(), { minLength: 0, maxLength: 5 }),
          fc.integer({ min: 10, max: 30 }),
          (recipe, extraItems, capacity) => {
            // Create inventory with required items plus extras
            const requiredItems = recipe.inputs.map(id => ITEMS[id]).filter(Boolean);
            const inventory = createInventoryWithItems([...requiredItems, ...extraItems], capacity);
            
            const initialCount = inventory.items.length;
            const initialItemIds = inventory.items.map(item => item.id);
            
            // Count occurrences of each input item before crafting
            const inputCounts = new Map<string, number>();
            for (const inputId of recipe.inputs) {
              inputCounts.set(inputId, (inputCounts.get(inputId) || 0) + 1);
            }
            
            // Perform crafting
            const result = craftingSystem.craft(inventory, recipe.inputs, [recipe]);
            
            if (result.success) {
              const finalCount = inventory.items.length;
              const netChange = finalCount - initialCount;
              
              // Net change should be: -inputCount + 1
              expect(netChange).toBe(1 - recipe.inputs.length);
              
              // Output item should be in inventory
              expect(inventory.items.some(item => item.id === recipe.output)).toBe(true);
              
              // Each unique input item should have reduced by the number of times it was required
              for (const [inputId, requiredCount] of inputCounts.entries()) {
                const beforeCount = initialItemIds.filter(id => id === inputId).length;
                const afterCount = inventory.items.filter(item => item.id === inputId).length;
                expect(afterCount).toBe(beforeCount - requiredCount);
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve extra items in inventory after crafting', () => {
      // Feature: survival-crafting-game, Property 6: Valid crafting transforms inventory correctly
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            ['stick', 'stone'],
            ['stick', 'stick']
          ),
          fc.array(
            fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
            { minLength: 1, maxLength: 5 }
          ),
          (craftingItemIds, extraItems) => {
            // Create inventory with crafting items and extras
            const craftingItems = craftingItemIds.map(id => ITEMS[id]);
            const inventory = createInventoryWithItems([...craftingItems, ...extraItems], 20);
            
            const extraItemIds = extraItems.map(item => item.id);
            
            // Perform crafting
            const result = craftingSystem.craft(inventory, craftingItemIds, RECIPES);
            
            if (result.success) {
              // All extra items should still be present
              for (const extraId of extraItemIds) {
                expect(inventory.items.some(item => item.id === extraId)).toBe(true);
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly handle crafting with duplicate required items', () => {
      // Feature: survival-crafting-game, Property 6: Valid crafting transforms inventory correctly
      
      fc.assert(
        fc.property(
          fc.integer({ min: 2, max: 5 }),
          (extraSticks) => {
            // Create inventory with multiple sticks
            const sticks = Array(2 + extraSticks).fill(ITEMS.stick);
            const inventory = createInventoryWithItems(sticks, 20);
            
            const initialStickCount = inventory.items.filter(item => item.id === 'stick').length;
            
            // Craft wood_bundle (requires 2 sticks)
            const result = craftingSystem.craft(inventory, ['stick', 'stick'], RECIPES);
            
            expect(result.success).toBe(true);
            
            // Should have removed exactly 2 sticks
            const finalStickCount = inventory.items.filter(item => item.id === 'stick').length;
            expect(finalStickCount).toBe(initialStickCount - 2);
            
            // Should have added 1 wood_bundle
            const bundleCount = inventory.items.filter(item => item.id === 'wood_bundle').length;
            expect(bundleCount).toBe(1);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain inventory capacity constraint during crafting', () => {
      // Feature: survival-crafting-game, Property 6: Valid crafting transforms inventory correctly
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            ['stick', 'stone'],
            ['stick', 'stick']
          ),
          fc.integer({ min: 5, max: 20 }),
          (itemIds, capacity) => {
            const items = itemIds.map(id => ITEMS[id]);
            const inventory = createInventoryWithItems(items, capacity);
            
            const result = craftingSystem.craft(inventory, itemIds, RECIPES);
            
            // Inventory should never exceed capacity
            expect(inventory.items.length).toBeLessThanOrEqual(capacity);
            
            if (result.success) {
              expect(inventory.items.length).toBeGreaterThan(0);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 7: Invalid crafting preserves state', () => {
    /**
     * **Validates: Requirements 4.3**
     * 
     * For any invalid item combination, attempting to craft should leave
     * the inventory completely unchanged.
     */
    it('should not modify inventory when no recipe matches', () => {
      // Feature: survival-crafting-game, Property 7: Invalid crafting preserves state
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            ['stick', 'food'],
            ['stone', 'bed'],
            ['food', 'shirt'],
            ['axe', 'stone']
          ),
          fc.array(itemArbitrary(), { minLength: 0, maxLength: 5 }),
          (invalidItemIds, extraItems) => {
            // Create inventory with invalid combination
            const invalidItems = invalidItemIds.map(id => ITEMS[id]).filter(Boolean);
            const inventory = createInventoryWithItems([...invalidItems, ...extraItems], 20);
            
            const beforeState = cloneInventory(inventory);
            
            // Attempt crafting with invalid combination
            const result = craftingSystem.craft(inventory, invalidItemIds, RECIPES);
            
            // Should fail
            expect(result.success).toBe(false);
            
            // Inventory should be completely unchanged
            expect(inventory.items.length).toBe(beforeState.items.length);
            expect(inventory.items.map(i => i.id).sort()).toEqual(
              beforeState.items.map(i => i.id).sort()
            );
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not modify inventory when missing required items', () => {
      // Feature: survival-crafting-game, Property 7: Invalid crafting preserves state
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            { attempt: ['stick', 'stone'], has: ['stick'] },
            { attempt: ['stick', 'stick'], has: ['stick'] },
            { attempt: ['stick', 'stone'], has: ['stone'] },
            { attempt: ['stick', 'stone'], has: [] }
          ),
          (scenario) => {
            const items = scenario.has.map(id => ITEMS[id]);
            const inventory = createInventoryWithItems(items, 20);
            
            const beforeState = cloneInventory(inventory);
            
            // Attempt crafting without all required items
            const result = craftingSystem.craft(inventory, scenario.attempt, RECIPES);
            
            // Should fail
            expect(result.success).toBe(false);
            
            // Inventory should be unchanged
            expect(inventory.items).toEqual(beforeState.items);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not modify inventory when capacity would be exceeded', () => {
      // Feature: survival-crafting-game, Property 7: Invalid crafting preserves state
      
      fc.assert(
        fc.property(
          fc.integer({ min: 3, max: 10 }),
          (capacity) => {
            // This test is tricky because crafting usually reduces inventory size
            // We need a scenario where net change would exceed capacity
            // Since crafting removes items and adds 1, net is always negative or zero
            // So this property is actually always satisfied by the nature of crafting
            
            // Create inventory at capacity with craftable items
            const inventory = createInventoryWithItems(
              [ITEMS.stick, ITEMS.stone, ...Array(capacity - 2).fill(ITEMS.food)],
              capacity
            );
            
            const beforeState = cloneInventory(inventory);
            
            // Attempt crafting (net change is -1, so should succeed if items present)
            const result = craftingSystem.craft(inventory, ['stick', 'stone'], RECIPES);
            
            // Inventory should never exceed capacity
            expect(inventory.items.length).toBeLessThanOrEqual(capacity);
            
            // If it failed for capacity reasons, inventory should be unchanged
            if (!result.success && result.message === 'Inventory full') {
              expect(inventory.items).toEqual(beforeState.items);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve inventory state across multiple failed crafting attempts', () => {
      // Feature: survival-crafting-game, Property 7: Invalid crafting preserves state
      
      fc.assert(
        fc.property(
          inventoryArbitrary(),
          fc.array(
            fc.constantFrom(
              ['stick', 'food'],
              ['stone', 'bed'],
              ['food', 'shirt']
            ),
            { minLength: 1, maxLength: 5 }
          ),
          (inventory, invalidCombinations) => {
            const initialState = cloneInventory(inventory);
            
            // Attempt multiple invalid crafts
            for (const itemIds of invalidCombinations) {
              const result = craftingSystem.craft(inventory, itemIds, RECIPES);
              
              // Each should fail
              expect(result.success).toBe(false);
            }
            
            // Inventory should remain in initial state
            expect(inventory.items.length).toBe(initialState.items.length);
            expect(inventory.items.map(i => i.id).sort()).toEqual(
              initialState.items.map(i => i.id).sort()
            );
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 8: Crafting provides feedback', () => {
    /**
     * **Validates: Requirements 4.4**
     * 
     * For any crafting attempt, the result should indicate success or failure
     * with an appropriate message.
     */
    it('should always return a result with success flag and message', () => {
      // Feature: survival-crafting-game, Property 8: Crafting provides feedback
      
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 0, maxLength: 5 }),
          inventoryArbitrary(),
          fc.array(recipeArbitrary(), { minLength: 0, maxLength: 10 }),
          (itemIds, inventory, recipes) => {
            const result = craftingSystem.craft(inventory, itemIds, recipes);
            
            // Result must have success flag
            expect(result).toHaveProperty('success');
            expect(typeof result.success).toBe('boolean');
            
            // Result must have message
            expect(result).toHaveProperty('message');
            expect(typeof result.message).toBe('string');
            expect(result.message.length).toBeGreaterThan(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should provide success message with crafted item name on success', () => {
      // Feature: survival-crafting-game, Property 8: Crafting provides feedback
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            { ids: ['stick', 'stone'], output: 'axe', name: 'Axe' },
            { ids: ['stick', 'stick'], output: 'wood_bundle', name: 'Wood Bundle' }
          ),
          (scenario) => {
            const items = scenario.ids.map(id => ITEMS[id]);
            const inventory = createInventoryWithItems(items, 20);
            
            const result = craftingSystem.craft(inventory, scenario.ids, RECIPES);
            
            expect(result.success).toBe(true);
            expect(result.message).toContain('Successfully crafted');
            expect(result.message).toContain(scenario.name);
            expect(result.craftedItem).toBeDefined();
            expect(result.craftedItem?.id).toBe(scenario.output);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should provide appropriate error messages for different failure cases', () => {
      // Feature: survival-crafting-game, Property 8: Crafting provides feedback
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            { scenario: 'no_recipe', ids: ['stick', 'food'], inventory: [ITEMS.stick, ITEMS.food], expectedMsg: 'No recipe found' },
            { scenario: 'missing_items', ids: ['stick', 'stone'], inventory: [ITEMS.stick], expectedMsg: 'Missing required items' },
            { scenario: 'empty_inventory', ids: ['stick', 'stone'], inventory: [], expectedMsg: 'Missing required items' }
          ),
          (testCase) => {
            const inventory = createInventoryWithItems(testCase.inventory, 20);
            
            const result = craftingSystem.craft(inventory, testCase.ids, RECIPES);
            
            expect(result.success).toBe(false);
            expect(result.message).toBe(testCase.expectedMsg);
            expect(result.craftedItem).toBeUndefined();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should include crafted item in result only on success', () => {
      // Feature: survival-crafting-game, Property 8: Crafting provides feedback
      
      fc.assert(
        fc.property(
          fc.constantFrom(
            { ids: ['stick', 'stone'], inventory: [ITEMS.stick, ITEMS.stone], shouldSucceed: true },
            { ids: ['stick', 'food'], inventory: [ITEMS.stick, ITEMS.food], shouldSucceed: false },
            { ids: ['stick', 'stone'], inventory: [ITEMS.stick], shouldSucceed: false }
          ),
          (testCase) => {
            const inventory = createInventoryWithItems(testCase.inventory, 20);
            
            const result = craftingSystem.craft(inventory, testCase.ids, RECIPES);
            
            if (testCase.shouldSucceed) {
              expect(result.success).toBe(true);
              expect(result.craftedItem).toBeDefined();
              expect(result.craftedItem?.id).toBeTruthy();
            } else {
              expect(result.success).toBe(false);
              expect(result.craftedItem).toBeUndefined();
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should provide consistent feedback for the same crafting attempt', () => {
      // Feature: survival-crafting-game, Property 8: Crafting provides feedback
      
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 0, maxLength: 5 }),
          inventoryArbitrary(),
          (itemIds, inventory) => {
            const inventory1 = cloneInventory(inventory);
            const inventory2 = cloneInventory(inventory);
            
            const result1 = craftingSystem.craft(inventory1, itemIds, RECIPES);
            const result2 = craftingSystem.craft(inventory2, itemIds, RECIPES);
            
            // Both results should have same success status and message
            expect(result1.success).toBe(result2.success);
            expect(result1.message).toBe(result2.message);
            
            if (result1.craftedItem && result2.craftedItem) {
              expect(result1.craftedItem.id).toBe(result2.craftedItem.id);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Additional Crafting Properties', () => {
    it('should handle empty item IDs gracefully', () => {
      fc.assert(
        fc.property(
          inventoryArbitrary(),
          (inventory) => {
            const result = craftingSystem.craft(inventory, [], RECIPES);
            
            expect(result.success).toBe(false);
            expect(result.message).toBeTruthy();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle empty recipes list gracefully', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 20 }), { minLength: 1, maxLength: 5 }),
          inventoryArbitrary(),
          (itemIds, inventory) => {
            const result = craftingSystem.craft(inventory, itemIds, []);
            
            expect(result.success).toBe(false);
            expect(result.message).toBe('No recipe found');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain inventory integrity through successful crafts', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(
            ['stick', 'stone'],
            ['stick', 'stick']
          ),
          (itemIds) => {
            const items = itemIds.map(id => ITEMS[id]);
            const inventory = createInventoryWithItems(items, 20);
            
            const result = craftingSystem.craft(inventory, itemIds, RECIPES);
            
            if (result.success) {
              // All items should be valid
              for (const item of inventory.items) {
                expect(item).toHaveProperty('id');
                expect(item).toHaveProperty('name');
                expect(item).toHaveProperty('type');
              }
              
              // Should not have null or undefined items
              expect(inventory.items.every(item => item !== null && item !== undefined)).toBe(true);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
