import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { StoreSystem } from '../../src/systems/StoreSystem';
import { Character, Item, ItemType, MapTile, TileType, Position } from '../../src/types';
import { ITEMS } from '../../src/config/items';

describe('Store System Properties', () => {
  let storeSystem: StoreSystem;

  beforeEach(() => {
    storeSystem = new StoreSystem();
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
   * Helper function to create an arbitrary character
   */
  function characterArbitrary(): fc.Arbitrary<Character> {
    return fc.record({
      position: fc.record({
        x: fc.integer({ min: 0, max: 29 }),
        y: fc.integer({ min: 0, max: 29 })
      }),
      inventory: fc.record({
        items: fc.array(itemArbitrary(), { maxLength: 20 }),
        maxCapacity: fc.integer({ min: 5, max: 50 })
      }).map(inv => {
        // Ensure items array doesn't exceed capacity
        if (inv.items.length > inv.maxCapacity) {
          inv.items = inv.items.slice(0, inv.maxCapacity);
        }
        return inv;
      }),
      stats: fc.record({
        hunger: fc.integer({ min: 0, max: 100 }),
        sleep: fc.integer({ min: 0, max: 100 }),
        happiness: fc.integer({ min: 0, max: 100 })
      }),
      money: fc.integer({ min: 0, max: 1000 })
    });
  }

  /**
   * Helper to create a character with specific items and money
   */
  function createCharacterWithItems(items: Item[], money: number, capacity: number = 20): Character {
    return {
      position: { x: 5, y: 5 },
      inventory: {
        items: [...items],
        maxCapacity: capacity
      },
      stats: {
        hunger: 100,
        sleep: 100,
        happiness: 100
      },
      money
    };
  }

  /**
   * Helper to clone character for comparison
   */
  function cloneCharacter(character: Character): Character {
    return {
      position: { ...character.position },
      inventory: {
        items: [...character.inventory.items],
        maxCapacity: character.inventory.maxCapacity
      },
      stats: { ...character.stats },
      money: character.money
    };
  }

  describe('Property 9: Selling transforms state correctly', () => {
    /**
     * **Validates: Requirements 5.2**
     * 
     * For any item in inventory, selling it should remove the item from inventory
     * and increase money by exactly the item's sell value.
     */
    it('should remove item from inventory and increase money by sell value', () => {
      // Feature: survival-crafting-game, Property 9: Selling transforms state correctly
      
      fc.assert(
        fc.property(
          itemArbitrary(),
          fc.integer({ min: 0, max: 500 }),
          fc.array(itemArbitrary(), { minLength: 0, maxLength: 5 }),
          (itemToSell, initialMoney, extraItems) => {
            // Create character with the item to sell plus extras
            const character = createCharacterWithItems([itemToSell, ...extraItems], initialMoney);
            
            const initialItemCount = character.inventory.items.length;
            const expectedMoney = initialMoney + itemToSell.sellValue;
            
            // Sell the item
            const result = storeSystem.sellItem(character, itemToSell.id);
            
            expect(result).toBe(true);
            
            // Money should increase by sell value
            expect(character.money).toBe(expectedMoney);
            
            // Item count should decrease by 1
            expect(character.inventory.items.length).toBe(initialItemCount - 1);
            
            // The specific item should be removed (check by counting occurrences)
            const beforeCount = [itemToSell, ...extraItems].filter(i => i.id === itemToSell.id).length;
            const afterCount = character.inventory.items.filter(i => i.id === itemToSell.id).length;
            expect(afterCount).toBe(beforeCount - 1);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve other items when selling one item', () => {
      // Feature: survival-crafting-game, Property 9: Selling transforms state correctly
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.stick, ITEMS.stone, ITEMS.axe),
          fc.array(fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt), { minLength: 1, maxLength: 5 }),
          fc.integer({ min: 0, max: 100 }),
          (itemToSell, otherItems, initialMoney) => {
            const character = createCharacterWithItems([itemToSell, ...otherItems], initialMoney);
            
            const otherItemIds = otherItems.map(i => i.id);
            
            // Sell one item
            const result = storeSystem.sellItem(character, itemToSell.id);
            
            expect(result).toBe(true);
            
            // All other items should still be present
            for (const otherId of otherItemIds) {
              expect(character.inventory.items.some(i => i.id === otherId)).toBe(true);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle selling multiple items sequentially', () => {
      // Feature: survival-crafting-game, Property 9: Selling transforms state correctly
      
      fc.assert(
        fc.property(
          fc.array(fc.constantFrom(ITEMS.stick, ITEMS.stone, ITEMS.axe), { minLength: 2, maxLength: 5 }),
          fc.integer({ min: 0, max: 50 }),
          (itemsToSell, initialMoney) => {
            const character = createCharacterWithItems(itemsToSell, initialMoney);
            
            let expectedMoney = initialMoney;
            let expectedItemCount = itemsToSell.length;
            
            // Sell each item
            for (const item of itemsToSell) {
              const result = storeSystem.sellItem(character, item.id);
              
              expect(result).toBe(true);
              
              expectedMoney += item.sellValue;
              expectedItemCount -= 1;
              
              expect(character.money).toBe(expectedMoney);
              expect(character.inventory.items.length).toBe(expectedItemCount);
            }
            
            // Inventory should be empty
            expect(character.inventory.items.length).toBe(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not modify state when selling non-existent item', () => {
      // Feature: survival-crafting-game, Property 9: Selling transforms state correctly
      
      fc.assert(
        fc.property(
          characterArbitrary(),
          fc.string({ minLength: 1, maxLength: 20 }),
          (character, nonExistentId) => {
            // Ensure the ID doesn't exist in inventory
            fc.pre(!character.inventory.items.some(i => i.id === nonExistentId));
            
            const beforeState = cloneCharacter(character);
            
            // Attempt to sell non-existent item
            const result = storeSystem.sellItem(character, nonExistentId);
            
            expect(result).toBe(false);
            
            // State should be unchanged
            expect(character.money).toBe(beforeState.money);
            expect(character.inventory.items.length).toBe(beforeState.inventory.items.length);
            expect(character.inventory.items.map(i => i.id).sort()).toEqual(
              beforeState.inventory.items.map(i => i.id).sort()
            );
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly handle items with zero sell value', () => {
      // Feature: survival-crafting-game, Property 9: Selling transforms state correctly
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt), // These have 0 sell value
          fc.integer({ min: 10, max: 100 }),
          (item, initialMoney) => {
            const character = createCharacterWithItems([item], initialMoney);
            
            const result = storeSystem.sellItem(character, item.id);
            
            expect(result).toBe(true);
            
            // Money should increase by sell value (which is 0)
            expect(character.money).toBe(initialMoney + item.sellValue);
            
            // Item should be removed
            expect(character.inventory.items.length).toBe(0);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 10: Buying with sufficient funds succeeds', () => {
    /**
     * **Validates: Requirements 5.3**
     * 
     * For any item and character with money >= item cost, purchasing should
     * decrease money by the item's cost and add the item to inventory.
     */
    it('should decrease money by buy value and add item to inventory', () => {
      // Feature: survival-crafting-game, Property 10: Buying with sufficient funds succeeds
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          fc.integer({ min: 0, max: 100 }),
          (itemToBuy, extraMoney) => {
            const initialMoney = itemToBuy.buyValue + extraMoney;
            const character = createCharacterWithItems([], initialMoney);
            
            const expectedMoney = initialMoney - itemToBuy.buyValue;
            
            // Buy the item
            const result = storeSystem.buyItem(character, itemToBuy);
            
            expect(result).toBe(true);
            
            // Money should decrease by buy value
            expect(character.money).toBe(expectedMoney);
            
            // Item should be added to inventory
            expect(character.inventory.items.length).toBe(1);
            expect(character.inventory.items[0].id).toBe(itemToBuy.id);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should work with exact money amount', () => {
      // Feature: survival-crafting-game, Property 10: Buying with sufficient funds succeeds
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          (itemToBuy) => {
            const character = createCharacterWithItems([], itemToBuy.buyValue);
            
            const result = storeSystem.buyItem(character, itemToBuy);
            
            expect(result).toBe(true);
            expect(character.money).toBe(0);
            expect(character.inventory.items.length).toBe(1);
            expect(character.inventory.items[0].id).toBe(itemToBuy.id);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve existing inventory items when buying', () => {
      // Feature: survival-crafting-game, Property 10: Buying with sufficient funds succeeds
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          fc.array(fc.constantFrom(ITEMS.stick, ITEMS.stone, ITEMS.axe), { minLength: 1, maxLength: 5 }),
          fc.integer({ min: 0, max: 100 }),
          (itemToBuy, existingItems, extraMoney) => {
            const initialMoney = itemToBuy.buyValue + extraMoney;
            const character = createCharacterWithItems(existingItems, initialMoney);
            
            const existingItemIds = existingItems.map(i => i.id);
            const initialCount = existingItems.length;
            
            // Buy the item
            const result = storeSystem.buyItem(character, itemToBuy);
            
            expect(result).toBe(true);
            
            // All existing items should still be present
            for (const existingId of existingItemIds) {
              expect(character.inventory.items.some(i => i.id === existingId)).toBe(true);
            }
            
            // Total count should increase by 1
            expect(character.inventory.items.length).toBe(initialCount + 1);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should allow buying multiple items with sufficient funds', () => {
      // Feature: survival-crafting-game, Property 10: Buying with sufficient funds succeeds
      
      fc.assert(
        fc.property(
          fc.array(fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt), { minLength: 2, maxLength: 5 }),
          fc.integer({ min: 0, max: 100 }),
          (itemsToBuy, extraMoney) => {
            const totalCost = itemsToBuy.reduce((sum, item) => sum + item.buyValue, 0);
            const initialMoney = totalCost + extraMoney;
            const character = createCharacterWithItems([], initialMoney, 50);
            
            let expectedMoney = initialMoney;
            let expectedItemCount = 0;
            
            // Buy each item
            for (const item of itemsToBuy) {
              const result = storeSystem.buyItem(character, item);
              
              expect(result).toBe(true);
              
              expectedMoney -= item.buyValue;
              expectedItemCount += 1;
              
              expect(character.money).toBe(expectedMoney);
              expect(character.inventory.items.length).toBe(expectedItemCount);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain inventory capacity constraint when buying', () => {
      // Feature: survival-crafting-game, Property 10: Buying with sufficient funds succeeds
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          fc.integer({ min: 5, max: 20 }),
          fc.integer({ min: 0, max: 500 }),
          (itemToBuy, capacity, money) => {
            const character = createCharacterWithItems([], money, capacity);
            
            // Ensure we have enough money
            fc.pre(money >= itemToBuy.buyValue);
            
            const result = storeSystem.buyItem(character, itemToBuy);
            
            // Inventory should never exceed capacity
            expect(character.inventory.items.length).toBeLessThanOrEqual(capacity);
            
            if (result) {
              expect(character.inventory.items.length).toBeGreaterThan(0);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 11: Buying with insufficient funds preserves state', () => {
    /**
     * **Validates: Requirements 5.4**
     * 
     * For any item and character with money < item cost, attempting to purchase
     * should leave both money and inventory unchanged.
     */
    it('should not modify state when money is insufficient', () => {
      // Feature: survival-crafting-game, Property 11: Buying with insufficient funds preserves state
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          fc.integer({ min: 0, max: 100 }),
          (itemToBuy, insufficientMoney) => {
            // Ensure money is less than buy value
            fc.pre(insufficientMoney < itemToBuy.buyValue);
            
            const character = createCharacterWithItems([], insufficientMoney);
            const beforeState = cloneCharacter(character);
            
            // Attempt to buy with insufficient funds
            const result = storeSystem.buyItem(character, itemToBuy);
            
            expect(result).toBe(false);
            
            // State should be completely unchanged
            expect(character.money).toBe(beforeState.money);
            expect(character.inventory.items.length).toBe(beforeState.inventory.items.length);
            expect(character.inventory.items).toEqual(beforeState.inventory.items);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve existing inventory when purchase fails', () => {
      // Feature: survival-crafting-game, Property 11: Buying with insufficient funds preserves state
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          fc.array(itemArbitrary(), { minLength: 1, maxLength: 10 }),
          fc.integer({ min: 0, max: 100 }),
          (itemToBuy, existingItems, insufficientMoney) => {
            fc.pre(insufficientMoney < itemToBuy.buyValue);
            
            const character = createCharacterWithItems(existingItems, insufficientMoney);
            const beforeItems = character.inventory.items.map(i => i.id).sort();
            
            // Attempt to buy
            const result = storeSystem.buyItem(character, itemToBuy);
            
            expect(result).toBe(false);
            
            // Inventory should be unchanged
            const afterItems = character.inventory.items.map(i => i.id).sort();
            expect(afterItems).toEqual(beforeItems);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not modify state when inventory is full', () => {
      // Feature: survival-crafting-game, Property 11: Buying with insufficient funds preserves state
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          fc.integer({ min: 2, max: 10 }),
          fc.integer({ min: 0, max: 500 }),
          (itemToBuy, capacity, money) => {
            // Ensure we have enough money
            fc.pre(money >= itemToBuy.buyValue);
            
            // Fill inventory to capacity
            const fillerItems = Array(capacity).fill(ITEMS.stick);
            const character = createCharacterWithItems(fillerItems, money, capacity);
            
            const beforeState = cloneCharacter(character);
            
            // Attempt to buy when inventory is full
            const result = storeSystem.buyItem(character, itemToBuy);
            
            expect(result).toBe(false);
            
            // State should be unchanged
            expect(character.money).toBe(beforeState.money);
            expect(character.inventory.items.length).toBe(beforeState.inventory.items.length);
            expect(character.inventory.items.length).toBe(capacity);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve state across multiple failed purchase attempts', () => {
      // Feature: survival-crafting-game, Property 11: Buying with insufficient funds preserves state
      
      fc.assert(
        fc.property(
          fc.array(fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt), { minLength: 2, maxLength: 5 }),
          fc.integer({ min: 0, max: 5 }),
          (itemsToBuy, insufficientMoney) => {
            // Ensure money is insufficient for all items
            fc.pre(itemsToBuy.every(item => insufficientMoney < item.buyValue));
            
            const character = createCharacterWithItems([], insufficientMoney);
            const initialState = cloneCharacter(character);
            
            // Attempt to buy multiple items
            for (const item of itemsToBuy) {
              const result = storeSystem.buyItem(character, item);
              expect(result).toBe(false);
            }
            
            // State should remain unchanged
            expect(character.money).toBe(initialState.money);
            expect(character.inventory.items.length).toBe(initialState.inventory.items.length);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle edge case of zero money correctly', () => {
      // Feature: survival-crafting-game, Property 11: Buying with insufficient funds preserves state
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          (itemToBuy) => {
            const character = createCharacterWithItems([], 0);
            const beforeState = cloneCharacter(character);
            
            // Attempt to buy with zero money
            const result = storeSystem.buyItem(character, itemToBuy);
            
            expect(result).toBe(false);
            
            // State should be unchanged
            expect(character.money).toBe(0);
            expect(character.inventory.items.length).toBe(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should fail correctly when money is one less than required', () => {
      // Feature: survival-crafting-game, Property 11: Buying with insufficient funds preserves state
      
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          (itemToBuy) => {
            // Ensure item has a buy value > 0
            fc.pre(itemToBuy.buyValue > 0);
            
            const character = createCharacterWithItems([], itemToBuy.buyValue - 1);
            const beforeState = cloneCharacter(character);
            
            // Attempt to buy with one less money than needed
            const result = storeSystem.buyItem(character, itemToBuy);
            
            expect(result).toBe(false);
            
            // State should be unchanged
            expect(character.money).toBe(beforeState.money);
            expect(character.inventory.items.length).toBe(0);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Additional Store Properties', () => {
    it('should maintain character stats during transactions', () => {
      fc.assert(
        fc.property(
          characterArbitrary(),
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          (character, item) => {
            const initialStats = { ...character.stats };
            
            // Ensure character can afford the item
            if (character.money >= item.buyValue && character.inventory.items.length < character.inventory.maxCapacity) {
              storeSystem.buyItem(character, item);
            }
            
            // Stats should be unchanged
            expect(character.stats).toEqual(initialStats);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain character position during transactions', () => {
      fc.assert(
        fc.property(
          characterArbitrary(),
          fc.constantFrom(ITEMS.stick, ITEMS.stone, ITEMS.axe),
          (character, item) => {
            const initialPosition = { ...character.position };
            
            // Add item to inventory and sell it
            if (character.inventory.items.length < character.inventory.maxCapacity) {
              character.inventory.items.push(item);
              storeSystem.sellItem(character, item.id);
            }
            
            // Position should be unchanged
            expect(character.position).toEqual(initialPosition);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle buy-sell-buy cycle correctly', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(ITEMS.food, ITEMS.bed, ITEMS.shirt),
          fc.integer({ min: 100, max: 500 }),
          (item, initialMoney) => {
            const character = createCharacterWithItems([], initialMoney);
            
            // Buy item
            const buyResult1 = storeSystem.buyItem(character, item);
            expect(buyResult1).toBe(true);
            
            const moneyAfterBuy = character.money;
            expect(moneyAfterBuy).toBe(initialMoney - item.buyValue);
            
            // Sell item
            const sellResult = storeSystem.sellItem(character, item.id);
            expect(sellResult).toBe(true);
            
            const moneyAfterSell = character.money;
            expect(moneyAfterSell).toBe(moneyAfterBuy + item.sellValue);
            
            // Buy again if we have enough money
            if (moneyAfterSell >= item.buyValue) {
              const buyResult2 = storeSystem.buyItem(character, item);
              expect(buyResult2).toBe(true);
              expect(character.money).toBe(moneyAfterSell - item.buyValue);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
