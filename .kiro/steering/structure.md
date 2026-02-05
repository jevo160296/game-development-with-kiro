# Project Structure

## Directory Organization

```
survival-crafting-game/
├── src/
│   ├── config/          # Game configuration and data
│   ├── systems/         # Game logic systems (classes)
│   ├── types/           # TypeScript type definitions
│   └── index.ts         # Main entry point
├── tests/
│   ├── unit/            # Unit tests
│   ├── property/        # Property-based tests
│   └── integration/     # Integration tests
└── dist/                # Build output (generated)
```

## Architecture Patterns

### System-Based Architecture

Game logic is organized into independent system classes:
- `GameManager`: High-level game state and game over detection
- `InventorySystem`: Item management with capacity limits
- `MovementSystem`: Character movement and collision
- `CraftingSystem`: Recipe-based item crafting
- `StoreSystem`: Buying and selling items
- `SurvivalSystem`: Stat decay and death conditions

Each system is a class with focused responsibilities and pure methods where possible.

### Configuration Files

Static game data lives in `src/config/`:
- `items.ts`: Item database with all game items
- `recipes.ts`: Crafting recipe definitions
- `survival.ts`: Survival stat decay rates and initial values
- `map.ts`: Map generation configuration

### Type Definitions

All interfaces and enums are centralized in `src/types/index.ts`:
- Core types: `Position`, `Item`, `Character`, `GameState`
- Enums: `ItemType`, `TileType`, `Direction`
- Result types: `CraftResult`

## Code Conventions

### TypeScript

- Strict mode enabled with all linting rules
- Explicit return types on public methods
- JSDoc comments on all public interfaces and methods
- Interfaces for data structures, enums for fixed sets of values

### Naming

- PascalCase: Classes, interfaces, enums, types
- camelCase: Variables, functions, methods, properties
- UPPER_SNAKE_CASE: Constants and configuration objects
- kebab-case: File names for multi-word names

### Testing

- Test files use `.test.ts` suffix
- Property-based tests use `.property.test.ts` suffix
- Tests organized by type: unit, property, integration
- Test names describe behavior: "should [expected behavior] when [condition]"
