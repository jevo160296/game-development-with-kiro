import { Character, Inventory, MapTile, TileType } from '../types';
import { MAP_CONFIG } from '../config/map';
import { ITEMS } from '../config/items';

/**
 * Renderer system for drawing the game state to an HTML5 canvas
 * 
 * Responsibilities:
 * - Draw map tiles with appropriate colors/sprites
 * - Draw character at current position
 * - Draw UI overlays (stats, money, inventory)
 * - Draw game over screen
 * - Load and cache SVG images for items
 */
export class Renderer {
  private readonly tileSize: number;
  private readonly mapWidth: number;
  private readonly mapHeight: number;
  private imageCache: Map<string, HTMLImageElement> = new Map();
  private loadingImages: Map<string, Promise<HTMLImageElement>> = new Map();

  constructor() {
    this.tileSize = MAP_CONFIG.tileSize;
    this.mapWidth = MAP_CONFIG.width;
    this.mapHeight = MAP_CONFIG.height;
    this.preloadItemImages();
  }

  /**
   * Preload all item SVG images
   */
  private preloadItemImages(): void {
    Object.values(ITEMS).forEach(item => {
      if (item.svgPath) {
        this.loadImage(item.svgPath);
      }
    });
  }

  /**
   * Load an image and cache it
   */
  private loadImage(path: string): Promise<HTMLImageElement> {
    // Return cached image if available
    if (this.imageCache.has(path)) {
      return Promise.resolve(this.imageCache.get(path)!);
    }

    // Return existing loading promise if in progress
    if (this.loadingImages.has(path)) {
      return this.loadingImages.get(path)!;
    }

    // Start loading the image
    const loadPromise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.imageCache.set(path, img);
        this.loadingImages.delete(path);
        resolve(img);
      };
      img.onerror = () => {
        this.loadingImages.delete(path);
        reject(new Error(`Failed to load image: ${path}`));
      };
      img.src = path;
    });

    this.loadingImages.set(path, loadPromise);
    return loadPromise;
  }

  /**
   * Render the map tiles with colors representing different tile types
   * 
   * @param map - The 2D array of map tiles
   * @param canvas - The HTML canvas element to draw on
   */
  renderMap(map: MapTile[][], canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Canvas context not available');
      return;
    }

    // Set canvas size to fit the map
    canvas.width = this.mapWidth * this.tileSize;
    canvas.height = this.mapHeight * this.tileSize;

    // Draw each tile
    for (let y = 0; y < map.length; y++) {
      for (let x = 0; x < map[y].length; x++) {
        const tile = map[y][x];
        const pixelX = x * this.tileSize;
        const pixelY = y * this.tileSize;

        // Set color based on tile type
        ctx.fillStyle = this.getTileColor(tile.type);
        ctx.fillRect(pixelX, pixelY, this.tileSize, this.tileSize);

        // Draw tile border for clarity
        ctx.strokeStyle = '#00000020';
        ctx.lineWidth = 1;
        ctx.strokeRect(pixelX, pixelY, this.tileSize, this.tileSize);

        // Draw item if present on this tile
        if (tile.item) {
          this.renderItem(ctx, tile.item.id, pixelX, pixelY);
        }
      }
    }
  }

  /**
   * Render the character sprite at its current position
   * 
   * @param character - The character to render
   * @param canvas - The HTML canvas element to draw on
   */
  renderCharacter(character: Character, canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Canvas context not available');
      return;
    }

    const pixelX = character.position.x * this.tileSize;
    const pixelY = character.position.y * this.tileSize;

    // Draw character as a circle
    ctx.fillStyle = '#FF6B6B';
    ctx.beginPath();
    ctx.arc(
      pixelX + this.tileSize / 2,
      pixelY + this.tileSize / 2,
      this.tileSize / 3,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Draw character outline
    ctx.strokeStyle = '#C92A2A';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  /**
   * Render UI elements including stats bars and money display
   * 
   * @param character - The character whose stats to display
   * @param canvas - The HTML canvas element to draw on
   */
  renderUI(character: Character, canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Canvas context not available');
      return;
    }

    const padding = 10;
    const barWidth = 200;
    const barHeight = 20;
    const barSpacing = 30;
    const startY = 10;

    // Draw semi-transparent background for UI
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(padding - 5, startY - 5, barWidth + 60, barSpacing * 3 + 40);

    // Draw hunger bar
    this.renderStatBar(
      ctx,
      'Hunger',
      character.stats.hunger,
      padding,
      startY,
      barWidth,
      barHeight,
      '#4CAF50'
    );

    // Draw sleep bar
    this.renderStatBar(
      ctx,
      'Sleep',
      character.stats.sleep,
      padding,
      startY + barSpacing,
      barWidth,
      barHeight,
      '#2196F3'
    );

    // Draw happiness bar
    this.renderStatBar(
      ctx,
      'Happiness',
      character.stats.happiness,
      padding,
      startY + barSpacing * 2,
      barWidth,
      barHeight,
      '#FFC107'
    );

    // Draw money
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(`Money: $${character.money}`, padding, startY + barSpacing * 3 + 10);
  }

  /**
   * Render the inventory UI showing all items
   * 
   * @param inventory - The inventory to display
   * @param canvas - The HTML canvas element to draw on
   */
  renderInventory(inventory: Inventory, canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Canvas context not available');
      return;
    }

    const startX = canvas.width - 220;
    const startY = 10;
    const width = 210;
    const itemHeight = 25;
    const padding = 10;

    // Draw background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    const backgroundHeight = Math.max(100, inventory.items.length * itemHeight + 60);
    ctx.fillRect(startX, startY, width, backgroundHeight);

    // Draw title
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 16px Arial';
    ctx.fillText('Inventory', startX + padding, startY + 25);

    // Draw capacity
    ctx.font = '12px Arial';
    ctx.fillStyle = '#CCCCCC';
    ctx.fillText(
      `${inventory.items.length}/${inventory.maxCapacity}`,
      startX + padding,
      startY + 45
    );

    // Draw items
    ctx.font = '14px Arial';
    inventory.items.forEach((item, index) => {
      const itemY = startY + 60 + index * itemHeight;
      
      // Draw item background (alternating colors)
      ctx.fillStyle = index % 2 === 0 ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(startX + 5, itemY - 15, width - 10, itemHeight);

      // Draw item name
      ctx.fillStyle = this.getItemColor(item.type);
      ctx.fillText(item.name, startX + padding, itemY);
    });

    // Draw "Empty" message if no items
    if (inventory.items.length === 0) {
      ctx.fillStyle = '#888888';
      ctx.font = 'italic 14px Arial';
      ctx.fillText('Empty', startX + padding, startY + 70);
    }
  }

  /**
   * Render the game over screen
   * 
   * @param canvas - The HTML canvas element to draw on
   */
  renderGameOver(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('Canvas context not available');
      return;
    }

    // Draw semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw "GAME OVER" text
    ctx.fillStyle = '#FF0000';
    ctx.font = 'bold 72px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 50);

    // Draw subtitle
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '24px Arial';
    ctx.fillText('You died of hunger', canvas.width / 2, canvas.height / 2 + 20);

    // Draw restart instruction
    ctx.font = '18px Arial';
    ctx.fillStyle = '#CCCCCC';
    ctx.fillText('Press R to restart', canvas.width / 2, canvas.height / 2 + 60);

    // Reset text alignment for other rendering
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  /**
   * Helper method to render a stat bar with label and value
   */
  private renderStatBar(
    ctx: CanvasRenderingContext2D,
    label: string,
    value: number,
    x: number,
    y: number,
    width: number,
    height: number,
    color: string
  ): void {
    // Draw label
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '14px Arial';
    ctx.fillText(label, x, y + 15);

    // Draw bar background
    ctx.fillStyle = '#333333';
    ctx.fillRect(x + 80, y, width - 80, height);

    // Draw bar fill (clamped to 0-100)
    const fillWidth = Math.max(0, Math.min(100, value)) / 100 * (width - 80);
    ctx.fillStyle = color;
    ctx.fillRect(x + 80, y, fillWidth, height);

    // Draw bar border
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 80, y, width - 80, height);

    // Draw value text
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '12px Arial';
    ctx.fillText(`${Math.round(value)}`, x + width + 5, y + 15);
  }

  /**
   * Helper method to render an item on a map tile
   */
  private renderItem(
    ctx: CanvasRenderingContext2D,
    itemId: string,
    x: number,
    y: number
  ): void {
    const centerX = x + this.tileSize / 2;
    const centerY = y + this.tileSize / 2;
    const size = this.tileSize / 2; // Slightly larger for SVG visibility

    const item = ITEMS[itemId];
    
    // Try to render SVG if available
    if (item?.svgPath) {
      const img = this.imageCache.get(item.svgPath);
      if (img && img.complete) {
        // Draw the SVG image centered on the tile
        ctx.drawImage(
          img,
          centerX - size / 2,
          centerY - size / 2,
          size,
          size
        );
        return;
      }
    }

    // Fallback to colored square if SVG not loaded or not available
    const fallbackSize = this.tileSize / 4;
    ctx.fillStyle = this.getItemColorById(itemId);
    ctx.fillRect(centerX - fallbackSize / 2, centerY - fallbackSize / 2, fallbackSize, fallbackSize);

    // Draw item border
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.strokeRect(centerX - fallbackSize / 2, centerY - fallbackSize / 2, fallbackSize, fallbackSize);
  }

  /**
   * Get the color for a tile type
   */
  private getTileColor(tileType: TileType): string {
    switch (tileType) {
      case TileType.Ground:
        return '#90EE90'; // Light green
      case TileType.Wall:
        return '#696969'; // Dark gray
      case TileType.Store:
        return '#FFD700'; // Gold
      case TileType.Road:
        return '#A9A9A9'; // Light gray
      default:
        return '#FFFFFF'; // White fallback
    }
  }

  /**
   * Get the color for an item type
   */
  private getItemColor(itemType: string): string {
    switch (itemType) {
      case 'collectible':
        return '#8B4513'; // Brown
      case 'crafted':
        return '#4169E1'; // Royal blue
      case 'food':
        return '#FF6347'; // Tomato red
      case 'housing':
        return '#9370DB'; // Medium purple
      case 'clothes':
        return '#FF69B4'; // Hot pink
      default:
        return '#FFFFFF'; // White fallback
    }
  }

  /**
   * Get the color for a specific item by ID
   */
  private getItemColorById(itemId: string): string {
    switch (itemId) {
      case 'stick':
        return '#D2691E'; // Chocolate/tan
      case 'stone':
        return '#808080'; // Gray
      case 'axe':
        return '#4169E1'; // Royal blue
      case 'wood_bundle':
        return '#8B4513'; // Saddle brown
      case 'food':
        return '#FF6347'; // Tomato red
      case 'bed':
        return '#9370DB'; // Medium purple
      case 'shirt':
        return '#FF69B4'; // Hot pink
      default:
        return '#FFFFFF'; // White fallback
    }
  }
}
