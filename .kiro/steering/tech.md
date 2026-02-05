# Technology Stack

## Core Technologies

- **TypeScript**: Strict mode enabled for type-safe game logic
- **Vite**: Build tool and development server
- **HTML5 Canvas**: 2D rendering (planned)
- **Browser Storage**: State persistence

## Testing Framework

- **Vitest**: Test runner with jsdom environment
- **fast-check**: Property-based testing library

### Testing Approach

This project uses a dual testing strategy:
- **Unit Tests**: Verify specific examples, edge cases, and error conditions
- **Property-Based Tests**: Validate universal properties across many inputs using fast-check

## Common Commands

```bash
# Development
npm run dev          # Start development server with hot reload

# Testing
npm test             # Run all tests in watch mode
npm run test:ui      # Run tests with interactive UI

# Building
npm run build        # TypeScript compilation + Vite production build
npm run preview      # Preview production build locally
```

## Configuration Files

- `tsconfig.json`: TypeScript strict mode, ES2020 target, bundler module resolution
- `vitest.config.ts`: Vitest with globals and jsdom environment
- `vite.config.ts`: Vite build configuration
- `package.json`: Type module, all dependencies are devDependencies
