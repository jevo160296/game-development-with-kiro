# SVG Assets for Items

This document explains how the game uses SVG files to render items on the map.

## Overview

Each item in the game can have an associated SVG file that will be rendered on the map instead of a colored square. The SVG files are stored in `public/assets/items/` and are automatically loaded and cached by the Renderer.

## File Structure

```
public/
└── assets/
    └── items/
        ├── stick.svg
        ├── stone.svg
        ├── axe.svg
        ├── wood_bundle.svg
        ├── food.svg
        ├── bed.svg
        └── shirt.svg
```

## How It Works

1. **Item Configuration**: Each item in `src/config/items.ts` has an optional `svgPath` property pointing to its SVG file:
   ```typescript
   stick: {
     id: 'stick',
     name: 'Stick',
     type: ItemType.Collectible,
     sellValue: 5,
     buyValue: 0,
     svgPath: '/assets/items/stick.svg',  // Path to SVG
   }
   ```

2. **Preloading**: When the Renderer is initialized, it automatically preloads all SVG images defined in the items configuration.

3. **Rendering**: When rendering items on the map:
   - If an SVG is loaded and available, it's drawn on the tile
   - If the SVG is not loaded or unavailable, a colored square fallback is used
   - SVGs are rendered at half the tile size for better visibility

4. **Caching**: SVG images are cached after loading to improve performance.

## Adding a New Item with SVG

1. **Create the SVG file** in `public/assets/items/`:
   - Use a 100x100 viewBox for consistency
   - Keep the design simple and recognizable at small sizes
   - Use appropriate colors that match the item's theme

2. **Update the item configuration** in `src/config/items.ts`:
   ```typescript
   new_item: {
     id: 'new_item',
     name: 'New Item',
     type: ItemType.Collectible,
     sellValue: 10,
     buyValue: 0,
     svgPath: '/assets/items/new_item.svg',  // Add this line
   }
   ```

3. **Test**: Run `npm run dev` and verify the item appears correctly on the map.

## SVG Guidelines

- **ViewBox**: Use `viewBox="0 0 100 100"` for consistency
- **Size**: Keep file size small (under 5KB recommended)
- **Colors**: Use web-safe colors that are visible on the green grass background
- **Simplicity**: Designs should be recognizable when rendered at 16-24 pixels
- **Stroke Width**: Use stroke-width of 1-2 for clarity at small sizes

## Example SVG Template

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <!-- Your item design here -->
  <circle cx="50" cy="50" r="30" fill="#FF6347" stroke="#DC143C" stroke-width="2"/>
</svg>
```

## Fallback Behavior

If an SVG file is missing or fails to load:
- The game will render a colored square instead
- The color is determined by the item's ID (see `getItemColorById` in Renderer)
- No error is thrown - the game continues to work normally

## Performance Notes

- SVG images are loaded asynchronously
- Images are cached after first load
- Multiple instances of the same item share the same cached image
- The fallback colored square is used until the SVG loads
