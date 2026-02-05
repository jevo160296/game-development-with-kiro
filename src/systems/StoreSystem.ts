import { Character, Item, MapTile, Position, TileType } from '../types';
import { InventorySystem } from './InventorySystem';

/**
 * StoreSystem handles buying and selling items at the store
 * 
 * Responsibilities:
 * - Handle buying and selling transactions (Requirements 5.2, 5.3)
 * - Validate money availability (Requirement 5.4)
 * - Check if character is at store location (Requirement 5.1)
 * - Update character money and inventory (Requirements 5.2, 5.3)
 */
export class StoreSystem {
  private inventorySystem: InventorySystem;

  constructor() {
    this.inventorySystem = new InventorySystem();
  }

  /**
   * Check if the character is at a store location
   * @param position - The character's current position
   * @param map - The game map
   * @returns true if character is at a store tile, false otherwise
   */
  isAtStore(position: Position, map: MapTile[][]): boolean {
    // Check if position is within bounds
    if (map.length === 0 || position.y < 0 || position.y >= map.length) {
      return false;
    }
    if (map[0].length === 0 || position.x < 0 || position.x >= map[0].length) {
      return false;
    }

    // Check if the tile at this position is a store
    const tile = map[position.y][position.x];
    return tile.type === TileType.Store;
  }

  /**
   * Check if the character can afford an item
   * @param money - The character's current money
   * @param item - The item to check
   * @returns true if character has enough money, false otherwise
   */
  canAfford(money: number, item: Item): boolean {
    return money >= item.buyValue;
  }

  /**
   * Sell an item from the character's inventory
   * Removes the item from inventory and increases money by the item's sell value
   * 
   * @param character - The character selling the item
   * @param itemId - The ID of the item to sell
   * @returns true if item was sold successfully, false if item not found
   */
  sellItem(character: Character, itemId: string): boolean {
    // Find the item in inventory
    const item = this.inventorySystem.findItem(character.inventory, itemId);
    
    if (!item) {
      // Item not found in inventory
      return false;
    }

    // Remove item from inventory
    const removed = this.inventorySystem.removeItem(character.inventory, itemId);
    
    if (!removed) {
      // Failed to remove item (shouldn't happen if findItem succeeded)
      return false;
    }

    // Increase character's money by the item's sell value
    character.money += item.sellValue;
    
    return true;
  }

  /**
   * Buy an item and add it to the character's inventory
   * Decreases money by the item's cost and adds the item to inventory
   * 
   * @param character - The character buying the item
   * @param item - The item to buy
   * @returns true if item was purchased successfully, false if insufficient funds or inventory full
   */
  buyItem(character: Character, item: Item): boolean {
    // Check if character can afford the item
    if (!this.canAfford(character.money, item)) {
      return false;
    }

    // Check if inventory has space
    if (!this.inventorySystem.hasSpace(character.inventory)) {
      return false;
    }

    // Decrease character's money
    character.money -= item.buyValue;

    // Add item to inventory
    const added = this.inventorySystem.addItem(character.inventory, item);
    
    if (!added) {
      // Failed to add item (shouldn't happen if hasSpace succeeded)
      // Refund the money
      character.money += item.buyValue;
      return false;
    }

    return true;
  }
}
