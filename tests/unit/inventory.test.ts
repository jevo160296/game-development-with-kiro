import { describe, it, expect, beforeEach } from 'vitest';
import { InventorySystem } from '../../src/systems/InventorySystem';
import { Inventory, Item, ItemType } from '../../src/types';

describe('InventorySystem', () => {
  let inventorySystem: InventorySystem;
  let testInventory: Inventory;
  let testItems: Item[];

  beforeEach(() => {
    inventorySystem = new InventorySystem();
    
    // Create test items
    testItems = [
      {
        id: 'stick',
        name: 'Stick',
        type: ItemType.Collectible,
        sellValue: 5,
        buyValue: 0
      },
      {
        id: 'stone',
        name: 'Stone',
        type: ItemType.Collectible,
        sellValue: 5,
        buyValue: 0
      },
      {
        id: 'axe',
        name: 'Axe',
        type: ItemType.Crafted,
        sellValue: 20,
        buyValue: 0
      },
      {
        id: 'food',
        name: 'Food',
        type: ItemType.Food,
        sellValue: 0,
        buyValue: 10,
        statEffect: { hunger: 30 }
      }
    ];

    // Create empty inventory with capacity of 10
    testInventory = {
      items: [],
      maxCapacity: 10
    };
  });

  describe('hasSpace', () => {
    it('should return true for empty inventory', () => {
      expect(inventorySystem.hasSpace(testInventory)).toBe(true);
    });

    it('should return true when inventory has items but not at capacity', () => {
      testInventory.items = [testItems[0], testItems[1]];
      expect(inventorySystem.hasSpace(testInventory)).toBe(true);
    });

    it('should return false when inventory is at capacity', () => {
      // Fill inventory to capacity
      testInventory.items = Array(10).fill(testItems[0]);
      expect(inventorySystem.hasSpace(testInventory)).toBe(false);
    });

    it('should return true when inventory is one below capacity', () => {
      testInventory.items = Array(9).fill(testItems[0]);
      expect(inventorySystem.hasSpace(testInventory)).toBe(true);
    });

    it('should work with different capacity values', () => {
      const smallInventory: Inventory = {
        items: [],
        maxCapacity: 3
      };
      
      expect(inventorySystem.hasSpace(smallInventory)).toBe(true);
      
      smallInventory.items = [testItems[0], testItems[1], testItems[2]];
      expect(inventorySystem.hasSpace(smallInventory)).toBe(false);
    });
  });

  describe('getItemCount', () => {
    it('should return 0 for empty inventory', () => {
      expect(inventorySystem.getItemCount(testInventory)).toBe(0);
    });

    it('should return correct count for inventory with items', () => {
      testInventory.items = [testItems[0]];
      expect(inventorySystem.getItemCount(testInventory)).toBe(1);

      testInventory.items = [testItems[0], testItems[1]];
      expect(inventorySystem.getItemCount(testInventory)).toBe(2);

      testInventory.items = [testItems[0], testItems[1], testItems[2]];
      expect(inventorySystem.getItemCount(testInventory)).toBe(3);
    });

    it('should return correct count when at capacity', () => {
      testInventory.items = Array(10).fill(testItems[0]);
      expect(inventorySystem.getItemCount(testInventory)).toBe(10);
    });
  });

  describe('findItem', () => {
    it('should return undefined for empty inventory', () => {
      expect(inventorySystem.findItem(testInventory, 'stick')).toBeUndefined();
    });

    it('should find item by ID when it exists', () => {
      testInventory.items = [testItems[0], testItems[1], testItems[2]];
      
      const found = inventorySystem.findItem(testInventory, 'stone');
      expect(found).toBeDefined();
      expect(found?.id).toBe('stone');
      expect(found?.name).toBe('Stone');
    });

    it('should return undefined when item does not exist', () => {
      testInventory.items = [testItems[0], testItems[1]];
      
      expect(inventorySystem.findItem(testInventory, 'axe')).toBeUndefined();
      expect(inventorySystem.findItem(testInventory, 'nonexistent')).toBeUndefined();
    });

    it('should find first occurrence when multiple items with same ID exist', () => {
      const stick1 = { ...testItems[0] };
      const stick2 = { ...testItems[0] };
      testInventory.items = [stick1, testItems[1], stick2];
      
      const found = inventorySystem.findItem(testInventory, 'stick');
      expect(found).toBe(stick1); // Should be the first one
    });

    it('should handle all item types', () => {
      testInventory.items = testItems;
      
      expect(inventorySystem.findItem(testInventory, 'stick')).toBeDefined();
      expect(inventorySystem.findItem(testInventory, 'stone')).toBeDefined();
      expect(inventorySystem.findItem(testInventory, 'axe')).toBeDefined();
      expect(inventorySystem.findItem(testInventory, 'food')).toBeDefined();
    });
  });

  describe('addItem', () => {
    it('should add item to empty inventory', () => {
      const result = inventorySystem.addItem(testInventory, testItems[0]);
      
      expect(result).toBe(true);
      expect(testInventory.items.length).toBe(1);
      expect(testInventory.items[0]).toBe(testItems[0]);
    });

    it('should add multiple items to inventory', () => {
      expect(inventorySystem.addItem(testInventory, testItems[0])).toBe(true);
      expect(inventorySystem.addItem(testInventory, testItems[1])).toBe(true);
      expect(inventorySystem.addItem(testInventory, testItems[2])).toBe(true);
      
      expect(testInventory.items.length).toBe(3);
      expect(testInventory.items[0]).toBe(testItems[0]);
      expect(testInventory.items[1]).toBe(testItems[1]);
      expect(testInventory.items[2]).toBe(testItems[2]);
    });

    it('should return false when inventory is at capacity', () => {
      // Fill inventory to capacity
      testInventory.items = Array(10).fill(testItems[0]);
      
      const result = inventorySystem.addItem(testInventory, testItems[1]);
      
      expect(result).toBe(false);
      expect(testInventory.items.length).toBe(10); // Should remain unchanged
    });

    it('should add item when inventory is one below capacity', () => {
      testInventory.items = Array(9).fill(testItems[0]);
      
      const result = inventorySystem.addItem(testInventory, testItems[1]);
      
      expect(result).toBe(true);
      expect(testInventory.items.length).toBe(10);
    });

    it('should not add item when trying to exceed capacity', () => {
      testInventory.items = Array(10).fill(testItems[0]);
      const initialLength = testInventory.items.length;
      
      const result = inventorySystem.addItem(testInventory, testItems[1]);
      
      expect(result).toBe(false);
      expect(testInventory.items.length).toBe(initialLength);
    });

    it('should allow adding duplicate items', () => {
      expect(inventorySystem.addItem(testInventory, testItems[0])).toBe(true);
      expect(inventorySystem.addItem(testInventory, testItems[0])).toBe(true);
      
      expect(testInventory.items.length).toBe(2);
      expect(testInventory.items[0].id).toBe('stick');
      expect(testInventory.items[1].id).toBe('stick');
    });

    it('should work with different item types', () => {
      expect(inventorySystem.addItem(testInventory, testItems[0])).toBe(true); // Collectible
      expect(inventorySystem.addItem(testInventory, testItems[2])).toBe(true); // Crafted
      expect(inventorySystem.addItem(testInventory, testItems[3])).toBe(true); // Food
      
      expect(testInventory.items.length).toBe(3);
    });
  });

  describe('removeItem', () => {
    it('should return false for empty inventory', () => {
      const result = inventorySystem.removeItem(testInventory, 'stick');
      
      expect(result).toBe(false);
      expect(testInventory.items.length).toBe(0);
    });

    it('should remove item by ID when it exists', () => {
      testInventory.items = [testItems[0], testItems[1], testItems[2]];
      
      const result = inventorySystem.removeItem(testInventory, 'stone');
      
      expect(result).toBe(true);
      expect(testInventory.items.length).toBe(2);
      expect(testInventory.items.find(item => item.id === 'stone')).toBeUndefined();
      expect(testInventory.items[0].id).toBe('stick');
      expect(testInventory.items[1].id).toBe('axe');
    });

    it('should return false when item does not exist', () => {
      testInventory.items = [testItems[0], testItems[1]];
      
      const result = inventorySystem.removeItem(testInventory, 'axe');
      
      expect(result).toBe(false);
      expect(testInventory.items.length).toBe(2); // Should remain unchanged
    });

    it('should remove only first occurrence when multiple items with same ID exist', () => {
      const stick1 = { ...testItems[0] };
      const stick2 = { ...testItems[0] };
      testInventory.items = [stick1, testItems[1], stick2];
      
      const result = inventorySystem.removeItem(testInventory, 'stick');
      
      expect(result).toBe(true);
      expect(testInventory.items.length).toBe(2);
      expect(testInventory.items[0].id).toBe('stone');
      expect(testInventory.items[1].id).toBe('stick'); // Second stick remains
    });

    it('should remove item from beginning of inventory', () => {
      testInventory.items = [testItems[0], testItems[1], testItems[2]];
      
      inventorySystem.removeItem(testInventory, 'stick');
      
      expect(testInventory.items.length).toBe(2);
      expect(testInventory.items[0].id).toBe('stone');
      expect(testInventory.items[1].id).toBe('axe');
    });

    it('should remove item from end of inventory', () => {
      testInventory.items = [testItems[0], testItems[1], testItems[2]];
      
      inventorySystem.removeItem(testInventory, 'axe');
      
      expect(testInventory.items.length).toBe(2);
      expect(testInventory.items[0].id).toBe('stick');
      expect(testInventory.items[1].id).toBe('stone');
    });

    it('should handle removing last item in inventory', () => {
      testInventory.items = [testItems[0]];
      
      const result = inventorySystem.removeItem(testInventory, 'stick');
      
      expect(result).toBe(true);
      expect(testInventory.items.length).toBe(0);
    });

    it('should return false for non-existent item ID', () => {
      testInventory.items = [testItems[0], testItems[1]];
      
      const result = inventorySystem.removeItem(testInventory, 'nonexistent');
      
      expect(result).toBe(false);
      expect(testInventory.items.length).toBe(2);
    });
  });

  describe('integration scenarios', () => {
    it('should handle add and remove operations in sequence', () => {
      // Add items
      inventorySystem.addItem(testInventory, testItems[0]);
      inventorySystem.addItem(testInventory, testItems[1]);
      inventorySystem.addItem(testInventory, testItems[2]);
      expect(testInventory.items.length).toBe(3);
      
      // Remove an item
      inventorySystem.removeItem(testInventory, 'stone');
      expect(testInventory.items.length).toBe(2);
      
      // Add another item
      inventorySystem.addItem(testInventory, testItems[3]);
      expect(testInventory.items.length).toBe(3);
      
      // Verify final state
      expect(inventorySystem.findItem(testInventory, 'stick')).toBeDefined();
      expect(inventorySystem.findItem(testInventory, 'stone')).toBeUndefined();
      expect(inventorySystem.findItem(testInventory, 'axe')).toBeDefined();
      expect(inventorySystem.findItem(testInventory, 'food')).toBeDefined();
    });

    it('should correctly track capacity during operations', () => {
      const smallInventory: Inventory = {
        items: [],
        maxCapacity: 3
      };
      
      // Fill to capacity
      expect(inventorySystem.addItem(smallInventory, testItems[0])).toBe(true);
      expect(inventorySystem.addItem(smallInventory, testItems[1])).toBe(true);
      expect(inventorySystem.addItem(smallInventory, testItems[2])).toBe(true);
      expect(inventorySystem.hasSpace(smallInventory)).toBe(false);
      
      // Try to add when full
      expect(inventorySystem.addItem(smallInventory, testItems[3])).toBe(false);
      
      // Remove one item
      inventorySystem.removeItem(smallInventory, 'stone');
      expect(inventorySystem.hasSpace(smallInventory)).toBe(true);
      
      // Now can add again
      expect(inventorySystem.addItem(smallInventory, testItems[3])).toBe(true);
      expect(inventorySystem.hasSpace(smallInventory)).toBe(false);
    });

    it('should maintain correct item count through operations', () => {
      expect(inventorySystem.getItemCount(testInventory)).toBe(0);
      
      inventorySystem.addItem(testInventory, testItems[0]);
      expect(inventorySystem.getItemCount(testInventory)).toBe(1);
      
      inventorySystem.addItem(testInventory, testItems[1]);
      inventorySystem.addItem(testInventory, testItems[2]);
      expect(inventorySystem.getItemCount(testInventory)).toBe(3);
      
      inventorySystem.removeItem(testInventory, 'stick');
      expect(inventorySystem.getItemCount(testInventory)).toBe(2);
      
      inventorySystem.removeItem(testInventory, 'stone');
      inventorySystem.removeItem(testInventory, 'axe');
      expect(inventorySystem.getItemCount(testInventory)).toBe(0);
    });
  });

  describe('edge cases', () => {
    it('should handle inventory with capacity of 1', () => {
      const tinyInventory: Inventory = {
        items: [],
        maxCapacity: 1
      };
      
      expect(inventorySystem.hasSpace(tinyInventory)).toBe(true);
      expect(inventorySystem.addItem(tinyInventory, testItems[0])).toBe(true);
      expect(inventorySystem.hasSpace(tinyInventory)).toBe(false);
      expect(inventorySystem.addItem(tinyInventory, testItems[1])).toBe(false);
    });

    it('should handle inventory with capacity of 0', () => {
      const noCapacityInventory: Inventory = {
        items: [],
        maxCapacity: 0
      };
      
      expect(inventorySystem.hasSpace(noCapacityInventory)).toBe(false);
      expect(inventorySystem.addItem(noCapacityInventory, testItems[0])).toBe(false);
    });

    it('should handle large inventory capacity', () => {
      const largeInventory: Inventory = {
        items: [],
        maxCapacity: 100
      };
      
      // Add many items
      for (let i = 0; i < 50; i++) {
        expect(inventorySystem.addItem(largeInventory, testItems[0])).toBe(true);
      }
      
      expect(inventorySystem.getItemCount(largeInventory)).toBe(50);
      expect(inventorySystem.hasSpace(largeInventory)).toBe(true);
    });

    it('should handle items with special characters in ID', () => {
      const specialItem: Item = {
        id: 'item-with-dashes_and_underscores',
        name: 'Special Item',
        type: ItemType.Collectible,
        sellValue: 10,
        buyValue: 5
      };
      
      inventorySystem.addItem(testInventory, specialItem);
      expect(inventorySystem.findItem(testInventory, 'item-with-dashes_and_underscores')).toBeDefined();
      expect(inventorySystem.removeItem(testInventory, 'item-with-dashes_and_underscores')).toBe(true);
    });
  });
});
