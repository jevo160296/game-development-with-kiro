import { describe, it, expect, beforeEach } from 'vitest';
import { StoreSystem } from '../../src/systems/StoreSystem';
import { Character, Item, ItemType, MapTile, TileType, Position } from '../../src/types';
import { ITEMS } from '../../src/config/items';

describe('StoreSystem', () => {
  let storeSystem: StoreSystem;
  let character: Character;
  let testMap: MapTile[][];

  beforeEach(() => {
    storeSystem = new StoreSystem();
    
    // Create a test character with some initial state
    character = {
      position: { x: 5, y: 5 },
      inventory: {
        items: [],
        maxCapacity: 10,
      },
      stats: {
        hunger: 100,
        sleep: 100,
        happiness: 100,
      },
      money: 50,
    };

    // Create a simple test map with a store at position (5, 5)
    testMap = Array(10).fill(null).map((_, y) =>
      Array(10).fill(null).map((_, x) => ({
        type: (x === 5 && y === 5) ? TileType.Store : TileType.Ground,
        passable: true,
      }))
    );
  });

  describe('isAtStore', () => {
    it('should return true when character is at store location', () => {
      const position: Position = { x: 5, y: 5 };
      expect(storeSystem.isAtStore(position, testMap)).toBe(true);
    });

    it('should return false when character is not at store location', () => {
      const position: Position = { x: 3, y: 3 };
      expect(storeSystem.isAtStore(position, testMap)).toBe(false);
    });

    it('should return false when position is out of bounds', () => {
      const position: Position = { x: 20, y: 20 };
      expect(storeSystem.isAtStore(position, testMap)).toBe(false);
    });

    it('should return false when position has negative coordinates', () => {
      const position: Position = { x: -1, y: 5 };
      expect(storeSystem.isAtStore(position, testMap)).toBe(false);
    });

    it('should return false for empty map', () => {
      const emptyMap: MapTile[][] = [];
      const position: Position = { x: 0, y: 0 };
      expect(storeSystem.isAtStore(position, emptyMap)).toBe(false);
    });
  });

  describe('canAfford', () => {
    it('should return true when character has exact money for item', () => {
      const item = ITEMS.food; // buyValue: 10
      character.money = 10;
      expect(storeSystem.canAfford(character.money, item)).toBe(true);
    });

    it('should return true when character has more than enough money', () => {
      const item = ITEMS.food; // buyValue: 10
      character.money = 50;
      expect(storeSystem.canAfford(character.money, item)).toBe(true);
    });

    it('should return false when character has insufficient money', () => {
      const item = ITEMS.food; // buyValue: 10
      character.money = 5;
      expect(storeSystem.canAfford(character.money, item)).toBe(false);
    });

    it('should return false when character has no money', () => {
      const item = ITEMS.food; // buyValue: 10
      character.money = 0;
      expect(storeSystem.canAfford(character.money, item)).toBe(false);
    });
  });

  describe('sellItem', () => {
    it('should remove item from inventory and increase money', () => {
      const stick = ITEMS.stick; // sellValue: 5
      character.inventory.items.push(stick);
      character.money = 10;

      const result = storeSystem.sellItem(character, 'stick');

      expect(result).toBe(true);
      expect(character.inventory.items.length).toBe(0);
      expect(character.money).toBe(15); // 10 + 5
    });

    it('should return false when item is not in inventory', () => {
      character.money = 10;

      const result = storeSystem.sellItem(character, 'nonexistent');

      expect(result).toBe(false);
      expect(character.money).toBe(10); // unchanged
    });

    it('should sell the correct item when multiple items in inventory', () => {
      const stick = ITEMS.stick; // sellValue: 5
      const stone = ITEMS.stone; // sellValue: 5
      character.inventory.items.push(stick, stone);
      character.money = 0;

      const result = storeSystem.sellItem(character, 'stone');

      expect(result).toBe(true);
      expect(character.inventory.items.length).toBe(1);
      expect(character.inventory.items[0].id).toBe('stick');
      expect(character.money).toBe(5);
    });

    it('should sell high-value crafted items correctly', () => {
      const axe = ITEMS.axe; // sellValue: 20
      character.inventory.items.push(axe);
      character.money = 0;

      const result = storeSystem.sellItem(character, 'axe');

      expect(result).toBe(true);
      expect(character.inventory.items.length).toBe(0);
      expect(character.money).toBe(20);
    });
  });

  describe('buyItem', () => {
    it('should add item to inventory and decrease money', () => {
      const food = ITEMS.food; // buyValue: 10
      character.money = 20;

      const result = storeSystem.buyItem(character, food);

      expect(result).toBe(true);
      expect(character.inventory.items.length).toBe(1);
      expect(character.inventory.items[0].id).toBe('food');
      expect(character.money).toBe(10); // 20 - 10
    });

    it('should return false when character has insufficient money', () => {
      const food = ITEMS.food; // buyValue: 10
      character.money = 5;

      const result = storeSystem.buyItem(character, food);

      expect(result).toBe(false);
      expect(character.inventory.items.length).toBe(0);
      expect(character.money).toBe(5); // unchanged
    });

    it('should return false when inventory is full', () => {
      const food = ITEMS.food; // buyValue: 10
      character.money = 50;
      // Fill inventory to capacity
      character.inventory.maxCapacity = 2;
      character.inventory.items.push(ITEMS.stick, ITEMS.stone);

      const result = storeSystem.buyItem(character, food);

      expect(result).toBe(false);
      expect(character.inventory.items.length).toBe(2);
      expect(character.money).toBe(50); // unchanged
    });

    it('should work with exact money amount', () => {
      const bed = ITEMS.bed; // buyValue: 15
      character.money = 15;

      const result = storeSystem.buyItem(character, bed);

      expect(result).toBe(true);
      expect(character.inventory.items.length).toBe(1);
      expect(character.inventory.items[0].id).toBe('bed');
      expect(character.money).toBe(0); // 15 - 15
    });

    it('should allow buying multiple items if money and space available', () => {
      const food = ITEMS.food; // buyValue: 10
      character.money = 30;

      const result1 = storeSystem.buyItem(character, food);
      const result2 = storeSystem.buyItem(character, food);

      expect(result1).toBe(true);
      expect(result2).toBe(true);
      expect(character.inventory.items.length).toBe(2);
      expect(character.money).toBe(10); // 30 - 10 - 10
    });

    it('should not buy when money becomes insufficient after first purchase', () => {
      const shirt = ITEMS.shirt; // buyValue: 12
      character.money = 15;

      const result1 = storeSystem.buyItem(character, shirt);
      const result2 = storeSystem.buyItem(character, shirt);

      expect(result1).toBe(true);
      expect(result2).toBe(false);
      expect(character.inventory.items.length).toBe(1);
      expect(character.money).toBe(3); // 15 - 12
    });
  });

  describe('integration scenarios', () => {
    it('should handle sell then buy workflow', () => {
      const axe = ITEMS.axe; // sellValue: 20
      const food = ITEMS.food; // buyValue: 10
      character.inventory.items.push(axe);
      character.money = 0;

      // Sell axe
      const sellResult = storeSystem.sellItem(character, 'axe');
      expect(sellResult).toBe(true);
      expect(character.money).toBe(20);

      // Buy food
      const buyResult = storeSystem.buyItem(character, food);
      expect(buyResult).toBe(true);
      expect(character.money).toBe(10);
      expect(character.inventory.items.length).toBe(1);
      expect(character.inventory.items[0].id).toBe('food');
    });

    it('should maintain state when operations fail', () => {
      const initialMoney = 5;
      const initialItems = [ITEMS.stick];
      character.money = initialMoney;
      character.inventory.items = [...initialItems];

      // Try to buy expensive item
      const buyResult = storeSystem.buyItem(character, ITEMS.bed);
      expect(buyResult).toBe(false);

      // Try to sell non-existent item
      const sellResult = storeSystem.sellItem(character, 'nonexistent');
      expect(sellResult).toBe(false);

      // State should be unchanged
      expect(character.money).toBe(initialMoney);
      expect(character.inventory.items).toEqual(initialItems);
    });
  });
});
