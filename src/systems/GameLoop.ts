import { GameState, Direction } from '../types';
import { MovementSystem } from './MovementSystem';
import { InventorySystem } from './InventorySystem';
import { SurvivalSystem } from './SurvivalSystem';
import { GameManager } from './GameManager';
import { Renderer } from './Renderer';
import { InputHandler } from './InputHandler';
import { GameStateManager } from './GameStateManager';
import { UIManager } from './UIManager';
import { ItemRegenSystem } from './ItemRegenSystem';

/**
 * GameLoop coordinates all game systems and manages the main game loop
 * 
 * Responsibilities:
 * - Run requestAnimationFrame loop at 60 FPS
 * - Calculate delta time between frames
 * - Update survival stats based on elapsed time
 * - Process input and update character position
 * - Check for item collection at character position
 * - Check for game over condition
 * - Render current game state
 * - Handle game state persistence
 * 
 * Requirements: 1.1, 1.3, 2.1, 6.2, 8.1, 10.5
 */
export class GameLoop {
  private gameState: GameState;
  private canvas: HTMLCanvasElement;
  private isRunning: boolean = false;
  private animationFrameId: number | null = null;

  // Game systems
  private movementSystem: MovementSystem;
  private inventorySystem: InventorySystem;
  private survivalSystem: SurvivalSystem;
  private gameManager: GameManager;
  private renderer: Renderer;
  private inputHandler: InputHandler;
  private uiManager: UIManager;

  constructor(canvas: HTMLCanvasElement, initialState?: GameState) {
    this.canvas = canvas;
    
    // Initialize game state
    if (initialState) {
      this.gameState = initialState;
    } else {
      // Try to load saved state, or create new game
      const savedState = GameStateManager.loadState();
      this.gameState = savedState || GameStateManager.initializeNewGame();
    }

    // Initialize all game systems
    this.movementSystem = new MovementSystem();
    this.inventorySystem = new InventorySystem();
    this.survivalSystem = new SurvivalSystem();
    this.gameManager = new GameManager();
    this.renderer = new Renderer();
    this.inputHandler = new InputHandler();
    this.uiManager = new UIManager();

    // Initialize UI Manager
    this.uiManager.initialize();
    
    // Set up state change callback
    this.uiManager.onStateChange(() => {
      this.onUIStateChange();
    });

    // Set up input handlers
    this.setupInputHandlers();
  }

  /**
   * Set up input event handlers
   */
  private setupInputHandlers(): void {
    // Handle movement input
    this.inputHandler.onMovement((direction: Direction) => {
      this.handleMovement(direction);
    });

    // Handle inventory toggle (I key)
    this.inputHandler.onInventoryToggle(() => {
      if (!this.gameState.gameOver) {
        this.uiManager.toggleInventory();
        this.uiManager.updateInventoryUI(this.gameState.character, this.gameState.craftingRecipes);
      }
    });

    // Handle crafting toggle (C key) - same as inventory
    this.inputHandler.onCraftingToggle(() => {
      if (!this.gameState.gameOver) {
        this.uiManager.toggleInventory();
        this.uiManager.updateInventoryUI(this.gameState.character, this.gameState.craftingRecipes);
      }
    });

    // Handle store toggle (E key)
    this.inputHandler.onStoreToggle(() => {
      if (!this.gameState.gameOver) {
        this.uiManager.toggleStore(this.gameState);
        this.uiManager.updateStoreUI(this.gameState.character);
      }
    });

    // Handle restart on 'R' key when game is over
    // This is handled separately from the InputHandler's standard keys
    window.addEventListener('keydown', (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'r' && this.gameState.gameOver) {
        this.restart();
      }
    });

    // Handle restart button in game over overlay
    const restartBtn = document.getElementById('restart-btn');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => {
        this.restart();
      });
    }
  }

  /**
   * Handle UI state changes (buying, selling, crafting, consuming)
   */
  private onUIStateChange(): void {
    // Update UI displays
    this.uiManager.updateAll(this.gameState);
    
    // Save state
    GameStateManager.saveState(this.gameState);
    
    // Re-render game
    this.render();
  }

  /**
   * Handle character movement
   * Updates position if movement is valid and game is not over
   * Checks for item collection at new position
   * 
   * @param direction - Direction to move
   */
  private handleMovement(direction: Direction): void {
    // Don't allow movement if game is over
    if (!this.gameManager.canPerformActions(this.gameState)) {
      return;
    }

    // Calculate new position
    const newPosition = this.movementSystem.move(
      this.gameState.character.position,
      direction,
      this.gameState.map
    );

    // Check if position actually changed (movement was valid)
    const positionChanged = 
      newPosition.x !== this.gameState.character.position.x ||
      newPosition.y !== this.gameState.character.position.y;

    if (positionChanged) {
      // Update character position
      this.gameState.character.position = newPosition;

      // Check for item collection at new position
      this.checkItemCollection();

      // Save state after movement
      GameStateManager.saveState(this.gameState);
    }
  }

  /**
   * Check if there's an item at the character's current position
   * If so, collect it (add to inventory and remove from map)
   * 
   * Requirements: 2.1, 2.2
   */
  private checkItemCollection(): void {
    const { x, y } = this.gameState.character.position;
    const tile = this.gameState.map[y][x];

    // Check if tile has an item
    if (tile.item) {
      // Try to add item to inventory
      const added = this.inventorySystem.addItem(
        this.gameState.character.inventory,
        tile.item
      );

      // If successfully added, remove from map
      if (added) {
        tile.item = undefined;
      }
    }
  }

  /**
   * Update game state based on elapsed time
   * - Updates survival stats (hunger, sleep, happiness decay)
   * - Updates item regeneration timers and spawns new items
   * - Checks for game over condition
   * 
   * @param deltaTime - Time elapsed since last update in seconds
   */
  private update(deltaTime: number): void {
    // Don't update if game is over
    if (this.gameState.gameOver) {
      return;
    }

    // Update survival stats based on elapsed time
    this.gameState.character.stats = this.survivalSystem.updateStats(
      this.gameState.character.stats,
      deltaTime
    );

    // Update item regeneration and spawn new items as needed
    ItemRegenSystem.updateRegeneration(this.gameState, deltaTime);

    // Check for game over condition
    this.gameState = this.gameManager.updateGameOverState(this.gameState);

    // Update UI
    this.uiManager.updateStatsDisplay(this.gameState.character);
    this.uiManager.updateGameOverDisplay(this.gameState.gameOver);

    // Save state after updates
    if (this.gameState.gameOver) {
      GameStateManager.saveState(this.gameState);
    }
  }

  /**
   * Render the current game state to the canvas
   */
  private render(): void {
    // Clear canvas
    const ctx = this.canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Render map
    this.renderer.renderMap(this.gameState.map, this.canvas);

    // Render character
    this.renderer.renderCharacter(this.gameState.character, this.canvas);

    // Render UI (stats, money)
    this.renderer.renderUI(this.gameState.character, this.canvas);

    // Render inventory
    this.renderer.renderInventory(this.gameState.character.inventory, this.canvas);

    // Render game over screen if game is over
    if (this.gameState.gameOver) {
      this.renderer.renderGameOver(this.canvas);
    }
  }

  /**
   * Main game loop function
   * Called by requestAnimationFrame
   * 
   * @param currentTime - Current timestamp from requestAnimationFrame
   */
  private loop(currentTime: number): void {
    if (!this.isRunning) {
      return;
    }

    // Calculate delta time in seconds
    const deltaTime = (currentTime - this.gameState.lastUpdateTime) / 1000;

    // Update last update time
    this.gameState.lastUpdateTime = currentTime;

    // Update game state
    this.update(deltaTime);

    // Render current state
    this.render();

    // Request next frame
    this.animationFrameId = requestAnimationFrame((time) => this.loop(time));
  }

  /**
   * Start the game loop
   * Begins the requestAnimationFrame loop and starts listening for input
   */
  start(): void {
    if (this.isRunning) {
      return;
    }

    this.isRunning = true;
    this.gameState.lastUpdateTime = performance.now();
    
    // Start input listening
    this.inputHandler.startListening();

    // Initialize UI with current state
    this.uiManager.updateAll(this.gameState);

    // Start the game loop
    this.animationFrameId = requestAnimationFrame((time) => this.loop(time));

    // Initial render
    this.render();
  }

  /**
   * Stop the game loop
   * Cancels the requestAnimationFrame loop and stops listening for input
   */
  stop(): void {
    this.isRunning = false;
    
    // Stop input listening
    this.inputHandler.stopListening();

    // Cancel animation frame
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Save state when stopping
    GameStateManager.saveState(this.gameState);
  }

  /**
   * Restart the game
   * Resets game state to initial values and restarts the loop
   */
  restart(): void {
    // Stop current loop
    this.stop();

    // Reset game state
    this.gameState = GameStateManager.resetGame();

    // Hide all overlays
    this.uiManager.hideAllOverlays();

    // Start new game
    this.start();
  }

  /**
   * Get the current game state (useful for testing)
   */
  getGameState(): GameState {
    return this.gameState;
  }

  /**
   * Set the game state (useful for testing)
   */
  setGameState(state: GameState): void {
    this.gameState = state;
  }
}
