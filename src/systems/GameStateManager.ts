import { GameState, Character, Inventory } from '../types';
import { MapGenerator } from './MapGenerator';
import { RECIPES } from '../config/recipes';
import { SURVIVAL_CONFIG } from '../config/survival';
import { ItemRegenSystem } from './ItemRegenSystem';

/**
 * System for managing game state persistence and initialization
 * Handles saving to and loading from browser LocalStorage
 */
export class GameStateManager {
  private static readonly STORAGE_KEY = 'survival-crafting-game-state';

  /**
   * Initializes a new game with default values
   * - Creates a new map with items spawned
   * - Sets character at starting position with empty inventory
   * - Initializes survival stats to maximum values
   * - Sets starting money to 0
   * - Sets gameOver to false
   * 
   * @returns A new GameState with default values
   */
  static initializeNewGame(): GameState {
    // Create map and spawn items
    const map = MapGenerator.createMap();
    MapGenerator.spawnItems(map);

    // Initialize character inventory
    const inventory: Inventory = {
      items: [],
      maxCapacity: 10,
    };

    // Initialize character with default values
    const character: Character = {
      position: { x: 1, y: 1 }, // Start in top-left corner (inside walls)
      inventory,
      stats: {
        hunger: SURVIVAL_CONFIG.initialHunger,
        sleep: SURVIVAL_CONFIG.initialSleep,
        happiness: SURVIVAL_CONFIG.initialHappiness,
      },
      money: 0,
    };

    // Create initial game state
    const gameState: GameState = {
      character,
      map,
      craftingRecipes: RECIPES,
      gameOver: false,
      lastUpdateTime: Date.now(),
      itemRegenTimers: ItemRegenSystem.initializeTimers(),
    };

    return gameState;
  }

  /**
   * Saves the current game state to browser LocalStorage
   * Serializes the entire game state to JSON
   * 
   * @param state The game state to save
   */
  static saveState(state: GameState): void {
    try {
      const serialized = JSON.stringify(state);
      localStorage.setItem(this.STORAGE_KEY, serialized);
    } catch (error) {
      console.warn('Failed to save game state to LocalStorage:', error);
    }
  }

  /**
   * Loads game state from browser LocalStorage
   * Deserializes JSON back to GameState object
   * 
   * @returns The loaded GameState, or null if no save exists or loading fails
   */
  static loadState(): GameState | null {
    try {
      const serialized = localStorage.getItem(this.STORAGE_KEY);
      
      if (!serialized) {
        return null;
      }

      const state = JSON.parse(serialized) as GameState;
      
      // Validate that the loaded state has the required structure
      if (!this.isValidGameState(state)) {
        console.warn('Loaded game state is invalid, returning null');
        return null;
      }

      return state;
    } catch (error) {
      console.warn('Failed to load game state from LocalStorage:', error);
      return null;
    }
  }

  /**
   * Resets the game by initializing a new game and saving it
   * This clears any existing save data
   * 
   * @returns A new GameState with default values
   */
  static resetGame(): GameState {
    const newState = this.initializeNewGame();
    this.saveState(newState);
    return newState;
  }

  /**
   * Validates that a loaded object has the structure of a GameState
   * This helps prevent crashes from corrupted save data
   * 
   * @param state The object to validate
   * @returns True if the object appears to be a valid GameState
   */
  private static isValidGameState(state: any): state is GameState {
    return (
      state &&
      typeof state === 'object' &&
      state.character &&
      typeof state.character === 'object' &&
      state.character.position &&
      typeof state.character.position.x === 'number' &&
      typeof state.character.position.y === 'number' &&
      state.character.inventory &&
      Array.isArray(state.character.inventory.items) &&
      typeof state.character.inventory.maxCapacity === 'number' &&
      state.character.stats &&
      typeof state.character.stats.hunger === 'number' &&
      typeof state.character.stats.sleep === 'number' &&
      typeof state.character.stats.happiness === 'number' &&
      typeof state.character.money === 'number' &&
      Array.isArray(state.map) &&
      Array.isArray(state.craftingRecipes) &&
      typeof state.gameOver === 'boolean' &&
      typeof state.lastUpdateTime === 'number' &&
      Array.isArray(state.itemRegenTimers)
    );
  }
}
