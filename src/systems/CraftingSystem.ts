import { Inventory, CraftingRecipe, CraftResult } from '../types';
import { ITEMS } from '../config/items';
import { InventorySystem } from './InventorySystem';

/**
 * CraftingSystem handles item crafting logic
 * 
 * Responsibilities:
 * - Match item combinations to recipes (Requirement 4.1)
 * - Validate inventory contains required items (Requirement 4.2)
 * - Execute crafting transactions (Requirement 4.2, 4.3, 4.4)
 * - Provide feedback on crafting attempts (Requirement 4.4)
 */
export class CraftingSystem {
  private inventorySystem: InventorySystem;

  constructor() {
    this.inventorySystem = new InventorySystem();
  }

  /**
   * Find a recipe that matches the given item IDs
   * Recipe matching is order-independent (e.g., [stick, stone] matches [stone, stick])
   * 
   * @param itemIds - Array of item IDs to match against recipes
   * @param recipes - Array of available crafting recipes
   * @returns The matching recipe if found, undefined otherwise
   */
  findRecipe(itemIds: string[], recipes: CraftingRecipe[]): CraftingRecipe | undefined {
    // Sort the input item IDs for order-independent comparison
    const sortedInputs = [...itemIds].sort();

    // Find a recipe where the inputs match (order-independent)
    return recipes.find(recipe => {
      const sortedRecipeInputs = [...recipe.inputs].sort();
      
      // Check if lengths match
      if (sortedInputs.length !== sortedRecipeInputs.length) {
        return false;
      }

      // Check if all items match
      return sortedInputs.every((id, index) => id === sortedRecipeInputs[index]);
    });
  }

  /**
   * Check if the inventory contains all items required by a recipe
   * 
   * @param inventory - The inventory to check
   * @param recipe - The recipe with required items
   * @returns true if all required items are present, false otherwise
   */
  hasRequiredItems(inventory: Inventory, recipe: CraftingRecipe): boolean {
    // Create a copy of inventory items to track what we've counted
    const availableItems = [...inventory.items];

    // Check if we can find each required item
    for (const requiredItemId of recipe.inputs) {
      const index = availableItems.findIndex(item => item.id === requiredItemId);
      
      if (index === -1) {
        // Required item not found
        return false;
      }

      // Remove the found item so we don't count it twice
      availableItems.splice(index, 1);
    }

    return true;
  }

  /**
   * Execute a crafting transaction
   * Validates the recipe exists and inventory has required items
   * On success: removes input items and adds crafted item
   * On failure: leaves inventory unchanged
   * 
   * @param inventory - The inventory to craft from
   * @param itemIds - Array of item IDs to use for crafting
   * @param recipes - Array of available crafting recipes
   * @returns CraftResult indicating success/failure with appropriate message
   */
  craft(inventory: Inventory, itemIds: string[], recipes: CraftingRecipe[]): CraftResult {
    // Find matching recipe
    const recipe = this.findRecipe(itemIds, recipes);
    
    if (!recipe) {
      return {
        success: false,
        message: 'No recipe found',
      };
    }

    // Check if inventory has required items
    if (!this.hasRequiredItems(inventory, recipe)) {
      return {
        success: false,
        message: 'Missing required items',
      };
    }

    // Get the crafted item from the items database
    const craftedItem = ITEMS[recipe.output];
    
    if (!craftedItem) {
      return {
        success: false,
        message: 'Invalid recipe output',
      };
    }

    // Check if inventory has space for the crafted item
    // We need to account for the fact that we'll be removing items first
    const netChange = 1 - recipe.inputs.length;
    const willHaveSpace = inventory.items.length + netChange <= inventory.maxCapacity;
    
    if (!willHaveSpace) {
      return {
        success: false,
        message: 'Inventory full',
      };
    }

    // Execute the crafting transaction
    // Remove input items
    for (const inputItemId of recipe.inputs) {
      this.inventorySystem.removeItem(inventory, inputItemId);
    }

    // Add crafted item
    this.inventorySystem.addItem(inventory, craftedItem);

    return {
      success: true,
      craftedItem,
      message: `Successfully crafted ${craftedItem.name}`,
    };
  }
}
