import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { GameLoop } from '../../src/systems/GameLoop';
import { GameState, Character, Inventory, MapTile, TileType } from '../../src/types';
import { ITEMS } from '../../src/config/items';

describe('GameLoop', () => {
  let canvas: HTMLCanvasElement;
  let mockGameState: GameState;

  beforeEach(() => {
    // Create a mock canvas
    canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 960;

    // Create a simple test map (5x5)
    const testMap: MapTile[][] = [];
    for (let y = 0; y < 5; y++) {
      testMap[y] = [];
      for (let x = 0; x < 5; x++) {
        // Walls on edges, ground in middle
        const isEdge = x === 0 || x === 4 || y === 0 || y === 4;
        testMap[y][x] = {
          type: isEdge ? TileType.Wall : TileType.Ground,
          passable: !isEdge,
        };
      }
    }

    // Create mock game state
    const inventory: Inventory = {
      items: [],
      maxCapacity: 10,
    };

    const character: Character = {
      position: { x: 2, y: 2 },
      inventory,
      stats: {
        hunger: 100,
        sleep: 100,
        happiness: 100,
      },
      money: 0,
    };

    mockGameState = {
      character,
      map: testMap,
      craftingRecipes: [],
      gameOver: false,
      lastUpdateTime: Date.now(),
      itemRegenTimers: [],
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('Constructor', () => {
    it('should initialize with provided game state', () => {
      const gameLoop = new GameLoop(canvas, mockGameState);
      const state = gameLoop.getGameState();

      expect(state.character.position).toEqual({ x: 2, y: 2 });
      expect(state.gameOver).toBe(false);
    });

    it('should initialize with new game if no state provided', () => {
      // Mock localStorage to return null
      vi.spyOn(Storage.prototype, 'getItem').mockReturnValue(null);

      const gameLoop = new GameLoop(canvas);
      const state = gameLoop.getGameState();

      expect(state.character).toBeDefined();
      expect(state.map).toBeDefined();
      expect(state.gameOver).toBe(false);
    });
  });

  describe('Movement', () => {
    it('should update character position on valid movement', () => {
      const gameLoop = new GameLoop(canvas, mockGameState);
      const inputHandler = (gameLoop as any).inputHandler;

      // Start listening to set up the handler
      inputHandler.startListening();

      // Simulate moving right
      inputHandler.simulateKeyPress('d');

      const state = gameLoop.getGameState();
      expect(state.character.position).toEqual({ x: 3, y: 2 });

      inputHandler.stopListening();
    });

    it('should not move through walls', () => {
      const gameLoop = new GameLoop(canvas, mockGameState);
      const inputHandler = (gameLoop as any).inputHandler;

      // Start listening to set up the handler
      inputHandler.startListening();

      // Try to move up twice (should hit wall)
      inputHandler.simulateKeyPress('w');
      inputHandler.simulateKeyPress('w');

      const state = gameLoop.getGameState();
      // Should stop at y=1 (wall is at y=0)
      expect(state.character.position.y).toBe(1);

      inputHandler.stopListening();
    });

    it('should not allow movement when game is over', () => {
      mockGameState.gameOver = true;
      const gameLoop = new GameLoop(canvas, mockGameState);
      const inputHandler = (gameLoop as any).inputHandler;

      const originalPosition = { ...mockGameState.character.position };

      // Start listening to set up the handler
      inputHandler.startListening();

      // Try to move
      inputHandler.simulateKeyPress('d');

      const state = gameLoop.getGameState();
      expect(state.character.position).toEqual(originalPosition);

      inputHandler.stopListening();
    });
  });

  describe('Item Collection', () => {
    it('should collect item when moving to tile with item', () => {
      // Place an item at position (3, 2)
      mockGameState.map[2][3].item = ITEMS.stick;

      const gameLoop = new GameLoop(canvas, mockGameState);
      const inputHandler = (gameLoop as any).inputHandler;

      // Start listening to set up the handler
      inputHandler.startListening();

      // Move right to collect item
      inputHandler.simulateKeyPress('d');

      const state = gameLoop.getGameState();
      expect(state.character.inventory.items).toHaveLength(1);
      expect(state.character.inventory.items[0].id).toBe('stick');
      expect(state.map[2][3].item).toBeUndefined();

      inputHandler.stopListening();
    });

    it('should not collect item if inventory is full', () => {
      // Fill inventory
      for (let i = 0; i < 10; i++) {
        mockGameState.character.inventory.items.push(ITEMS.stick);
      }

      // Place an item at position (3, 2)
      mockGameState.map[2][3].item = ITEMS.stone;

      const gameLoop = new GameLoop(canvas, mockGameState);
      const inputHandler = (gameLoop as any).inputHandler;

      // Start listening to set up the handler
      inputHandler.startListening();

      // Move right (should not collect)
      inputHandler.simulateKeyPress('d');

      const state = gameLoop.getGameState();
      expect(state.character.inventory.items).toHaveLength(10);
      expect(state.map[2][3].item).toBeDefined();
      expect(state.map[2][3].item?.id).toBe('stone');

      inputHandler.stopListening();
    });
  });

  describe('Survival Stats Update', () => {
    it('should decrease stats over time', () => {
      const gameLoop = new GameLoop(canvas, mockGameState);
      
      // Manually call update with 1 second delta
      (gameLoop as any).update(1);

      const state = gameLoop.getGameState();
      // Sleep decays at 2 per second, happiness at 1.5 per second
      expect(state.character.stats.sleep).toBeLessThan(100);
      expect(state.character.stats.happiness).toBeLessThan(100);
      // Hunger should not decay yet (sleep and happiness still > 0)
      expect(state.character.stats.hunger).toBe(100);
    });

    it('should not update stats when game is over', () => {
      mockGameState.gameOver = true;
      const gameLoop = new GameLoop(canvas, mockGameState);

      const originalStats = { ...mockGameState.character.stats };

      // Manually call update
      (gameLoop as any).update(1);

      const state = gameLoop.getGameState();
      expect(state.character.stats).toEqual(originalStats);
    });
  });

  describe('Game Over Detection', () => {
    it('should detect game over when hunger reaches 0', () => {
      mockGameState.character.stats.hunger = 0.5;
      mockGameState.character.stats.sleep = 0;
      mockGameState.character.stats.happiness = 0;

      const gameLoop = new GameLoop(canvas, mockGameState);

      // Update with enough time to deplete hunger
      // Both sleep and happiness at 0 = 5 points per second
      (gameLoop as any).update(0.2); // 1 point of hunger decay

      const state = gameLoop.getGameState();
      expect(state.gameOver).toBe(true);
    });

    it('should not set game over if hunger is above 0', () => {
      mockGameState.character.stats.hunger = 50;

      const gameLoop = new GameLoop(canvas, mockGameState);

      // Update
      (gameLoop as any).update(1);

      const state = gameLoop.getGameState();
      expect(state.gameOver).toBe(false);
    });
  });

  describe('Game Loop Control', () => {
    it('should start and stop the game loop', () => {
      const gameLoop = new GameLoop(canvas, mockGameState);

      // Start the loop
      gameLoop.start();
      expect((gameLoop as any).isRunning).toBe(true);

      // Stop the loop
      gameLoop.stop();
      expect((gameLoop as any).isRunning).toBe(false);
    });

    it('should not start if already running', () => {
      const gameLoop = new GameLoop(canvas, mockGameState);

      gameLoop.start();
      const firstFrameId = (gameLoop as any).animationFrameId;

      // Try to start again
      gameLoop.start();
      const secondFrameId = (gameLoop as any).animationFrameId;

      expect(firstFrameId).toBe(secondFrameId);

      gameLoop.stop();
    });

    it('should restart the game', () => {
      mockGameState.character.stats.hunger = 10;
      mockGameState.gameOver = true;

      const gameLoop = new GameLoop(canvas, mockGameState);

      // Restart
      gameLoop.restart();

      const state = gameLoop.getGameState();
      expect(state.gameOver).toBe(false);
      expect(state.character.stats.hunger).toBe(100);
    });
  });

  describe('Rendering', () => {
    it('should render all game elements', () => {
      const gameLoop = new GameLoop(canvas, mockGameState);

      // Spy on renderer methods
      const renderer = (gameLoop as any).renderer;
      const renderMapSpy = vi.spyOn(renderer, 'renderMap');
      const renderCharacterSpy = vi.spyOn(renderer, 'renderCharacter');
      const renderUISpy = vi.spyOn(renderer, 'renderUI');
      const renderInventorySpy = vi.spyOn(renderer, 'renderInventory');

      // Call render
      (gameLoop as any).render();

      expect(renderMapSpy).toHaveBeenCalledWith(mockGameState.map, canvas);
      expect(renderCharacterSpy).toHaveBeenCalledWith(mockGameState.character, canvas);
      expect(renderUISpy).toHaveBeenCalledWith(mockGameState.character, canvas);
      expect(renderInventorySpy).toHaveBeenCalledWith(mockGameState.character.inventory, canvas);
    });

    it('should render game over screen when game is over', () => {
      mockGameState.gameOver = true;
      const gameLoop = new GameLoop(canvas, mockGameState);

      // Spy on renderer method
      const renderer = (gameLoop as any).renderer;
      const renderGameOverSpy = vi.spyOn(renderer, 'renderGameOver');

      // Call render
      (gameLoop as any).render();

      expect(renderGameOverSpy).toHaveBeenCalledWith(canvas);
    });
  });

  describe('Delta Time Calculation', () => {
    it('should calculate delta time correctly', () => {
      const gameLoop = new GameLoop(canvas, mockGameState);
      
      // Set initial time
      const startTime = 1000;
      gameLoop.setGameState({
        ...mockGameState,
        lastUpdateTime: startTime,
      });

      // Spy on update method
      const updateSpy = vi.spyOn(gameLoop as any, 'update');

      // Call loop with time 1 second later
      (gameLoop as any).isRunning = true;
      (gameLoop as any).loop(startTime + 1000);

      // Should have called update with deltaTime of 1 second
      expect(updateSpy).toHaveBeenCalledWith(1);
    });
  });

  describe('Restart on R key', () => {
    it('should restart game when R is pressed and game is over', () => {
      mockGameState.gameOver = true;
      mockGameState.character.stats.hunger = 0;

      const gameLoop = new GameLoop(canvas, mockGameState);

      // Spy on restart method
      const restartSpy = vi.spyOn(gameLoop, 'restart');

      // Simulate R key press
      const event = new KeyboardEvent('keydown', { key: 'r' });
      window.dispatchEvent(event);

      expect(restartSpy).toHaveBeenCalled();
    });

    it('should not restart when R is pressed and game is not over', () => {
      mockGameState.gameOver = false;

      const gameLoop = new GameLoop(canvas, mockGameState);

      // Spy on restart method
      const restartSpy = vi.spyOn(gameLoop, 'restart');

      // Simulate R key press
      const event = new KeyboardEvent('keydown', { key: 'r' });
      window.dispatchEvent(event);

      expect(restartSpy).not.toHaveBeenCalled();
    });
  });
});
