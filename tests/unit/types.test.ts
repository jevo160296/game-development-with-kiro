import { describe, it, expect } from 'vitest';
import { ItemType, TileType } from '../../src/types';
import { ITEMS } from '../../src/config/items';
import { RECIPES } from '../../src/config/recipes';
import { SURVIVAL_CONFIG } from '../../src/config/survival';
import { MAP_CONFIG } from '../../src/config/map';

describe('Core Types and Configuration', () => {
  describe('Item Configuration', () => {
    it('should have all required items defined', () => {
      expect(ITEMS.stick).toBeDefined();
      expect(ITEMS.stone).toBeDefined();
      expect(ITEMS.axe).toBeDefined();
      expect(ITEMS.wood_bundle).toBeDefined();
      expect(ITEMS.food).toBeDefined();
      expect(ITEMS.bed).toBeDefined();
      expect(ITEMS.shirt).toBeDefined();
    });

    it('should have correct item types', () => {
      expect(ITEMS.stick.type).toBe(ItemType.Collectible);
      expect(ITEMS.axe.type).toBe(ItemType.Crafted);
      expect(ITEMS.wood_bundle.type).toBe(ItemType.Crafted);
      expect(ITEMS.food.type).toBe(ItemType.Food);
      expect(ITEMS.bed.type).toBe(ItemType.Housing);
      expect(ITEMS.shirt.type).toBe(ItemType.Clothes);
    });

    it('should have stat effects for consumable items', () => {
      expect(ITEMS.food.statEffect?.hunger).toBe(30);
      expect(ITEMS.bed.statEffect?.sleep).toBe(40);
      expect(ITEMS.shirt.statEffect?.happiness).toBe(35);
    });

    it('should have correct buy/sell values', () => {
      expect(ITEMS.stick.sellValue).toBe(5);
      expect(ITEMS.stick.buyValue).toBe(0);
      expect(ITEMS.food.buyValue).toBe(10);
      expect(ITEMS.axe.sellValue).toBe(20);
    });
  });

  describe('Crafting Recipes', () => {
    it('should have at least one recipe defined', () => {
      expect(RECIPES.length).toBeGreaterThan(0);
    });

    it('should have stick + stone = axe recipe', () => {
      const axeRecipe = RECIPES.find(r => r.output === 'axe');
      expect(axeRecipe).toBeDefined();
      expect(axeRecipe?.inputs).toContain('stick');
      expect(axeRecipe?.inputs).toContain('stone');
    });

    it('should have stick + stick = wood_bundle recipe', () => {
      const woodBundleRecipe = RECIPES.find(r => r.output === 'wood_bundle');
      expect(woodBundleRecipe).toBeDefined();
      expect(woodBundleRecipe?.inputs).toEqual(['stick', 'stick']);
    });

    it('should have all recipe outputs defined in ITEMS', () => {
      RECIPES.forEach(recipe => {
        expect(ITEMS[recipe.output]).toBeDefined();
      });
    });

    it('should have all recipe inputs defined in ITEMS', () => {
      RECIPES.forEach(recipe => {
        recipe.inputs.forEach(inputId => {
          expect(ITEMS[inputId]).toBeDefined();
        });
      });
    });
  });

  describe('Survival Configuration', () => {
    it('should have initial stat values of 100', () => {
      expect(SURVIVAL_CONFIG.initialHunger).toBe(100);
      expect(SURVIVAL_CONFIG.initialSleep).toBe(100);
      expect(SURVIVAL_CONFIG.initialHappiness).toBe(100);
    });

    it('should have positive decay rates', () => {
      expect(SURVIVAL_CONFIG.sleepDecayRate).toBeGreaterThan(0);
      expect(SURVIVAL_CONFIG.happinessDecayRate).toBeGreaterThan(0);
      expect(SURVIVAL_CONFIG.hungerDecayRate).toBeGreaterThan(0);
      expect(SURVIVAL_CONFIG.hungerDecayRateBoth).toBeGreaterThan(0);
    });

    it('should have accelerated hunger decay when both stats are 0', () => {
      expect(SURVIVAL_CONFIG.hungerDecayRateBoth).toBeGreaterThan(
        SURVIVAL_CONFIG.hungerDecayRate
      );
    });
  });

  describe('Map Configuration', () => {
    it('should have valid map dimensions', () => {
      expect(MAP_CONFIG.width).toBe(30);
      expect(MAP_CONFIG.height).toBe(30);
      expect(MAP_CONFIG.tileSize).toBe(32);
    });

    it('should have store at center position', () => {
      expect(MAP_CONFIG.storePosition.x).toBe(15);
      expect(MAP_CONFIG.storePosition.y).toBe(15);
    });

    it('should have positive item spawn count', () => {
      expect(MAP_CONFIG.itemSpawnCount).toBeGreaterThan(0);
    });
  });

  describe('Type Enums', () => {
    it('should have all ItemType values', () => {
      expect(ItemType.Collectible).toBe('collectible');
      expect(ItemType.Crafted).toBe('crafted');
      expect(ItemType.Food).toBe('food');
      expect(ItemType.Housing).toBe('housing');
      expect(ItemType.Clothes).toBe('clothes');
    });

    it('should have all TileType values', () => {
      expect(TileType.Ground).toBe('ground');
      expect(TileType.Wall).toBe('wall');
      expect(TileType.Store).toBe('store');
      expect(TileType.Road).toBe('road');
    });
  });
});
