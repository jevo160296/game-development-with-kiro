# Map Generation Usage Guide

## Overview

The `MapGenerator` class provides utilities for creating and managing the game map. It generates a 30x30 tile grid with boundary walls, interior obstacles, a central store, and spawns collectible items.

## Basic Usage

```typescript
import { MapGenerator } from './systems/MapGenerator';

// Create a new map
const map = MapGenerator.createMap();

// Spawn collectible items on the map
MapGenerator.spawnItems(map);
```

## Map Features

### Map Structure
- **Dimensions**: 30x30 tiles (configurable via `MAP_CONFIG`)
- **Boundary Walls**: Impassable walls around all edges
- **Interior Obstacles**: Scattered wall clusters for variety
- **Store Location**: Fixed at center position (15, 15)
- **Ground Tiles**: Passable tiles for character movement

### Item Spawning
- **Item Types**: Sticks and stones (collectible items)
- **Spawn Count**: 10 items by default (configurable via `MAP_CONFIG.itemSpawnCount`)
- **Spawn Rules**:
  - Items only spawn on passable tiles
  - Items never spawn on walls
  - Items never spawn on the store tile
  - Each tile can have at most one item

## API Reference

### `MapGenerator.createMap(): MapTile[][]`

Creates a new game map with the configured dimensions.

**Returns**: A 2D array of `MapTile` objects representing the game world.

**Example**:
```typescript
const map = MapGenerator.createMap();
console.log(`Map size: ${map.length}x${map[0].length}`);
// Output: Map size: 30x30
```

### `MapGenerator.spawnItems(map: MapTile[][]): void`

Spawns collectible items at random passable locations on the map.

**Parameters**:
- `map`: The map to spawn items on (modified in place)

**Example**:
```typescript
const map = MapGenerator.createMap();
MapGenerator.spawnItems(map);

// Count items
let itemCount = 0;
for (const row of map) {
  for (const tile of row) {
    if (tile.item) itemCount++;
  }
}
console.log(`Items spawned: ${itemCount}`);
```

### `MapGenerator.isPassable(position: Position, map: MapTile[][]): boolean`

Checks if a position is passable (not a wall and within bounds).

**Parameters**:
- `position`: The position to check
- `map`: The game map

**Returns**: `true` if the position is passable, `false` otherwise.

**Example**:
```typescript
const map = MapGenerator.createMap();
const position = { x: 15, y: 15 };

if (MapGenerator.isPassable(position, map)) {
  console.log('Position is passable');
}
```

### `MapGenerator.getPassablePositions(map: MapTile[][]): Position[]`

Gets all passable positions on the map (excluding the store).

**Parameters**:
- `map`: The game map

**Returns**: Array of passable positions.

**Example**:
```typescript
const map = MapGenerator.createMap();
const passablePositions = MapGenerator.getPassablePositions(map);
console.log(`Passable tiles: ${passablePositions.length}`);

// Use for random character spawning
const randomIndex = Math.floor(Math.random() * passablePositions.length);
const spawnPosition = passablePositions[randomIndex];
```

## Integration with Other Systems

### With MovementSystem

```typescript
import { MapGenerator } from './systems/MapGenerator';
import { MovementSystem } from './systems/MovementSystem';

const map = MapGenerator.createMap();
const movementSystem = new MovementSystem();

let characterPosition = { x: 14, y: 14 };

// Try to move right
const newPosition = movementSystem.move(characterPosition, 'right', map);
console.log(`Moved from (${characterPosition.x}, ${characterPosition.y}) to (${newPosition.x}, ${newPosition.y})`);
```

### With Item Collection

```typescript
const map = MapGenerator.createMap();
MapGenerator.spawnItems(map);

const characterPosition = { x: 5, y: 5 };
const tile = map[characterPosition.y][characterPosition.x];

if (tile.item) {
  console.log(`Found ${tile.item.name}!`);
  // Add to inventory...
  tile.item = undefined; // Remove from map
}
```

### With StoreSystem

```typescript
import { MapGenerator } from './systems/MapGenerator';
import { StoreSystem } from './systems/StoreSystem';
import { MAP_CONFIG } from './config/map';

const map = MapGenerator.createMap();
const storeSystem = new StoreSystem();

// Check if character is at store
const characterPosition = MAP_CONFIG.storePosition;
const atStore = storeSystem.isAtStore(characterPosition, map);
console.log(`At store: ${atStore}`); // true
```

## Configuration

Map generation is configured via `MAP_CONFIG` in `src/config/map.ts`:

```typescript
export const MAP_CONFIG: MapConfig = {
  width: 30,           // Map width in tiles
  height: 30,          // Map height in tiles
  tileSize: 32,        // Tile size in pixels (for rendering)
  storePosition: { x: 15, y: 15 },  // Store location
  itemSpawnCount: 10,  // Number of items to spawn
};
```

## Testing

The MapGenerator is thoroughly tested with:
- **Unit tests**: `tests/unit/mapGenerator.test.ts`
- **Integration tests**: `tests/integration/mapIntegration.test.ts`

Run tests with:
```bash
npm test -- mapGenerator
```

## Map Layout Example

```
# = Wall
. = Ground (passable)
S = Store
i = Item

############################
#..........................#
#..i.......................#
#..........................#
#..........................#
#....#.....................#
#....#.....................#
#..........................#
#..........................#
#..........................#
#.........#................#
#..........................#
#..........................#
#..........................#
#..........................#
#..........S...#...........#
#..........................#
#..........................#
#..........................#
#..........................#
#.........#................#
#..........................#
#..........................#
#..........................#
#....#.....................#
#....#.....................#
#..........................#
#..........................#
#..........................#
############################
```

## Next Steps

The MapGenerator is ready to be integrated with:
1. **GameStateManager** (Task 11): Initialize game state with generated map
2. **Renderer** (Task 12): Render the map tiles visually
3. **Game Loop** (Task 14): Use map for collision detection and item collection
