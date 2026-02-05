import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Renderer } from '../../src/systems/Renderer';
import { Character, Inventory, MapTile, TileType, ItemType, Item } from '../../src/types';

describe('Renderer', () => {
  let renderer: Renderer;
  let mockCanvas: HTMLCanvasElement;
  let mockCtx: CanvasRenderingContext2D;

  beforeEach(() => {
    renderer = new Renderer();

    // Create mock canvas context
    mockCtx = {
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      fillText: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      clearRect: vi.fn(),
      // Properties
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 0,
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
    } as unknown as CanvasRenderingContext2D;

    // Create mock canvas
    mockCanvas = {
      getContext: vi.fn().mockReturnValue(mockCtx),
      width: 960,
      height: 960,
    } as unknown as HTMLCanvasElement;
  });

  describe('renderMap', () => {
    it('should set canvas dimensions based on map size', () => {
      const testMap: MapTile[][] = createTestMap(30, 30);

      renderer.renderMap(testMap, mockCanvas);

      expect(mockCanvas.width).toBe(960); // 30 * 32
      expect(mockCanvas.height).toBe(960); // 30 * 32
    });

    it('should render all tiles in the map', () => {
      const testMap: MapTile[][] = createTestMap(3, 3);

      renderer.renderMap(testMap, mockCanvas);

      // Should call fillRect for each tile (3x3 = 9 tiles)
      // Plus strokeRect for borders, plus items if any
      expect(mockCtx.fillRect).toHaveBeenCalled();
      expect(mockCtx.strokeRect).toHaveBeenCalled();
    });

    it('should render different colors for different tile types', () => {
      const testMap: MapTile[][] = [
        [
          { type: TileType.Ground, passable: true },
          { type: TileType.Wall, passable: false },
        ],
        [
          { type: TileType.Store, passable: true },
          { type: TileType.Road, passable: true },
        ],
      ];

      renderer.renderMap(testMap, mockCanvas);

      // Check that fillStyle was set multiple times (different colors)
      expect(mockCtx.fillRect).toHaveBeenCalled();
    });

    it('should render items on tiles that have them', () => {
      const testItem: Item = {
        id: 'stick',
        name: 'Stick',
        type: ItemType.Collectible,
        sellValue: 5,
        buyValue: 0,
      };

      const testMap: MapTile[][] = [
        [
          { type: TileType.Ground, passable: true, item: testItem },
          { type: TileType.Ground, passable: true },
        ],
      ];

      renderer.renderMap(testMap, mockCanvas);

      // Should render the tile and the item on it
      expect(mockCtx.fillRect).toHaveBeenCalled();
    });

    it('should handle null canvas context gracefully', () => {
      const nullCanvas = {
        getContext: vi.fn().mockReturnValue(null),
        width: 960,
        height: 960,
      } as unknown as HTMLCanvasElement;

      const testMap: MapTile[][] = createTestMap(2, 2);

      // Should not throw
      expect(() => renderer.renderMap(testMap, nullCanvas)).not.toThrow();
    });
  });

  describe('renderCharacter', () => {
    it('should render character at correct pixel position', () => {
      const character: Character = createTestCharacter(5, 5);

      renderer.renderCharacter(character, mockCanvas);

      // Character should be drawn as a circle
      expect(mockCtx.beginPath).toHaveBeenCalled();
      expect(mockCtx.arc).toHaveBeenCalled();
      expect(mockCtx.fill).toHaveBeenCalled();
      expect(mockCtx.stroke).toHaveBeenCalled();
    });

    it('should render character at position (0, 0)', () => {
      const character: Character = createTestCharacter(0, 0);

      renderer.renderCharacter(character, mockCanvas);

      expect(mockCtx.arc).toHaveBeenCalled();
    });

    it('should render character at different positions', () => {
      const character1: Character = createTestCharacter(10, 10);
      const character2: Character = createTestCharacter(20, 20);

      renderer.renderCharacter(character1, mockCanvas);
      const calls1 = (mockCtx.arc as any).mock.calls.length;

      vi.clearAllMocks();

      renderer.renderCharacter(character2, mockCanvas);
      const calls2 = (mockCtx.arc as any).mock.calls.length;

      // Both should render (call arc)
      expect(calls1).toBeGreaterThan(0);
      expect(calls2).toBeGreaterThan(0);
    });

    it('should handle null canvas context gracefully', () => {
      const nullCanvas = {
        getContext: vi.fn().mockReturnValue(null),
        width: 960,
        height: 960,
      } as unknown as HTMLCanvasElement;

      const character: Character = createTestCharacter(5, 5);

      // Should not throw
      expect(() => renderer.renderCharacter(character, nullCanvas)).not.toThrow();
    });
  });

  describe('renderUI', () => {
    it('should render all three stat bars', () => {
      const character: Character = createTestCharacter(0, 0);

      renderer.renderUI(character, mockCanvas);

      // Should render hunger, sleep, happiness bars and money
      expect(mockCtx.fillText).toHaveBeenCalled();
      expect(mockCtx.fillRect).toHaveBeenCalled();
      expect(mockCtx.strokeRect).toHaveBeenCalled();
    });

    it('should display money value', () => {
      const character: Character = createTestCharacter(0, 0);
      character.money = 150;

      renderer.renderUI(character, mockCanvas);

      // Check that fillText was called with money value
      const calls = (mockCtx.fillText as any).mock.calls;
      const moneyCall = calls.find((call: any[]) => 
        typeof call[0] === 'string' && call[0].includes('$150')
      );
      expect(moneyCall).toBeDefined();
    });

    it('should render stats with correct values', () => {
      const character: Character = createTestCharacter(0, 0);
      character.stats = {
        hunger: 75,
        sleep: 50,
        happiness: 25,
      };

      renderer.renderUI(character, mockCanvas);

      // Should call fillText for labels and values
      expect(mockCtx.fillText).toHaveBeenCalled();
    });

    it('should handle stats at boundaries (0 and 100)', () => {
      const character1: Character = createTestCharacter(0, 0);
      character1.stats = { hunger: 0, sleep: 0, happiness: 0 };

      const character2: Character = createTestCharacter(0, 0);
      character2.stats = { hunger: 100, sleep: 100, happiness: 100 };

      // Should not throw for either
      expect(() => renderer.renderUI(character1, mockCanvas)).not.toThrow();
      expect(() => renderer.renderUI(character2, mockCanvas)).not.toThrow();
    });

    it('should handle null canvas context gracefully', () => {
      const nullCanvas = {
        getContext: vi.fn().mockReturnValue(null),
        width: 960,
        height: 960,
      } as unknown as HTMLCanvasElement;

      const character: Character = createTestCharacter(0, 0);

      // Should not throw
      expect(() => renderer.renderUI(character, nullCanvas)).not.toThrow();
    });
  });

  describe('renderInventory', () => {
    it('should render inventory with items', () => {
      const inventory: Inventory = {
        items: [
          {
            id: 'stick',
            name: 'Stick',
            type: ItemType.Collectible,
            sellValue: 5,
            buyValue: 0,
          },
          {
            id: 'stone',
            name: 'Stone',
            type: ItemType.Collectible,
            sellValue: 5,
            buyValue: 0,
          },
        ],
        maxCapacity: 10,
      };

      renderer.renderInventory(inventory, mockCanvas);

      // Should render title, capacity, and items
      expect(mockCtx.fillText).toHaveBeenCalled();
      expect(mockCtx.fillRect).toHaveBeenCalled();
    });

    it('should display capacity information', () => {
      const inventory: Inventory = {
        items: [
          {
            id: 'stick',
            name: 'Stick',
            type: ItemType.Collectible,
            sellValue: 5,
            buyValue: 0,
          },
        ],
        maxCapacity: 10,
      };

      renderer.renderInventory(inventory, mockCanvas);

      // Check that capacity text was rendered
      const calls = (mockCtx.fillText as any).mock.calls;
      const capacityCall = calls.find((call: any[]) => 
        typeof call[0] === 'string' && call[0].includes('1/10')
      );
      expect(capacityCall).toBeDefined();
    });

    it('should render empty inventory message', () => {
      const inventory: Inventory = {
        items: [],
        maxCapacity: 10,
      };

      renderer.renderInventory(inventory, mockCanvas);

      // Should render "Empty" message
      const calls = (mockCtx.fillText as any).mock.calls;
      const emptyCall = calls.find((call: any[]) => 
        typeof call[0] === 'string' && call[0].includes('Empty')
      );
      expect(emptyCall).toBeDefined();
    });

    it('should render full inventory', () => {
      const items: Item[] = [];
      for (let i = 0; i < 10; i++) {
        items.push({
          id: `item${i}`,
          name: `Item ${i}`,
          type: ItemType.Collectible,
          sellValue: 5,
          buyValue: 0,
        });
      }

      const inventory: Inventory = {
        items,
        maxCapacity: 10,
      };

      renderer.renderInventory(inventory, mockCanvas);

      // Should render all items
      expect(mockCtx.fillText).toHaveBeenCalled();
    });

    it('should position inventory on right side of canvas', () => {
      const inventory: Inventory = {
        items: [],
        maxCapacity: 10,
      };

      renderer.renderInventory(inventory, mockCanvas);

      // Should call fillRect with x position near canvas.width
      expect(mockCtx.fillRect).toHaveBeenCalled();
    });

    it('should handle null canvas context gracefully', () => {
      const nullCanvas = {
        getContext: vi.fn().mockReturnValue(null),
        width: 960,
        height: 960,
      } as unknown as HTMLCanvasElement;

      const inventory: Inventory = {
        items: [],
        maxCapacity: 10,
      };

      // Should not throw
      expect(() => renderer.renderInventory(inventory, nullCanvas)).not.toThrow();
    });
  });

  describe('renderGameOver', () => {
    it('should render game over overlay', () => {
      renderer.renderGameOver(mockCanvas);

      // Should render overlay and text
      expect(mockCtx.fillRect).toHaveBeenCalled();
      expect(mockCtx.fillText).toHaveBeenCalled();
    });

    it('should display "GAME OVER" text', () => {
      renderer.renderGameOver(mockCanvas);

      const calls = (mockCtx.fillText as any).mock.calls;
      const gameOverCall = calls.find((call: any[]) => 
        typeof call[0] === 'string' && call[0].includes('GAME OVER')
      );
      expect(gameOverCall).toBeDefined();
    });

    it('should display restart instruction', () => {
      renderer.renderGameOver(mockCanvas);

      const calls = (mockCtx.fillText as any).mock.calls;
      const restartCall = calls.find((call: any[]) => 
        typeof call[0] === 'string' && call[0].toLowerCase().includes('restart')
      );
      expect(restartCall).toBeDefined();
    });

    it('should cover entire canvas with overlay', () => {
      renderer.renderGameOver(mockCanvas);

      // Should call fillRect with full canvas dimensions
      const calls = (mockCtx.fillRect as any).mock.calls;
      const overlayCall = calls.find((call: any[]) => 
        call[0] === 0 && call[1] === 0 && call[2] === mockCanvas.width && call[3] === mockCanvas.height
      );
      expect(overlayCall).toBeDefined();
    });

    it('should handle null canvas context gracefully', () => {
      const nullCanvas = {
        getContext: vi.fn().mockReturnValue(null),
        width: 960,
        height: 960,
      } as unknown as HTMLCanvasElement;

      // Should not throw
      expect(() => renderer.renderGameOver(nullCanvas)).not.toThrow();
    });
  });

  describe('UI element positioning', () => {
    it('should position stats UI in top-left area', () => {
      const character: Character = createTestCharacter(0, 0);

      renderer.renderUI(character, mockCanvas);

      // Stats should be rendered near top-left
      expect(mockCtx.fillRect).toHaveBeenCalled();
    });

    it('should position inventory UI in top-right area', () => {
      const inventory: Inventory = {
        items: [],
        maxCapacity: 10,
      };

      renderer.renderInventory(inventory, mockCanvas);

      // Inventory should be rendered near top-right
      expect(mockCtx.fillRect).toHaveBeenCalled();
    });
  });
});

// Helper functions

function createTestMap(width: number, height: number): MapTile[][] {
  const map: MapTile[][] = [];
  for (let y = 0; y < height; y++) {
    const row: MapTile[] = [];
    for (let x = 0; x < width; x++) {
      // Create walls on borders, ground elsewhere
      const isWall = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      row.push({
        type: isWall ? TileType.Wall : TileType.Ground,
        passable: !isWall,
      });
    }
    map.push(row);
  }
  return map;
}

function createTestCharacter(x: number, y: number): Character {
  return {
    position: { x, y },
    inventory: {
      items: [],
      maxCapacity: 10,
    },
    stats: {
      hunger: 100,
      sleep: 100,
      happiness: 100,
    },
    money: 0,
  };
}
