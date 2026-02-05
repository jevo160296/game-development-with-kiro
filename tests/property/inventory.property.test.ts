import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { InventorySystem } from '../../src/systems/InventorySystem';
import { Inventory, Item, ItemType, MapTile, TileType } from '../../src/types';
import { ITEMS } from '../../src/config/items';

describe('Inventory System Properties', () => {
  let inventorySystem: InventorySystem;

  beforeEach(() => {
    inventorySystem = new InventorySystem();
  });

  /**
   * Helper function to create an arbitrary item
   */
  function itemArbitrary(): fc.Arbitrary<Item> {
    return fc.record({
      id: fc.stringOf(fc.char(), { minLength: 1, maxLength: 20 }),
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
   * Helper function to create a test map with an item at a specific position
   */
  function createMapWithItem(width: number, height: number, itemPos: { x: number; y: number }, item: Item): MapTile[][] {
    const map: MapTile[][] = [];
    
    for (let y = 0; y < height; y++) {
      const row: MapTile[] = [];
      for (let x = 0; x < width; x++) {
        const tile: MapTile = {
          type: TileType.Ground,
          passable: true
        };
        
        // Place item at specified position
        if (x === itemPos.x && y === itemPos.y) {
          tile.item = item;
        }
        
        row.push(tile);
      }
      map.push(row);
    }
    
    return map;
  }

  describe('Property 3: Item collection is atomic', () => {
    /**
     * **Validates: Requirements 2.1, 2.2**
     * 
     * For any character at a position with an item, when the item is collected,
     * it should be removed from the map and added to inventory in a single atomic operation.
     */
    it('should atomically add item to inventory and remove from map', () => {
      // Feature: survival-crafting-game, Property 3: Item collection is atomic
      
      fc.assert(
        fc.property(
          fc.record({
            x: fc.integer({ min: 0, max: 9 }),
            y: fc.integer({ min: 0, max: 9 })
          }),
          itemArbitrary(),
          fc.integer({ min: 1, max: 20 }),
          (position, item, capacity) => {
            // Create inventory with space
            const inventory: Inventory = {
              items: [],
              maxCapacity: capacity
            };
            
            // Create map with item at position
            const map = createMapWithItem(10, 10, position, item);
            
            // Verify item is on map
            expect(map[position.y][position.x].item).toBeDefined();
            expect(map[position.y][position.x].item?.id).toBe(item.id);
            
            // Collect the item
            const itemOnMap = map[position.y][position.x].item;
            if (itemOnMap && inventorySystem.hasSpace(inventory)) {
              const addResult = inventorySystem.addItem(inventory, itemOnMap);
              
              if (addResult) {
                // Remove from map
                map[position.y][position.x].item = undefined;
                
                // Verify atomic operation: item in inventory and not on map
                expect(inventorySystem.findItem(inventory, item.id)).toBeDefined();
                expect(map[position.y][position.x].item).toBeUndefined();
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should not add item to inventory if collection fails', () => {
      // Feature: survival-crafting-game, Property 3: Item collection is atomic
      
      fc.assert(
        fc.property(
          itemArbitrary(),
          fc.integer({ min: 1, max: 10 }),
          (item, capacity) => {
            // Create full inventory
            const inventory: Inventory = {
              items: Array(capacity).fill({ ...ITEMS.stick }),
              maxCapacity: capacity
            };
            
            const initialCount = inventorySystem.getItemCount(inventory);
            
            // Try to add item to full inventory
            const result = inventorySystem.addItem(inventory, item);
            
            // Should fail and inventory should be unchanged
            expect(result).toBe(false);
            expect(inventorySystem.getItemCount(inventory)).toBe(initialCount);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain inventory consistency during collection', () => {
      // Feature: survival-crafting-game, Property 3: Item collection is atomic
      
      fc.assert(
        fc.property(
          fc.array(itemArbitrary(), { minLength: 1, maxLength: 10 }),
          fc.integer({ min: 5, max: 20 }),
          (items, capacity) => {
            const inventory: Inventory = {
              items: [],
              maxCapacity: capacity
            };
            
            let successfulAdds = 0;
            
            for (const item of items) {
              const beforeCount = inventorySystem.getItemCount(inventory);
              const result = inventorySystem.addItem(inventory, item);
              const afterCount = inventorySystem.getItemCount(inventory);
              
              if (result) {
                // If add succeeded, count should increase by 1
                expect(afterCount).toBe(beforeCount + 1);
                successfulAdds++;
              } else {
                // If add failed, count should remain the same
                expect(afterCount).toBe(beforeCount);
              }
            }
            
            // Final count should match successful adds
            expect(inventorySystem.getItemCount(inventory)).toBe(successfulAdds);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 4: Inventory capacity is never exceeded', () => {
    /**
     * **Validates: Requirements 3.3**
     * 
     * For any sequence of inventory operations (add, remove, craft, buy, sell),
     * the inventory size should never exceed the maximum capacity.
     */
    it('should never exceed capacity through add operations', () => {
      // Feature: survival-crafting-game, Property 4: Inventory capacity is never exceeded
      
      fc.assert(
        fc.property(
          fc.array(itemArbitrary(), { minLength: 1, maxLength: 50 }),
          fc.integer({ min: 1, max: 30 }),
          (items, capacity) => {
            const inventory: Inventory = {
              items: [],
              maxCapacity: capacity
            };
            
            // Try to add all items
            for (const item of items) {
              inventorySystem.addItem(inventory, item);
              
              // Invariant: inventory size should never exceed capacity
              expect(inventorySystem.getItemCount(inventory)).toBeLessThanOrEqual(capacity);
              expect(inventory.items.length).toBeLessThanOrEqual(capacity);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain capacity constraint through add and remove operations', () => {
      // Feature: survival-crafting-game, Property 4: Inventory capacity is never exceeded
      
      // Define operation types
      type Operation = { type: 'add'; item: Item } | { type: 'remove'; itemId: string };
      
      const operationArbitrary = fc.oneof(
        fc.record({ type: fc.constant('add' as const), item: itemArbitrary() }),
        fc.record({ type: fc.constant('remove' as const), itemId: fc.string({ minLength: 1, maxLength: 20 }) })
      );
      
      fc.assert(
        fc.property(
          fc.array(operationArbitrary, { minLength: 1, maxLength: 30 }),
          fc.integer({ min: 1, max: 20 }),
          (operations, capacity) => {
            const inventory: Inventory = {
              items: [],
              maxCapacity: capacity
            };
            
            for (const op of operations) {
              if (op.type === 'add') {
                inventorySystem.addItem(inventory, op.item);
              } else {
                inventorySystem.removeItem(inventory, op.itemId);
              }
              
              // Invariant: capacity is never exceeded
              expect(inventorySystem.getItemCount(inventory)).toBeLessThanOrEqual(capacity);
              expect(inventorySystem.getItemCount(inventory)).toBeGreaterThanOrEqual(0);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should respect capacity when inventory is partially filled', () => {
      // Feature: survival-crafting-game, Property 4: Inventory capacity is never exceeded
      
      fc.assert(
        fc.property(
          inventoryArbitrary(),
          fc.array(itemArbitrary(), { minLength: 1, maxLength: 20 }),
          (inventory, newItems) => {
            const capacity = inventory.maxCapacity;
            const initialCount = inventorySystem.getItemCount(inventory);
            
            // Try to add new items
            for (const item of newItems) {
              inventorySystem.addItem(inventory, item);
              
              // Invariant: never exceed capacity
              expect(inventorySystem.getItemCount(inventory)).toBeLessThanOrEqual(capacity);
            }
            
            // Verify we added at most (capacity - initialCount) items
            const finalCount = inventorySystem.getItemCount(inventory);
            expect(finalCount).toBeLessThanOrEqual(capacity);
            expect(finalCount).toBeGreaterThanOrEqual(initialCount);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should correctly report hasSpace based on capacity', () => {
      // Feature: survival-crafting-game, Property 4: Inventory capacity is never exceeded
      
      fc.assert(
        fc.property(
          inventoryArbitrary(),
          (inventory) => {
            const hasSpace = inventorySystem.hasSpace(inventory);
            const currentCount = inventorySystem.getItemCount(inventory);
            const capacity = inventory.maxCapacity;
            
            // hasSpace should be true iff current count < capacity
            if (currentCount < capacity) {
              expect(hasSpace).toBe(true);
            } else {
              expect(hasSpace).toBe(false);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should prevent adding when at capacity', () => {
      // Feature: survival-crafting-game, Property 4: Inventory capacity is never exceeded
      
      fc.assert(
        fc.property(
          fc.integer({ min: 1, max: 20 }),
          itemArbitrary(),
          (capacity, newItem) => {
            // Create inventory at capacity
            const inventory: Inventory = {
              items: Array(capacity).fill({ ...ITEMS.stick }),
              maxCapacity: capacity
            };
            
            expect(inventorySystem.hasSpace(inventory)).toBe(false);
            
            // Try to add item
            const result = inventorySystem.addItem(inventory, newItem);
            
            // Should fail
            expect(result).toBe(false);
            
            // Capacity still not exceeded
            expect(inventorySystem.getItemCount(inventory)).toBe(capacity);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Additional Inventory Properties', () => {
    it('should maintain item identity through add and find operations', () => {
      // Items added should be retrievable with same properties
      
      fc.assert(
        fc.property(
          itemArbitrary(),
          fc.integer({ min: 1, max: 20 }),
          (item, capacity) => {
            const inventory: Inventory = {
              items: [],
              maxCapacity: capacity
            };
            
            const addResult = inventorySystem.addItem(inventory, item);
            
            if (addResult) {
              const foundItem = inventorySystem.findItem(inventory, item.id);
              
              expect(foundItem).toBeDefined();
              expect(foundItem?.id).toBe(item.id);
              expect(foundItem?.name).toBe(item.name);
              expect(foundItem?.type).toBe(item.type);
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should maintain correct count after remove operations', () => {
      // Removing items should decrease count correctly
      
      fc.assert(
        fc.property(
          fc.array(itemArbitrary(), { minLength: 1, maxLength: 10 }),
          fc.integer({ min: 10, max: 20 }),
          (items, capacity) => {
            const inventory: Inventory = {
              items: [],
              maxCapacity: capacity
            };
            
            // Add all items
            const addedItems: Item[] = [];
            for (const item of items) {
              if (inventorySystem.addItem(inventory, item)) {
                addedItems.push(item);
              }
            }
            
            const countAfterAdding = inventorySystem.getItemCount(inventory);
            expect(countAfterAdding).toBe(addedItems.length);
            
            // Remove some items
            let removedCount = 0;
            for (const item of addedItems) {
              if (inventorySystem.removeItem(inventory, item.id)) {
                removedCount++;
              }
            }
            
            const finalCount = inventorySystem.getItemCount(inventory);
            expect(finalCount).toBe(countAfterAdding - removedCount);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should be idempotent for remove operations on non-existent items', () => {
      // Removing non-existent items should not change inventory
      
      fc.assert(
        fc.property(
          inventoryArbitrary(),
          fc.string({ minLength: 1, maxLength: 20 }),
          (inventory, nonExistentId) => {
            // Ensure the ID doesn't exist
            const exists = inventorySystem.findItem(inventory, nonExistentId);
            
            if (!exists) {
              const beforeCount = inventorySystem.getItemCount(inventory);
              const beforeItems = [...inventory.items];
              
              const result = inventorySystem.removeItem(inventory, nonExistentId);
              
              expect(result).toBe(false);
              expect(inventorySystem.getItemCount(inventory)).toBe(beforeCount);
              expect(inventory.items).toEqual(beforeItems);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
