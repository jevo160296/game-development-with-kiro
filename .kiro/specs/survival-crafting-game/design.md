# Design Document: Survival Crafting Game

## Overview

This design describes a 2D web-based survival crafting game built with TypeScript, HTML5 Canvas for rendering, and a component-based architecture. The game features real-time character movement, an inventory system, item crafting mechanics, a trading system, and survival stat management with game-over conditions.

The architecture separates concerns into distinct systems: rendering, game state management, input handling, and game logic. This allows for maintainable code and easy testing of individual components.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                     Game Engine                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Renderer   │  │  Game State  │  │Input Handler │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────┘
                          │
        ┌─────────────────┼─────────────────┐
        │                 │                 │
┌───────▼──────┐  ┌──────▼──────┐  ┌──────▼──────┐
│   Movement   │  │  Inventory  │  │   Survival  │
│    System    │  │   System    │  │   System    │
└──────────────┘  └─────────────┘  └─────────────┘
        │                 │                 │
        └─────────────────┼─────────────────┘
                          │
                  ┌───────▼────────┐
                  │  Store System  │
                  └────────────────┘
```

### Technology Stack

- **TypeScript**: Type-safe game logic and state management
- **HTML5 Canvas**: 2D rendering
- **Browser LocalStorage**: Game state persistence
- **Vite**: Build tool and development server

### Game Loop

The game runs on a standard game loop pattern:
1. Process input
2. Update game state (movement, stats, time)
3. Render current state
4. Request next animation frame

Target: 60 FPS with delta time for consistent behavior across frame rates.

## Components and Interfaces

### Core Data Structures

```typescript
interface Position {
  x: number;
  y: number;
}

interface Character {
  position: Position;
  inventory: Inventory;
  stats: SurvivalStats;
  money: number;
}

interface SurvivalStats {
  hunger: number;    // 0-100
  sleep: number;     // 0-100
  happiness: number; // 0-100
}

interface Item {
  id: string;
  name: string;
  type: ItemType;
  sellValue: number;
  buyValue: number;
  statEffect?: StatEffect;
}

enum ItemType {
  Collectible = "collectible",
  Crafted = "crafted",
  Food = "food",
  Housing = "housing",
  Clothes = "clothes"
}

interface StatEffect {
  hunger?: number;
  sleep?: number;
  happiness?: number;
}

interface Inventory {
  items: Item[];
  maxCapacity: number;
}

interface CraftingRecipe {
  inputs: string[];  // Item IDs
  output: string;    // Item ID
}

interface MapTile {
  type: TileType;
  passable: boolean;
  item?: Item;
}

enum TileType {
  Ground = "ground",
  Wall = "wall",
  Store = "store",
  Road = "road"
}

interface GameState {
  character: Character;
  map: MapTile[][];
  craftingRecipes: CraftingRecipe[];
  gameOver: boolean;
  lastUpdateTime: number;
}
```

### Movement System

```typescript
class MovementSystem {
  canMove(position: Position, direction: Direction, map: MapTile[][]): boolean
  move(character: Character, direction: Direction, map: MapTile[][]): Position
  isWithinBounds(position: Position, map: MapTile[][]): boolean
}
```

**Responsibilities:**
- Validate movement requests against map boundaries
- Check tile passability
- Calculate new positions based on direction input
- Prevent movement through walls or out of bounds

### Inventory System

```typescript
class InventorySystem {
  addItem(inventory: Inventory, item: Item): boolean
  removeItem(inventory: Inventory, itemId: string): boolean
  hasSpace(inventory: Inventory): boolean
  findItem(inventory: Inventory, itemId: string): Item | undefined
  getItemCount(inventory: Inventory): number
}
```

**Responsibilities:**
- Add items with capacity checking
- Remove items by ID
- Query inventory state
- Enforce maximum capacity limits

### Crafting System

```typescript
class CraftingSystem {
  craft(inventory: Inventory, itemIds: string[], recipes: CraftingRecipe[]): CraftResult
  findRecipe(itemIds: string[], recipes: CraftingRecipe[]): CraftingRecipe | undefined
  hasRequiredItems(inventory: Inventory, recipe: CraftingRecipe): boolean
}

interface CraftResult {
  success: boolean;
  craftedItem?: Item;
  message: string;
}
```

**Responsibilities:**
- Match item combinations to recipes
- Validate inventory contains required items
- Execute crafting (remove inputs, add output)
- Provide feedback on crafting attempts

### Store System

```typescript
class StoreSystem {
  sellItem(character: Character, itemId: string): boolean
  buyItem(character: Character, item: Item): boolean
  canAfford(money: number, item: Item): boolean
  isAtStore(position: Position, map: MapTile[][]): boolean
}
```

**Responsibilities:**
- Handle buying and selling transactions
- Validate money availability
- Check if character is at store location
- Update character money and inventory

### Survival System

```typescript
class SurvivalSystem {
  updateStats(stats: SurvivalStats, deltaTime: number): SurvivalStats
  consumeItem(stats: SurvivalStats, item: Item): SurvivalStats
  isDead(stats: SurvivalStats): boolean
  clampStats(stats: SurvivalStats): SurvivalStats
}
```

**Responsibilities:**
- Decrease sleep and happiness over time
- Decrease hunger when sleep or happiness is 0
- Apply item effects to stats
- Clamp stats to 0-100 range
- Check for death condition (hunger = 0)

### Renderer

```typescript
class Renderer {
  renderMap(map: MapTile[][], canvas: HTMLCanvasElement): void
  renderCharacter(character: Character, canvas: HTMLCanvasElement): void
  renderUI(character: Character, canvas: HTMLCanvasElement): void
  renderInventory(inventory: Inventory, canvas: HTMLCanvasElement): void
  renderGameOver(canvas: HTMLCanvasElement): void
}
```

**Responsibilities:**
- Draw map tiles with appropriate sprites/colors
- Draw character at current position
- Draw UI overlays (stats, money, inventory)
- Draw game over screen

### Game State Manager

```typescript
class GameStateManager {
  saveState(state: GameState): void
  loadState(): GameState | null
  initializeNewGame(): GameState
  resetGame(): GameState
}
```

**Responsibilities:**
- Serialize game state to JSON
- Save to browser LocalStorage
- Load and deserialize from LocalStorage
- Initialize default game state
- Handle game reset

## Data Models

### Map Generation

The map is a 2D grid of tiles. For the initial implementation:
- Size: 30x30 tiles
- Tile size: 32x32 pixels
- Store location: Fixed at position (15, 15) - center of map
- Items spawn at random passable locations
- Walls form the boundary and some interior obstacles

```typescript
interface MapConfig {
  width: number;
  height: number;
  tileSize: number;
  storePosition: Position;
  itemSpawnCount: number;
}
```

### Item Database

Items are defined in a static configuration:

```typescript
const ITEMS: Record<string, Item> = {
  "stick": { id: "stick", name: "Stick", type: ItemType.Collectible, sellValue: 5, buyValue: 0 },
  "stone": { id: "stone", name: "Stone", type: ItemType.Collectible, sellValue: 5, buyValue: 0 },
  "axe": { id: "axe", name: "Axe", type: ItemType.Crafted, sellValue: 20, buyValue: 0 },
  "food": { 
    id: "food", 
    name: "Food", 
    type: ItemType.Food, 
    sellValue: 0, 
    buyValue: 10,
    statEffect: { hunger: 30 }
  },
  "bed": { 
    id: "bed", 
    name: "Bed", 
    type: ItemType.Housing, 
    sellValue: 0, 
    buyValue: 15,
    statEffect: { sleep: 40 }
  },
  "shirt": { 
    id: "shirt", 
    name: "Shirt", 
    type: ItemType.Clothes, 
    sellValue: 0, 
    buyValue: 12,
    statEffect: { happiness: 35 }
  }
};
```

### Crafting Recipes

```typescript
const RECIPES: CraftingRecipe[] = [
  { inputs: ["stick", "stone"], output: "axe" },
  { inputs: ["stick", "stick"], output: "wood_bundle" },
  // Additional recipes...
];
```

### Survival Stats Configuration

```typescript
const SURVIVAL_CONFIG = {
  initialHunger: 100,
  initialSleep: 100,
  initialHappiness: 100,
  sleepDecayRate: 2,      // points per second
  happinessDecayRate: 1.5, // points per second
  hungerDecayRate: 3,      // points per second when sleep or happiness is 0
  hungerDecayRateBoth: 5   // points per second when both are 0
};
```

## Correctness Properties


A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Movement Properties

**Property 1: Valid movement updates position**
*For any* valid starting position and direction, when movement is applied, the character position should change by exactly one tile in the specified direction.
**Validates: Requirements 1.1**

**Property 2: Movement validation prevents invalid positions**
*For any* position and direction, if the target position is impassable (wall, boundary, or out of bounds), movement should be rejected and the character position should remain unchanged.
**Validates: Requirements 1.2, 1.4**

### Inventory Properties

**Property 3: Item collection is atomic**
*For any* character at a position with an item, when the item is collected, it should be removed from the map and added to inventory in a single atomic operation.
**Validates: Requirements 2.1, 2.2**

**Property 4: Inventory capacity is never exceeded**
*For any* sequence of inventory operations (add, remove, craft, buy, sell), the inventory size should never exceed the maximum capacity.
**Validates: Requirements 3.3**

### Crafting Properties

**Property 5: Recipe matching is deterministic**
*For any* set of item IDs, recipe matching should return the same recipe (or no recipe) consistently.
**Validates: Requirements 4.1**

**Property 6: Valid crafting transforms inventory correctly**
*For any* valid recipe and inventory containing the required items, crafting should remove all input items and add exactly one output item.
**Validates: Requirements 4.2**

**Property 7: Invalid crafting preserves state**
*For any* invalid item combination, attempting to craft should leave the inventory completely unchanged.
**Validates: Requirements 4.3**

**Property 8: Crafting provides feedback**
*For any* crafting attempt, the result should indicate success or failure with an appropriate message.
**Validates: Requirements 4.4**

### Store Properties

**Property 9: Selling transforms state correctly**
*For any* item in inventory, selling it should remove the item from inventory and increase money by exactly the item's sell value.
**Validates: Requirements 5.2**

**Property 10: Buying with sufficient funds succeeds**
*For any* item and character with money >= item cost, purchasing should decrease money by the item's cost and add the item to inventory.
**Validates: Requirements 5.3**

**Property 11: Buying with insufficient funds preserves state**
*For any* item and character with money < item cost, attempting to purchase should leave both money and inventory unchanged.
**Validates: Requirements 5.4**

### Survival Stats Properties

**Property 12: Stats are always bounded**
*For any* game state and any operation (time update, item consumption, initialization), all survival stats (hunger, sleep, happiness) should remain within the range [0, 100].
**Validates: Requirements 6.1, 7.4**

**Property 13: Time decay reduces stats**
*For any* positive time delta, updating stats should decrease sleep and happiness by the expected amount based on decay rates.
**Validates: Requirements 6.2**

**Property 14: Zero sleep triggers hunger decay**
*For any* game state where sleep = 0 and time passes, hunger should decrease over time.
**Validates: Requirements 6.3**

**Property 15: Zero happiness triggers hunger decay**
*For any* game state where happiness = 0 and time passes, hunger should decrease over time.
**Validates: Requirements 6.4**

**Property 16: Consuming food increases hunger**
*For any* food item with a hunger stat effect, consuming it should increase hunger by the specified amount (clamped to 100) and remove the item from inventory.
**Validates: Requirements 7.1**

**Property 17: Using housing increases sleep**
*For any* housing item with a sleep stat effect, using it should increase sleep by the specified amount (clamped to 100) and remove the item from inventory.
**Validates: Requirements 7.2**

**Property 18: Using clothes increases happiness**
*For any* clothes item with a happiness stat effect, using it should increase happiness by the specified amount (clamped to 100) and remove the item from inventory.
**Validates: Requirements 7.3**

### Game Over Properties

**Property 19: Zero hunger triggers game over**
*For any* game state, when hunger reaches 0, the gameOver flag should be set to true.
**Validates: Requirements 8.1**

**Property 20: Game over halts gameplay**
*For any* game state where gameOver is true, no game state mutations should be allowed (movement, crafting, buying, selling should all be rejected).
**Validates: Requirements 8.2**

### Persistence Properties

**Property 21: Save-load round trip preserves state**
*For any* valid game state, saving to storage and then loading should produce an equivalent game state with the same character position, inventory contents, money, and survival stats.
**Validates: Requirements 9.1, 9.2**

## Error Handling

### Movement Errors
- **Out of bounds**: Return current position, no state change
- **Impassable tile**: Return current position, no state change
- **Invalid direction**: Return current position, no state change

### Inventory Errors
- **Capacity exceeded**: Reject operation, return false/error
- **Item not found**: Return undefined/null, no state change
- **Invalid item ID**: Return undefined/null, no state change

### Crafting Errors
- **No matching recipe**: Return failure result with message "No recipe found"
- **Missing required items**: Return failure result with message "Missing required items"
- **Inventory full**: Return failure result with message "Inventory full"

### Store Errors
- **Insufficient funds**: Reject purchase, return false, no state change
- **Not at store**: Reject transaction, return false, no state change
- **Inventory full**: Reject purchase, return false, no state change
- **Item not in inventory**: Reject sale, return false, no state change

### Survival Errors
- **Invalid stat value**: Clamp to [0, 100] range
- **Negative time delta**: Treat as 0, no decay

### Persistence Errors
- **Corrupted save data**: Initialize new game with defaults
- **Missing save data**: Initialize new game with defaults
- **LocalStorage unavailable**: Continue without persistence, log warning

## Testing Strategy

### Dual Testing Approach

This game will use both unit tests and property-based tests for comprehensive coverage:

**Unit Tests** focus on:
- Specific examples of game mechanics (e.g., crafting stick + stone = axe)
- Edge cases (e.g., inventory at exactly max capacity, stats at exactly 0 or 100)
- Error conditions (e.g., buying with $0, crafting with empty inventory)
- Integration points (e.g., game loop coordination, renderer calls)

**Property-Based Tests** focus on:
- Universal properties that hold for all inputs (e.g., stats always 0-100)
- State transformations (e.g., any valid crafting removes inputs and adds output)
- Invariants (e.g., inventory never exceeds capacity)
- Round-trip properties (e.g., save-load preserves state)

Together, unit tests catch concrete bugs in specific scenarios, while property tests verify general correctness across a wide range of inputs.

### Property-Based Testing Configuration

**Library**: We'll use **fast-check** for TypeScript property-based testing.

**Configuration**:
- Minimum 100 iterations per property test (due to randomization)
- Each property test must reference its design document property
- Tag format: `// Feature: survival-crafting-game, Property N: [property text]`
- Each correctness property must be implemented by a single property-based test

**Example Property Test Structure**:
```typescript
import fc from 'fast-check';

describe('Movement Properties', () => {
  it('Property 2: Movement validation prevents invalid positions', () => {
    // Feature: survival-crafting-game, Property 2: Movement validation prevents invalid positions
    fc.assert(
      fc.property(
        fc.record({
          x: fc.integer({ min: 0, max: 29 }),
          y: fc.integer({ min: 0, max: 29 })
        }),
        fc.constantFrom('up', 'down', 'left', 'right'),
        (position, direction) => {
          const map = createTestMap();
          const originalPos = { ...position };
          
          // If target is impassable, position should not change
          const newPos = movementSystem.move(position, direction, map);
          const targetPassable = isTargetPassable(position, direction, map);
          
          if (!targetPassable) {
            expect(newPos).toEqual(originalPos);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Test Organization

```
tests/
├── unit/
│   ├── movement.test.ts
│   ├── inventory.test.ts
│   ├── crafting.test.ts
│   ├── store.test.ts
│   ├── survival.test.ts
│   └── persistence.test.ts
├── property/
│   ├── movement.property.test.ts
│   ├── inventory.property.test.ts
│   ├── crafting.property.test.ts
│   ├── store.property.test.ts
│   ├── survival.property.test.ts
│   └── persistence.property.test.ts
└── integration/
    ├── game-loop.test.ts
    └── full-game.test.ts
```

### Testing Priorities

1. **Critical Path**: Survival stats, game over conditions, stat decay
2. **Core Mechanics**: Movement, inventory, crafting, store
3. **Persistence**: Save/load functionality
4. **Edge Cases**: Boundary conditions, capacity limits, zero values
5. **Integration**: Game loop, system coordination

### Mocking Strategy

- **Canvas/Renderer**: Mock for unit tests, test rendering logic separately
- **LocalStorage**: Mock with in-memory implementation for tests
- **Time**: Use controllable time source for deterministic stat decay tests
- **Random**: Seed random number generator for reproducible map generation tests
