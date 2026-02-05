# Game Over State Management

## Overview

The `GameManager` class provides game over detection and state management for the survival crafting game. It integrates with the `SurvivalSystem` to detect when the player's hunger reaches 0 and manages the `gameOver` flag in the game state.

## Usage in Game Loop

Here's how the GameManager should be integrated into the game loop:

```typescript
import { GameManager } from './systems/GameManager';
import { SurvivalSystem } from './systems/SurvivalSystem';
import { GameState } from './types';

// Initialize systems
const gameManager = new GameManager();
const survivalSystem = new SurvivalSystem();

// Game loop
function gameLoop(currentTime: number, gameState: GameState): GameState {
  // Calculate delta time
  const deltaTime = (currentTime - gameState.lastUpdateTime) / 1000;
  
  // Check if game is over before processing any actions
  if (!gameManager.canPerformActions(gameState)) {
    // Game is over - render game over screen and return
    return gameState;
  }
  
  // Process player input (movement, crafting, etc.)
  // ... handle input ...
  
  // Update survival stats based on time
  const updatedStats = survivalSystem.updateStats(
    gameState.character.stats,
    deltaTime
  );
  
  // Update game state with new stats
  let newState: GameState = {
    ...gameState,
    character: {
      ...gameState.character,
      stats: updatedStats
    },
    lastUpdateTime: currentTime
  };
  
  // Check for game over and update the flag
  newState = gameManager.updateGameOverState(newState);
  
  // If game just ended, trigger game over UI
  if (newState.gameOver && !gameState.gameOver) {
    // Game just ended - show game over screen
    console.log('Game Over!');
  }
  
  return newState;
}
```

## Key Methods

### `isGameOver(state: GameState): boolean`

Checks if the game is over based on the current game state. Returns `true` when the character's hunger reaches 0.

```typescript
if (gameManager.isGameOver(gameState)) {
  console.log('Character has died!');
}
```

### `updateGameOverState(state: GameState): GameState`

Updates the `gameOver` flag in the game state based on survival stats. Should be called after updating survival stats in the game loop.

```typescript
// After updating stats
gameState = gameManager.updateGameOverState(gameState);
```

### `canPerformActions(state: GameState): boolean`

Checks if gameplay actions should be allowed. Returns `false` when the game is over, preventing movement, crafting, buying, and selling.

```typescript
// Before processing player input
if (gameManager.canPerformActions(gameState)) {
  // Process movement, crafting, etc.
} else {
  // Show game over screen
}
```

## Integration with Other Systems

When implementing other game systems (movement, crafting, store), they should check `canPerformActions()` before executing:

```typescript
// In MovementSystem
move(character: Character, direction: Direction, map: MapTile[][], gameState: GameState): Position {
  if (!gameManager.canPerformActions(gameState)) {
    return character.position; // No movement when game is over
  }
  // ... normal movement logic ...
}

// In CraftingSystem
craft(inventory: Inventory, itemIds: string[], recipes: CraftingRecipe[], gameState: GameState): CraftResult {
  if (!gameManager.canPerformActions(gameState)) {
    return { success: false, message: 'Cannot craft - game is over' };
  }
  // ... normal crafting logic ...
}
```

## Requirements Validation

This implementation satisfies:

- **Requirement 8.1**: Game over is triggered when hunger reaches 0 (via `isGameOver()` and `updateGameOverState()`)
- **Requirement 8.2**: Game over halts all gameplay (via `canPerformActions()` returning false)

## Testing

The GameManager is fully tested with unit tests covering:
- Game over detection when hunger reaches 0
- Game over state updates
- Action blocking when game is over
- Integration scenarios for the complete game over workflow

See `tests/unit/gameManager.test.ts` for complete test coverage.
