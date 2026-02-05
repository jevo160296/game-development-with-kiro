# Implementation Plan: Survival Crafting Game

## Overview

This implementation plan breaks down the survival crafting game into incremental coding tasks. Each task builds on previous work, starting with core data structures and systems, then adding game mechanics, and finally integrating everything into a playable game with persistence and UI.

## Tasks

- [x] 1. Set up project structure and core types
  - Initialize TypeScript project with Vite
  - Create directory structure (src/systems, src/types, src/config, tests/)
  - Define core TypeScript interfaces (Position, Character, Item, GameState, etc.)
  - Set up fast-check for property-based testing
  - Configure test framework (Vitest or Jest)
  - _Requirements: Foundation for all requirements_

- [x] 2. Implement Movement System
  - [x] 2.1 Create MovementSystem class with movement logic
    - Implement canMove() to validate movement against map boundaries and passability
    - Implement move() to calculate new positions
    - Implement isWithinBounds() for boundary checking
    - _Requirements: 1.1, 1.2, 1.4_
  
  - [x]* 2.2 Write property test for valid movement
    - **Property 1: Valid movement updates position**
    - **Validates: Requirements 1.1**
  
  - [x]* 2.3 Write property test for movement validation
    - **Property 2: Movement validation prevents invalid positions**
    - **Validates: Requirements 1.2, 1.4**
  
  - [x]* 2.4 Write unit tests for movement edge cases
    - Test movement at map boundaries
    - Test movement into walls
    - Test movement in all four directions
    - _Requirements: 1.1, 1.2, 1.4_

- [x] 3. Implement Inventory System
  - [x] 3.1 Create InventorySystem class
    - Implement addItem() with capacity checking
    - Implement removeItem() by item ID
    - Implement hasSpace() to check capacity
    - Implement findItem() and getItemCount() query methods
    - _Requirements: 2.1, 2.2, 3.3, 3.4_
  
  - [x]* 3.2 Write property test for item collection
    - **Property 3: Item collection is atomic**
    - **Validates: Requirements 2.1, 2.2**
  
  - [x]* 3.3 Write property test for inventory capacity
    - **Property 4: Inventory capacity is never exceeded**
    - **Validates: Requirements 3.3**
  
  - [x]* 3.4 Write unit tests for inventory operations
    - Test adding items to empty inventory
    - Test adding items to full inventory
    - Test removing existing and non-existing items
    - _Requirements: 2.1, 2.2, 3.3_

- [x] 4. Implement Crafting System
  - [x] 4.1 Create item database and crafting recipes
    - Define ITEMS configuration with all item types
    - Define RECIPES array with crafting combinations
    - _Requirements: 4.1, 4.2_
  
  - [x] 4.2 Create CraftingSystem class
    - Implement findRecipe() to match item combinations
    - Implement hasRequiredItems() to validate inventory
    - Implement craft() to execute crafting transaction
    - _Requirements: 4.1, 4.2, 4.3, 4.4_
  
  - [x]* 4.3 Write property test for recipe matching
    - **Property 5: Recipe matching is deterministic**
    - **Validates: Requirements 4.1**
  
  - [x]* 4.4 Write property test for valid crafting
    - **Property 6: Valid crafting transforms inventory correctly**
    - **Validates: Requirements 4.2**
  
  - [x]* 4.5 Write property test for invalid crafting
    - **Property 7: Invalid crafting preserves state**
    - **Validates: Requirements 4.3**
  
  - [x]* 4.6 Write property test for crafting feedback
    - **Property 8: Crafting provides feedback**
    - **Validates: Requirements 4.4**
  
  - [x]* 4.7 Write unit tests for specific recipes
    - Test stick + stone = axe
    - Test invalid combinations
    - Test crafting with missing items
    - _Requirements: 4.1, 4.2, 4.3_

- [x] 5. Checkpoint - Ensure core systems work
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement Store System
  - [x] 6.1 Create StoreSystem class
    - Implement sellItem() to convert items to money
    - Implement buyItem() to purchase items with money
    - Implement canAfford() to validate purchase ability
    - Implement isAtStore() to check character location
    - _Requirements: 5.2, 5.3, 5.4, 5.5_
  
  - [x]* 6.2 Write property test for selling
    - **Property 9: Selling transforms state correctly**
    - **Validates: Requirements 5.2**
  
  - [x]* 6.3 Write property test for buying with sufficient funds
    - **Property 10: Buying with sufficient funds succeeds**
    - **Validates: Requirements 5.3**
  
  - [x]* 6.4 Write property test for buying with insufficient funds
    - **Property 11: Buying with insufficient funds preserves state**
    - **Validates: Requirements 5.4**
  
  - [x]* 6.5 Write unit tests for store transactions
    - Test selling various items
    - Test buying with exact money amount
    - Test buying with insufficient money
    - Test store location validation
    - _Requirements: 5.2, 5.3, 5.4_

- [x] 7. Implement Survival System
  - [x] 7.1 Create survival configuration
    - Define SURVIVAL_CONFIG with decay rates and initial values
    - _Requirements: 6.1, 6.2, 6.3, 6.4_
  
  - [x] 7.2 Create SurvivalSystem class
    - Implement updateStats() for time-based decay
    - Implement consumeItem() to apply item effects
    - Implement isDead() to check game over condition
    - Implement clampStats() to enforce 0-100 bounds
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4, 8.1_
  
  - [x]* 7.3 Write property test for stat bounds
    - **Property 12: Stats are always bounded**
    - **Validates: Requirements 6.1, 7.4**
  
  - [x]* 7.4 Write property test for time decay
    - **Property 13: Time decay reduces stats**
    - **Validates: Requirements 6.2**
  
  - [x]* 7.5 Write property test for zero sleep hunger decay
    - **Property 14: Zero sleep triggers hunger decay**
    - **Validates: Requirements 6.3**
  
  - [x]* 7.6 Write property test for zero happiness hunger decay
    - **Property 15: Zero happiness triggers hunger decay**
    - **Validates: Requirements 6.4**
  
  - [x]* 7.7 Write property test for consuming food
    - **Property 16: Consuming food increases hunger**
    - **Validates: Requirements 7.1**
  
  - [x]* 7.8 Write property test for using housing
    - **Property 17: Using housing increases sleep**
    - **Validates: Requirements 7.2**
  
  - [x]* 7.9 Write property test for using clothes
    - **Property 18: Using clothes increases happiness**
    - **Validates: Requirements 7.3**
  
  - [x]* 7.10 Write unit test for accelerated hunger decay
    - Test hunger decay when both sleep and happiness are 0
    - _Requirements: 6.5_
  
  - [x]* 7.11 Write unit tests for survival edge cases
    - Test stat clamping at boundaries
    - Test consuming items at max stats
    - Test death condition at hunger = 0
    - _Requirements: 6.1, 7.4, 8.1_

- [x] 8. Implement Game Over Logic
  - [x] 8.1 Add game over state management
    - Add gameOver flag to GameState
    - Implement game over detection in game loop
    - _Requirements: 8.1, 8.2_
  
  - [x]* 8.2 Write property test for game over trigger
    - **Property 19: Zero hunger triggers game over**
    - **Validates: Requirements 8.1**
  
  - [x]* 8.3 Write property test for game over halt
    - **Property 20: Game over halts gameplay**
    - **Validates: Requirements 8.2**
  
  - [x]* 8.4 Write unit tests for game over scenarios
    - Test game over when hunger reaches 0
    - Test that operations are rejected after game over
    - _Requirements: 8.1, 8.2_

- [x] 9. Checkpoint - Ensure all game systems work
  - Ensure all tests pass, ask the user if questions arise.

- [x] 10. Implement Map Generation
  - [x] 10.1 Create map generation utilities
    - Implement createMap() to generate 30x30 tile grid
    - Place store at center position (15, 15)
    - Add boundary walls around map edges
    - Add some interior obstacles
    - _Requirements: 1.2, 1.4, 10.1_
  
  - [x] 10.2 Implement item spawning on map
    - Create spawnItems() to place collectible items at random passable locations
    - Ensure items don't spawn on walls or store
    - _Requirements: 2.1, 10.3_
  
  - [ ]* 10.3 Write unit tests for map generation
    - Test map dimensions
    - Test store placement
    - Test boundary walls
    - Test item spawning
    - _Requirements: 1.2, 1.4, 2.1_

- [~] 11. Implement Game State Manager
  - [ ] 11.1 Create GameStateManager class
    - Implement initializeNewGame() with default values
    - Implement saveState() to serialize to JSON
    - Implement loadState() to deserialize from LocalStorage
    - Implement resetGame() to restart
    - _Requirements: 9.1, 9.2, 9.3_
  
  - [ ]* 11.2 Write property test for save-load round trip
    - **Property 21: Save-load round trip preserves state**
    - **Validates: Requirements 9.1, 9.2**
  
  - [ ]* 11.3 Write unit test for new game initialization
    - Test that new game has default values when no save exists
    - _Requirements: 9.3_
  
  - [ ]* 11.4 Write unit tests for persistence edge cases
    - Test loading with corrupted data
    - Test loading with missing data
    - Test saving and loading complex game states
    - _Requirements: 9.1, 9.2, 9.3_

- [~] 12. Implement Renderer
  - [x] 12.1 Create Renderer class
    - Implement renderMap() to draw tiles with colors/sprites
    - Implement renderCharacter() to draw character sprite
    - Implement renderUI() for stats, money display
    - Implement renderInventory() for item list
    - Implement renderGameOver() for game over screen
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.5_
  
  - [ ]* 12.2 Write unit tests for renderer
    - Mock canvas context
    - Test that render methods are called with correct parameters
    - Test UI element positioning
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [~] 13. Implement Input Handler
  - [x] 13.1 Create InputHandler class
    - Set up keyboard event listeners for WASD/arrow keys
    - Implement key mapping to movement directions
    - Add event listeners for inventory interactions
    - Add event listeners for crafting UI
    - Add event listeners for store UI
    - _Requirements: 1.1, 4.1, 5.1_
  
  - [ ]* 13.2 Write unit tests for input handling
    - Test key press to direction mapping
    - Test input event handling
    - _Requirements: 1.1_

- [~] 14. Implement Game Loop
  - [x] 14.1 Create main game loop
    - Implement requestAnimationFrame loop
    - Calculate delta time between frames
    - Call updateStats() with delta time
    - Process input and update character position
    - Check for item collection at character position
    - Check for game over condition
    - Call renderer to draw current state
    - Target 60 FPS
    - _Requirements: 1.1, 1.3, 2.1, 6.2, 8.1, 10.5_
  
  - [ ]* 14.2 Write integration tests for game loop
    - Test that game loop coordinates all systems
    - Test that state updates propagate correctly
    - Test that game loop stops on game over
    - _Requirements: 1.1, 2.1, 6.2, 8.1, 8.2_

- [~] 15. Implement UI Overlays
  - [ ] 15.1 Create inventory UI overlay
    - Display list of items in inventory
    - Add click handlers for item selection
    - Show item details on selection
    - Add crafting interface with item selection
    - _Requirements: 3.1, 3.2, 4.1_
  
  - [ ] 15.2 Create store UI overlay
    - Display when character is at store location
    - Show available items for purchase with prices
    - Show sell interface for inventory items
    - Add buy/sell button handlers
    - _Requirements: 5.1, 5.2, 5.3_
  
  - [ ] 15.3 Create stats display
    - Show hunger, sleep, happiness bars
    - Show current money
    - Update in real-time as stats change
    - _Requirements: 6.6_
  
  - [ ] 15.4 Create game over overlay
    - Display game over message
    - Add restart button
    - _Requirements: 8.2, 8.3_

- [~] 16. Wire everything together
  - [x] 16.1 Create main entry point
    - Initialize canvas and rendering context
    - Create all system instances
    - Load or initialize game state
    - Set up input handlers
    - Start game loop
    - _Requirements: All requirements_
  
  - [ ]* 16.2 Write end-to-end integration tests
    - Test complete gameplay flow: move, collect, craft, sell, buy, consume
    - Test survival loop: stats decay, buying necessities, avoiding death
    - Test game over and restart
    - _Requirements: All requirements_

- [~] 17. Add HTML and styling
  - [ ] 17.1 Create index.html
    - Add canvas element
    - Add UI containers for overlays
    - Link to compiled TypeScript bundle
    - _Requirements: 10.1, 10.2, 10.3, 10.4_
  
  - [ ] 17.2 Add CSS styling
    - Style canvas and game container
    - Style UI overlays (inventory, store, stats)
    - Style buttons and interactive elements
    - Add responsive layout
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [ ] 18. Final checkpoint - Complete testing and polish
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at key milestones
- Property tests validate universal correctness properties across many inputs
- Unit tests validate specific examples, edge cases, and error conditions
- The implementation builds incrementally: core systems → game mechanics → integration → UI
