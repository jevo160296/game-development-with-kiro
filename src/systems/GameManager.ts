import { GameState } from '../types';
import { SurvivalSystem } from './SurvivalSystem';

/**
 * GameManager handles high-level game state management including game over detection
 */
export class GameManager {
  private survivalSystem: SurvivalSystem;

  constructor() {
    this.survivalSystem = new SurvivalSystem();
  }

  /**
   * Checks if the game is over based on the current game state
   * Game over occurs when hunger reaches 0
   * 
   * @param state - Current game state
   * @returns true if game is over, false otherwise
   */
  isGameOver(state: GameState): boolean {
    return this.survivalSystem.isDead(state.character.stats);
  }

  /**
   * Updates the game over flag in the game state based on survival stats
   * This should be called after updating survival stats in the game loop
   * 
   * @param state - Current game state
   * @returns Updated game state with gameOver flag set appropriately
   */
  updateGameOverState(state: GameState): GameState {
    const gameOver = this.isGameOver(state);
    
    // Only update if the state has changed
    if (state.gameOver !== gameOver) {
      return {
        ...state,
        gameOver
      };
    }
    
    return state;
  }

  /**
   * Checks if gameplay actions should be allowed
   * When game is over, no actions (movement, crafting, buying, selling) should be processed
   * 
   * @param state - Current game state
   * @returns true if actions are allowed, false if game is over
   */
  canPerformActions(state: GameState): boolean {
    return !state.gameOver;
  }
}
