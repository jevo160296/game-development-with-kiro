/**
 * Main entry point for the survival crafting game
 * 
 * This file initializes the game when loaded in a browser:
 * - Gets the canvas element from the DOM
 * - Creates a GameLoop instance
 * - Starts the game loop
 * 
 * Requirements: All requirements (16.1)
 */

import { GameLoop } from './systems/GameLoop';

// Export all types for external use
export * from './types';

// Export all configurations
export { ITEMS, ITEM_REGEN_CONFIG } from './config/items';
export type { ItemRegenConfig } from './config/items';
export { RECIPES } from './config/recipes';
export { SURVIVAL_CONFIG } from './config/survival';
export { MAP_CONFIG } from './config/map';

// Export game systems
export { MovementSystem } from './systems/MovementSystem';
export { InventorySystem } from './systems/InventorySystem';
export { CraftingSystem } from './systems/CraftingSystem';
export { StoreSystem } from './systems/StoreSystem';
export { SurvivalSystem } from './systems/SurvivalSystem';
export { GameManager } from './systems/GameManager';
export { MapGenerator } from './systems/MapGenerator';
export { InputHandler } from './systems/InputHandler';
export type { MovementCallback, UICallback } from './systems/InputHandler';
export { Renderer } from './systems/Renderer';
export { GameStateManager } from './systems/GameStateManager';
export { GameLoop } from './systems/GameLoop';
export { ItemRegenSystem } from './systems/ItemRegenSystem';

/**
 * Initialize and start the game
 * This function is called when the DOM is ready
 */
function initGame(): void {
  // Get the canvas element
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  
  if (!canvas) {
    console.error('Canvas element not found!');
    showError('Failed to initialize game: Canvas element not found');
    return;
  }

  // Hide loading message
  const loadingElement = document.getElementById('loading');
  if (loadingElement) {
    loadingElement.style.display = 'none';
  }

  try {
    // Create and start the game loop
    const gameLoop = new GameLoop(canvas);
    gameLoop.start();

    console.log('Game started successfully!');
  } catch (error) {
    console.error('Failed to start game:', error);
    showError(`Failed to start game: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Display an error message to the user
 */
function showError(message: string): void {
  const loadingElement = document.getElementById('loading');
  if (loadingElement) {
    loadingElement.innerHTML = `<div class="error">${message}</div>`;
    loadingElement.style.display = 'block';
  }
}

// Wait for DOM to be ready before initializing the game
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGame);
} else {
  // DOM is already ready
  initGame();
}
