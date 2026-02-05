import { Direction } from '../types';

/**
 * Callback function type for movement input
 */
export type MovementCallback = (direction: Direction) => void;

/**
 * Callback function type for UI interactions
 */
export type UICallback = () => void;

/**
 * Callback function type for item interactions
 */
export type ItemCallback = (itemId: string) => void;

/**
 * InputHandler manages keyboard and UI event listeners for the game.
 * It translates user input into game actions through callback functions.
 */
export class InputHandler {
  private movementCallback: MovementCallback | null = null;
  private inventoryToggleCallback: UICallback | null = null;
  private craftingToggleCallback: UICallback | null = null;
  private storeToggleCallback: UICallback | null = null;
  private useItemCallback: ItemCallback | null = null;
  private keyDownHandler: ((event: KeyboardEvent) => void) | null = null;

  /**
   * Key mapping for movement controls
   * Supports both WASD and arrow keys
   */
  private readonly keyToDirection: Record<string, Direction> = {
    // WASD keys
    'w': 'up',
    'a': 'left',
    's': 'down',
    'd': 'right',
    'W': 'up',
    'A': 'left',
    'S': 'down',
    'D': 'right',
    // Arrow keys
    'ArrowUp': 'up',
    'ArrowLeft': 'left',
    'ArrowDown': 'down',
    'ArrowRight': 'right'
  };

  /**
   * Set the callback function for movement input
   * @param callback Function to call when movement keys are pressed
   */
  public onMovement(callback: MovementCallback): void {
    this.movementCallback = callback;
  }

  /**
   * Set the callback function for inventory toggle
   * @param callback Function to call when inventory key is pressed
   */
  public onInventoryToggle(callback: UICallback): void {
    this.inventoryToggleCallback = callback;
  }

  /**
   * Set the callback function for crafting UI toggle
   * @param callback Function to call when crafting key is pressed
   */
  public onCraftingToggle(callback: UICallback): void {
    this.craftingToggleCallback = callback;
  }

  /**
   * Set the callback function for store UI toggle
   * @param callback Function to call when store key is pressed
   */
  public onStoreToggle(callback: UICallback): void {
    this.storeToggleCallback = callback;
  }

  /**
   * Set the callback function for using/consuming items
   * @param callback Function to call when an item is used
   */
  public onUseItem(callback: ItemCallback): void {
    this.useItemCallback = callback;
  }

  /**
   * Start listening for keyboard events
   * Sets up event listeners on the window object
   */
  public startListening(): void {
    // Remove existing listener if any
    this.stopListening();

    // Create and store the handler
    this.keyDownHandler = (event: KeyboardEvent) => {
      this.handleKeyDown(event);
    };

    // Add event listener
    window.addEventListener('keydown', this.keyDownHandler);
  }

  /**
   * Stop listening for keyboard events
   * Removes event listeners from the window object
   */
  public stopListening(): void {
    if (this.keyDownHandler) {
      window.removeEventListener('keydown', this.keyDownHandler);
      this.keyDownHandler = null;
    }
  }

  /**
   * Handle keyboard input events
   * @param event The keyboard event
   */
  private handleKeyDown(event: KeyboardEvent): void {
    // Check for movement keys
    const direction = this.keyToDirection[event.key];
    if (direction && this.movementCallback) {
      event.preventDefault();
      this.movementCallback(direction);
      return;
    }

    // Check for UI toggle keys
    switch (event.key.toLowerCase()) {
      case 'i':
        if (this.inventoryToggleCallback) {
          event.preventDefault();
          this.inventoryToggleCallback();
        }
        break;
      case 'c':
        if (this.craftingToggleCallback) {
          event.preventDefault();
          this.craftingToggleCallback();
        }
        break;
      case 'e':
        if (this.storeToggleCallback) {
          event.preventDefault();
          this.storeToggleCallback();
        }
        break;
    }
  }

  /**
   * Simulate a key press (useful for testing)
   * @param key The key to simulate
   */
  public simulateKeyPress(key: string): void {
    const event = new KeyboardEvent('keydown', { key });
    if (this.keyDownHandler) {
      this.keyDownHandler(event);
    }
  }

  /**
   * Get the direction for a given key
   * @param key The key to check
   * @returns The direction or undefined if not a movement key
   */
  public getDirectionForKey(key: string): Direction | undefined {
    return this.keyToDirection[key];
  }

  /**
   * Check if a key is a movement key
   * @param key The key to check
   * @returns True if the key is mapped to a direction
   */
  public isMovementKey(key: string): boolean {
    return key in this.keyToDirection;
  }
}
