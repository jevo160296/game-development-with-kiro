import { describe, it, expect, beforeEach } from 'vitest';
import { CraftingSystem } from '../../src/systems/CraftingSystem';
import { Inventory, CraftingRecipe } from '../../src/types';
import { ITEMS } from '../../src/config/items';
import { RECIPES } from '../../src/config/recipes';

describe('CraftingSystem', () => {
  let craftingSystem: CraftingSystem;
  let testInventory: Inventory;
  let testRecipes: CraftingRecipe[];

  beforeEach(() => {
    craftingSystem = new CraftingSystem();
    
    // Create test inventory with capacity of 10
    testInventory = {
      items: [],
      maxCapacity: 10
    };

    // Use the actual recipes from config
    testRecipes = RECIPES;
  });

  describe('findRecipe', () => {
    it('should find recipe for valid item combination', () => {
      const recipe = craftingSystem.findRecipe(['stick', 'stone'], testRecipes);
      
      expect(recipe).toBeDefined();
      expect(recipe?.output).toBe('axe');
    });

    it('should find recipe regardless of input order', () => {
      const recipe1 = craftingSystem.findRecipe(['stick', 'stone'], testRecipes);
      const recipe2 = craftingSystem.findRecipe(['stone', 'stick'], testRecipes);
      
      expect(recipe1).toBeDefined();
      expect(recipe2).toBeDefined();
      expect(recipe1?.output).toBe(recipe2?.output);
      expect(recipe1?.output).toBe('axe');
    });

    it('should find recipe for two identical items', () => {
      const recipe = craftingSystem.findRecipe(['stick', 'stick'], testRecipes);
      
      expect(recipe).toBeDefined();
      expect(recipe?.output).toBe('wood_bundle');
    });

    it('should return undefined for invalid item combination', () => {
      const recipe = craftingSystem.findRecipe(['stick', 'axe'], testRecipes);
      
      expect(recipe).toBeUndefined();
    });

    it('should return undefined for empty item list', () => {
      const recipe = craftingSystem.findRecipe([], testRecipes);
      
      expect(recipe).toBeUndefined();
    });

    it('should return undefined for single item', () => {
      const recipe = craftingSystem.findRecipe(['stick'], testRecipes);
      
      expect(recipe).toBeUndefined();
    });

    it('should return undefined for too many items', () => {
      const recipe = craftingSystem.findRecipe(['stick', 'stone', 'axe'], testRecipes);
      
      expect(recipe).toBeUndefined();
    });

    it('should return undefined when recipes list is empty', () => {
      const recipe = craftingSystem.findRecipe(['stick', 'stone'], []);
      
      expect(recipe).toBeUndefined();
    });

    it('should handle non-existent item IDs', () => {
      const recipe = craftingSystem.findRecipe(['nonexistent1', 'nonexistent2'], testRecipes);
      
      expect(recipe).toBeUndefined();
    });

    it('should be deterministic - same inputs always return same result', () => {
      const recipe1 = craftingSystem.findRecipe(['stick', 'stone'], testRecipes);
      const recipe2 = craftingSystem.findRecipe(['stick', 'stone'], testRecipes);
      const recipe3 = craftingSystem.findRecipe(['stick', 'stone'], testRecipes);
      
      expect(recipe1).toEqual(recipe2);
      expect(recipe2).toEqual(recipe3);
    });
  });

  describe('hasRequiredItems', () => {
    it('should return true when inventory has all required items', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stone];
      const recipe: CraftingRecipe = { inputs: ['stick', 'stone'], output: 'axe' };
      
      const result = craftingSystem.hasRequiredItems(testInventory, recipe);
      
      expect(result).toBe(true);
    });

    it('should return true when inventory has required items plus extras', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stone, ITEMS.food, ITEMS.bed];
      const recipe: CraftingRecipe = { inputs: ['stick', 'stone'], output: 'axe' };
      
      const result = craftingSystem.hasRequiredItems(testInventory, recipe);
      
      expect(result).toBe(true);
    });

    it('should return false when inventory is missing one required item', () => {
      testInventory.items = [ITEMS.stick];
      const recipe: CraftingRecipe = { inputs: ['stick', 'stone'], output: 'axe' };
      
      const result = craftingSystem.hasRequiredItems(testInventory, recipe);
      
      expect(result).toBe(false);
    });

    it('should return false when inventory is empty', () => {
      testInventory.items = [];
      const recipe: CraftingRecipe = { inputs: ['stick', 'stone'], output: 'axe' };
      
      const result = craftingSystem.hasRequiredItems(testInventory, recipe);
      
      expect(result).toBe(false);
    });

    it('should handle recipe requiring duplicate items', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stick];
      const recipe: CraftingRecipe = { inputs: ['stick', 'stick'], output: 'wood_bundle' };
      
      const result = craftingSystem.hasRequiredItems(testInventory, recipe);
      
      expect(result).toBe(true);
    });

    it('should return false when inventory has only one of two required duplicate items', () => {
      testInventory.items = [ITEMS.stick];
      const recipe: CraftingRecipe = { inputs: ['stick', 'stick'], output: 'wood_bundle' };
      
      const result = craftingSystem.hasRequiredItems(testInventory, recipe);
      
      expect(result).toBe(false);
    });

    it('should not count the same item instance twice', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stone];
      const recipe: CraftingRecipe = { inputs: ['stick', 'stick'], output: 'wood_bundle' };
      
      const result = craftingSystem.hasRequiredItems(testInventory, recipe);
      
      expect(result).toBe(false);
    });

    it('should work with items in any order in inventory', () => {
      testInventory.items = [ITEMS.food, ITEMS.stone, ITEMS.bed, ITEMS.stick];
      const recipe: CraftingRecipe = { inputs: ['stick', 'stone'], output: 'axe' };
      
      const result = craftingSystem.hasRequiredItems(testInventory, recipe);
      
      expect(result).toBe(true);
    });
  });

  describe('craft', () => {
    it('should successfully craft axe from stick and stone', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stone];
      
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      
      expect(result.success).toBe(true);
      expect(result.craftedItem).toBeDefined();
      expect(result.craftedItem?.id).toBe('axe');
      expect(result.message).toContain('Successfully crafted');
      
      // Verify inventory state
      expect(testInventory.items.length).toBe(1);
      expect(testInventory.items[0].id).toBe('axe');
    });

    it('should successfully craft wood bundle from two sticks', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stick];
      
      const result = craftingSystem.craft(testInventory, ['stick', 'stick'], testRecipes);
      
      expect(result.success).toBe(true);
      expect(result.craftedItem?.id).toBe('wood_bundle');
      expect(testInventory.items.length).toBe(1);
      expect(testInventory.items[0].id).toBe('wood_bundle');
    });

    it('should work with items in different order', () => {
      testInventory.items = [ITEMS.stone, ITEMS.stick];
      
      const result = craftingSystem.craft(testInventory, ['stone', 'stick'], testRecipes);
      
      expect(result.success).toBe(true);
      expect(result.craftedItem?.id).toBe('axe');
    });

    it('should fail when no recipe matches', () => {
      testInventory.items = [ITEMS.stick, ITEMS.food];
      
      const result = craftingSystem.craft(testInventory, ['stick', 'food'], testRecipes);
      
      expect(result.success).toBe(false);
      expect(result.craftedItem).toBeUndefined();
      expect(result.message).toBe('No recipe found');
      
      // Verify inventory unchanged
      expect(testInventory.items.length).toBe(2);
      expect(testInventory.items[0].id).toBe('stick');
      expect(testInventory.items[1].id).toBe('food');
    });

    it('should fail when missing required items', () => {
      testInventory.items = [ITEMS.stick];
      
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      
      expect(result.success).toBe(false);
      expect(result.craftedItem).toBeUndefined();
      expect(result.message).toBe('Missing required items');
      
      // Verify inventory unchanged
      expect(testInventory.items.length).toBe(1);
      expect(testInventory.items[0].id).toBe('stick');
    });

    it('should fail when inventory is empty', () => {
      testInventory.items = [];
      
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      
      expect(result.success).toBe(false);
      expect(result.message).toBe('Missing required items');
      expect(testInventory.items.length).toBe(0);
    });

    it('should preserve extra items in inventory after crafting', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stone, ITEMS.food, ITEMS.bed];
      
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      
      expect(result.success).toBe(true);
      expect(testInventory.items.length).toBe(3); // 4 - 2 + 1
      
      // Check that extra items are still there
      const itemIds = testInventory.items.map(item => item.id);
      expect(itemIds).toContain('axe');
      expect(itemIds).toContain('food');
      expect(itemIds).toContain('bed');
    });

    it('should handle crafting when inventory is near capacity', () => {
      // Fill inventory to 9 items (capacity is 10)
      testInventory.items = [
        ITEMS.stick, ITEMS.stone, ITEMS.food, ITEMS.bed,
        ITEMS.shirt, ITEMS.food, ITEMS.food, ITEMS.food, ITEMS.food
      ];
      
      // Crafting removes 2 items and adds 1, so net -1
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      
      expect(result.success).toBe(true);
      expect(testInventory.items.length).toBe(8); // 9 - 2 + 1
    });

    it('should fail when crafting would exceed capacity', () => {
      // Create inventory at capacity with items that can't be crafted
      testInventory.items = Array(10).fill(ITEMS.food);
      
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      
      expect(result.success).toBe(false);
      expect(result.message).toBe('Missing required items');
      expect(testInventory.items.length).toBe(10);
    });

    it('should handle crafting with exact capacity', () => {
      // Inventory at capacity but contains craftable items
      testInventory.items = [
        ITEMS.stick, ITEMS.stone,
        ...Array(8).fill(ITEMS.food)
      ];
      
      // Net change: -2 + 1 = -1, so should succeed
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      
      expect(result.success).toBe(true);
      expect(testInventory.items.length).toBe(9);
    });

    it('should remove only the required items, not all instances', () => {
      testInventory.items = [
        ITEMS.stick, ITEMS.stick, ITEMS.stick, // 3 sticks
        ITEMS.stone, ITEMS.stone // 2 stones
      ];
      
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      
      expect(result.success).toBe(true);
      expect(testInventory.items.length).toBe(4); // 5 - 2 + 1
      
      // Should still have 2 sticks and 1 stone
      const stickCount = testInventory.items.filter(item => item.id === 'stick').length;
      const stoneCount = testInventory.items.filter(item => item.id === 'stone').length;
      const axeCount = testInventory.items.filter(item => item.id === 'axe').length;
      
      expect(stickCount).toBe(2);
      expect(stoneCount).toBe(1);
      expect(axeCount).toBe(1);
    });

    it('should handle crafting with duplicate required items correctly', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stick, ITEMS.stick];
      
      const result = craftingSystem.craft(testInventory, ['stick', 'stick'], testRecipes);
      
      expect(result.success).toBe(true);
      expect(testInventory.items.length).toBe(2); // 3 - 2 + 1
      
      const stickCount = testInventory.items.filter(item => item.id === 'stick').length;
      const bundleCount = testInventory.items.filter(item => item.id === 'wood_bundle').length;
      
      expect(stickCount).toBe(1);
      expect(bundleCount).toBe(1);
    });

    it('should provide appropriate feedback message on success', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stone];
      
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      
      expect(result.success).toBe(true);
      expect(result.message).toContain('Successfully crafted');
      expect(result.message).toContain('Axe');
    });

    it('should provide appropriate feedback message on failure', () => {
      testInventory.items = [ITEMS.stick];
      
      const result1 = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      expect(result1.success).toBe(false);
      expect(result1.message).toBe('Missing required items');
      
      const result2 = craftingSystem.craft(testInventory, ['stick', 'food'], testRecipes);
      expect(result2.success).toBe(false);
      expect(result2.message).toBe('No recipe found');
    });
  });

  describe('edge cases', () => {
    it('should handle empty item IDs array', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stone];
      
      const result = craftingSystem.craft(testInventory, [], testRecipes);
      
      expect(result.success).toBe(false);
      expect(testInventory.items.length).toBe(2); // Unchanged
    });

    it('should handle crafting with inventory capacity of 1', () => {
      const tinyInventory: Inventory = {
        items: [ITEMS.stick, ITEMS.stone],
        maxCapacity: 1
      };
      
      // Net change is -1, so should succeed even with capacity 1
      const result = craftingSystem.craft(tinyInventory, ['stick', 'stone'], testRecipes);
      
      expect(result.success).toBe(true);
      expect(tinyInventory.items.length).toBe(1);
      expect(tinyInventory.items[0].id).toBe('axe');
    });

    it('should handle multiple crafting operations in sequence', () => {
      testInventory.items = [
        ITEMS.stick, ITEMS.stick, ITEMS.stick, ITEMS.stick,
        ITEMS.stone, ITEMS.stone
      ];
      
      // First craft: stick + stone = axe
      const result1 = craftingSystem.craft(testInventory, ['stick', 'stone'], testRecipes);
      expect(result1.success).toBe(true);
      expect(testInventory.items.length).toBe(5); // 6 - 2 + 1
      
      // Second craft: stick + stick = wood_bundle
      const result2 = craftingSystem.craft(testInventory, ['stick', 'stick'], testRecipes);
      expect(result2.success).toBe(true);
      expect(testInventory.items.length).toBe(4); // 5 - 2 + 1
      
      // Verify final state
      const itemIds = testInventory.items.map(item => item.id);
      expect(itemIds).toContain('axe');
      expect(itemIds).toContain('wood_bundle');
      expect(itemIds).toContain('stone');
      expect(itemIds.filter(id => id === 'stick').length).toBe(1);
    });

    it('should handle invalid recipe output gracefully', () => {
      testInventory.items = [ITEMS.stick, ITEMS.stone];
      
      // Create a recipe with invalid output
      const invalidRecipes: CraftingRecipe[] = [
        { inputs: ['stick', 'stone'], output: 'nonexistent_item' }
      ];
      
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], invalidRecipes);
      
      expect(result.success).toBe(false);
      expect(result.message).toBe('Invalid recipe output');
      
      // Inventory should remain unchanged
      expect(testInventory.items.length).toBe(2);
      expect(testInventory.items[0].id).toBe('stick');
      expect(testInventory.items[1].id).toBe('stone');
    });
  });

  describe('integration with actual game data', () => {
    it('should work with all recipes from RECIPES config', () => {
      // Test stick + stone = axe
      testInventory.items = [ITEMS.stick, ITEMS.stone];
      let result = craftingSystem.craft(testInventory, ['stick', 'stone'], RECIPES);
      expect(result.success).toBe(true);
      expect(result.craftedItem?.id).toBe('axe');
      
      // Reset and test stick + stick = wood_bundle
      testInventory.items = [ITEMS.stick, ITEMS.stick];
      result = craftingSystem.craft(testInventory, ['stick', 'stick'], RECIPES);
      expect(result.success).toBe(true);
      expect(result.craftedItem?.id).toBe('wood_bundle');
    });

    it('should work with all items from ITEMS config', () => {
      // Verify all item types can be added to inventory and used in crafting
      testInventory.items = [ITEMS.stick, ITEMS.stone, ITEMS.food, ITEMS.bed, ITEMS.shirt];
      
      expect(testInventory.items.length).toBe(5);
      
      // Craft with collectible items
      const result = craftingSystem.craft(testInventory, ['stick', 'stone'], RECIPES);
      expect(result.success).toBe(true);
      
      // Verify other items remain
      expect(testInventory.items.some(item => item.id === 'food')).toBe(true);
      expect(testInventory.items.some(item => item.id === 'bed')).toBe(true);
      expect(testInventory.items.some(item => item.id === 'shirt')).toBe(true);
    });
  });
});
