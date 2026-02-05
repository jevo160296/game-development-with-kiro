# Survival Crafting Game

A 2D web-based survival crafting game built with TypeScript, HTML5 Canvas, and Vite.

## Features

- Character movement and exploration
- Item collection and inventory management
- Crafting system with recipes
- Store for buying and selling items
- Survival stats (hunger, sleep, happiness)
- Game over conditions
- State persistence with browser storage

## Project Structure

```
survival-crafting-game/
├── src/
│   ├── config/          # Game configuration (items, recipes, survival)
│   ├── systems/         # Game systems (movement, inventory, crafting, etc.)
│   └── types/           # TypeScript type definitions
├── tests/
│   ├── unit/            # Unit tests
│   ├── property/        # Property-based tests
│   └── integration/     # Integration tests
└── dist/                # Build output
```

## Setup

1. Install dependencies:
```bash
npm install
```

2. Run development server:
```bash
npm run dev
```

3. Run tests:
```bash
npm test
```

4. Build for production:
```bash
npm run build
```

## Testing

This project uses a dual testing approach:

- **Unit Tests**: Test specific examples, edge cases, and error conditions
- **Property-Based Tests**: Test universal properties across many inputs using fast-check

Run tests with:
```bash
npm test
```

Run tests with UI:
```bash
npm run test:ui
```

## Technology Stack

- **TypeScript**: Type-safe game logic
- **Vite**: Build tool and dev server
- **HTML5 Canvas**: 2D rendering
- **Vitest**: Test framework
- **fast-check**: Property-based testing library
