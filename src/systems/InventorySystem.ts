import { Inventory, Item } from '../types';

/**
 * InventorySystem handles inventory management logic
 * 
 * Responsibilities:
 * - Add items with capacity checking (Requirement 2.1, 3.3)
 * - Remove items by ID (Requirement 2.2)
 * - Query inventory state (Requirement 3.4)
 * - Enforce maximum capacity limits (Requirement 3.3)
 */
export class InventorySystem {
  /**
   * Check if the inventory has space for more items
   * @param inventory - The inventory to check
   * @returns true if there is space, false if at capacity
   */
  hasSpace(inventory: Inventory): boolean {
    return inventory.items.length < inventory.maxCapacity;
  }

  /**
   * Get the current number of items in the inventory
   * @param inventory - The inventory to query
   * @returns The number of items currently in the inventory
   */
  getItemCount(inventory: Inventory): number {
    return inventory.items.length;
  }

  /**
   * Find an item in the inventory by its ID
   * @param inventory - The inventory to search
   * @param itemId - The ID of the item to find
   * @returns The item if found, undefined otherwise
   */
  findItem(inventory: Inventory, itemId: string): Item | undefined {
    return inventory.items.find(item => item.id === itemId);
  }

  /**
   * Add an item to the inventory
   * Checks capacity before adding
   * 
   * @param inventory - The inventory to add to
   * @param item - The item to add
   * @returns true if item was added successfully, false if inventory is full
   */
  addItem(inventory: Inventory, item: Item): boolean {
    // Check if inventory has space
    if (!this.hasSpace(inventory)) {
      return false;
    }

    // Add item to inventory
    inventory.items.push(item);
    return true;
  }

  /**
   * Remove an item from the inventory by its ID
   * Removes the first occurrence of an item with the matching ID
   * 
   * @param inventory - The inventory to remove from
   * @param itemId - The ID of the item to remove
   * @returns true if item was removed, false if item was not found
   */
  removeItem(inventory: Inventory, itemId: string): boolean {
    const index = inventory.items.findIndex(item => item.id === itemId);
    
    if (index === -1) {
      // Item not found
      return false;
    }

    // Remove item from inventory
    inventory.items.splice(index, 1);
    return true;
  }
}
