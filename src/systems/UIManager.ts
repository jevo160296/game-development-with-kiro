import { Character, GameState } from '../types';
import { ITEMS } from '../config/items';
import { CraftingSystem } from './CraftingSystem';
import { StoreSystem } from './StoreSystem';
import { SurvivalSystem } from './SurvivalSystem';
import { InventorySystem } from './InventorySystem';

/**
 * UIManager handles all HTML-based UI overlays
 * 
 * Responsibilities:
 * - Manage inventory UI overlay (Task 15.1)
 * - Manage store UI overlay (Task 15.2)
 * - Manage stats display (Task 15.3)
 * - Manage game over overlay (Task 15.4)
 * - Wire up UI interactions to game systems
 */
export class UIManager {
  private inventoryOverlay: HTMLElement | null = null;
  private storeOverlay: HTMLElement | null = null;
  private statsDisplay: HTMLElement | null = null;
  private gameOverOverlay: HTMLElement | null = null;

  private craftingSystem: CraftingSystem;
  private storeSystem: StoreSystem;
  private survivalSystem: SurvivalSystem;
  private inventorySystem: InventorySystem;

  private selectedCraftingIndices: number[] = [];  // Track by inventory index, not ID
  private craftingQuantity: number = 1;  // Number of items to craft
  private onStateChangeCallback: (() => void) | null = null;

  constructor() {
    this.craftingSystem = new CraftingSystem();
    this.storeSystem = new StoreSystem();
    this.survivalSystem = new SurvivalSystem();
    this.inventorySystem = new InventorySystem();
  }

  /**
   * Initialize all UI overlays by finding them in the DOM
   */
  initialize(): void {
    this.inventoryOverlay = document.getElementById('inventory-overlay');
    this.storeOverlay = document.getElementById('store-overlay');
    this.statsDisplay = document.getElementById('stats-display');
    this.gameOverOverlay = document.getElementById('game-over-overlay');

    if (!this.inventoryOverlay || !this.storeOverlay || !this.statsDisplay || !this.gameOverOverlay) {
      console.error('UI overlays not found in DOM');
    }
  }

  /**
   * Set callback for when game state changes (e.g., after buying, selling, crafting)
   */
  onStateChange(callback: () => void): void {
    this.onStateChangeCallback = callback;
  }

  /**
   * Notify that state has changed
   */
  private notifyStateChange(): void {
    if (this.onStateChangeCallback) {
      this.onStateChangeCallback();
    }
  }

  /**
   * Toggle inventory overlay visibility
   */
  toggleInventory(): void {
    if (this.inventoryOverlay) {
      const isVisible = this.inventoryOverlay.style.display === 'block';
      this.inventoryOverlay.style.display = isVisible ? 'none' : 'block';
      
      // Hide store when showing inventory
      if (!isVisible && this.storeOverlay) {
        this.storeOverlay.style.display = 'none';
      }
    }
  }

  /**
   * Toggle store overlay visibility
   */
  toggleStore(gameState: GameState): void {
    if (!this.storeOverlay) return;

    // Check if character is at store
    const atStore = this.storeSystem.isAtStore(gameState.character.position, gameState.map);
    
    if (!atStore) {
      // Show message that player needs to be at store
      alert('You need to be at the store to trade!');
      return;
    }

    const isVisible = this.storeOverlay.style.display === 'block';
    this.storeOverlay.style.display = isVisible ? 'none' : 'block';
    
    // Hide inventory when showing store
    if (!isVisible && this.inventoryOverlay) {
      this.inventoryOverlay.style.display = 'none';
    }
  }

  /**
   * Update inventory UI with current inventory state
   */
  updateInventoryUI(character: Character, recipes: any[]): void {
    if (!this.inventoryOverlay) return;

    const itemsList = this.inventoryOverlay.querySelector('.items-list');
    const craftingSection = this.inventoryOverlay.querySelector('.crafting-section');
    
    if (!itemsList || !craftingSection) return;

    // Update items list
    itemsList.innerHTML = '';
    
    if (character.inventory.items.length === 0) {
      itemsList.innerHTML = '<div class="empty-message">Inventory is empty</div>';
    } else {
      character.inventory.items.forEach((item, index) => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'inventory-item';
        const isSelected = this.selectedCraftingIndices.includes(index);
        itemDiv.innerHTML = `
          <span class="item-name">${item.name}</span>
          <span class="item-type">${item.type}</span>
          ${item.statEffect ? `<button class="use-btn" data-item-id="${item.id}">Use</button>` : ''}
          <button class="craft-select-btn" data-item-index="${index}" ${isSelected ? 'style="background-color: #4CAF50; font-weight: bold;"' : ''}>
            ${isSelected ? '✓ Selected' : 'Select for Craft'}
          </button>
        `;
        itemsList.appendChild(itemDiv);
      });

      // Add event listeners for use buttons
      itemsList.querySelectorAll('.use-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const itemId = (e.target as HTMLElement).getAttribute('data-item-id');
          if (itemId) {
            this.useItem(character, itemId);
          }
        });
      });

      // Add event listeners for craft select buttons
      itemsList.querySelectorAll('.craft-select-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const itemIndexStr = (e.target as HTMLElement).getAttribute('data-item-index');
          if (itemIndexStr !== null) {
            const itemIndex = parseInt(itemIndexStr, 10);
            this.toggleCraftingSelection(itemIndex, character);
          }
        });
      });
    }

    // Update crafting section
    this.updateCraftingUI(character, recipes);
  }

  /**
   * Update crafting UI section
   */
  private updateCraftingUI(character: Character, recipes: any[]): void {
    const craftingSection = this.inventoryOverlay?.querySelector('.crafting-section');
    if (!craftingSection) return;

    const selectedItemsDiv = craftingSection.querySelector('.selected-items');
    const craftBtn = craftingSection.querySelector('.craft-btn') as HTMLButtonElement;
    const quantityInput = craftingSection.querySelector('.craft-quantity') as HTMLInputElement;

    if (!selectedItemsDiv || !craftBtn) return;

    // Update selected items display
    selectedItemsDiv.innerHTML = '<strong>Selected for crafting:</strong> ';
    if (this.selectedCraftingIndices.length === 0) {
      selectedItemsDiv.innerHTML += '<span class="empty-message">None</span>';
    } else {
      const selectedItemNames = this.selectedCraftingIndices
        .map(index => character.inventory.items[index]?.name || 'Unknown')
        .join(', ');
      selectedItemsDiv.innerHTML += selectedItemNames;
    }

    // Update quantity input
    if (quantityInput) {
      quantityInput.value = this.craftingQuantity.toString();
      quantityInput.oninput = () => {
        const value = parseInt(quantityInput.value, 10);
        if (!isNaN(value) && value > 0) {
          this.craftingQuantity = value;
        }
      };
    }

    // Update craft button
    craftBtn.disabled = this.selectedCraftingIndices.length === 0;
    craftBtn.onclick = () => this.craftItems(character, recipes);
  }

  /**
   * Toggle item selection for crafting by inventory index
   */
  private toggleCraftingSelection(itemIndex: number, _character: Character): void {
    const index = this.selectedCraftingIndices.indexOf(itemIndex);
    if (index > -1) {
      // Deselect
      this.selectedCraftingIndices.splice(index, 1);
    } else {
      // Select
      this.selectedCraftingIndices.push(itemIndex);
    }
    
    // Trigger UI refresh to show updated selection
    this.notifyStateChange();
  }

  /**
   * Use/consume an item
   */
  private useItem(character: Character, itemId: string): void {
    const item = this.inventorySystem.findItem(character.inventory, itemId);
    if (!item || !item.statEffect) {
      return;
    }

    // Apply stat effect
    character.stats = this.survivalSystem.consumeItem(character.stats, item);

    // Remove item from inventory
    this.inventorySystem.removeItem(character.inventory, itemId);

    // Notify state change
    this.notifyStateChange();
  }

  /**
   * Craft items using selected items
   */
  private craftItems(character: Character, recipes: any[]): void {
    if (this.selectedCraftingIndices.length === 0) {
      return;
    }

    // Convert indices to item IDs
    const selectedItemIds = this.selectedCraftingIndices
      .map(index => character.inventory.items[index]?.id)
      .filter(id => id !== undefined) as string[];

    // Attempt to craft the specified quantity
    let successCount = 0;
    let failureReason = '';

    for (let i = 0; i < this.craftingQuantity; i++) {
      const result = this.craftingSystem.craft(
        character.inventory,
        selectedItemIds,
        recipes
      );

      if (result.success) {
        successCount++;
      } else {
        failureReason = result.message;
        break; // Stop on first failure
      }
    }

    // Show result message
    if (successCount > 0) {
      const itemName = successCount === 1 ? 'item' : 'items';
      if (successCount === this.craftingQuantity) {
        alert(`Successfully crafted ${successCount} ${itemName}!`);
      } else {
        alert(`Crafted ${successCount} ${itemName}. Stopped: ${failureReason}`);
      }
    } else {
      alert(`Failed to craft: ${failureReason}`);
    }

    // Clear selection and reset quantity
    this.selectedCraftingIndices = [];
    this.craftingQuantity = 1;

    // Notify state change
    this.notifyStateChange();
  }

  /**
   * Update store UI with current state
   */
  updateStoreUI(character: Character): void {
    if (!this.storeOverlay) return;

    const buySection = this.storeOverlay.querySelector('.buy-section');
    const sellSection = this.storeOverlay.querySelector('.sell-section');
    
    if (!buySection || !sellSection) return;

    // Update buy section - show items available for purchase
    const buyList = buySection.querySelector('.buy-list');
    if (buyList) {
      buyList.innerHTML = '';
      
      // Get purchasable items (items with buyValue > 0)
      const purchasableItems = Object.values(ITEMS).filter(item => item.buyValue > 0);
      
      purchasableItems.forEach(item => {
        const itemDiv = document.createElement('div');
        itemDiv.className = 'store-item';
        const canAfford = character.money >= item.buyValue;
        const maxAffordable = Math.floor(character.money / item.buyValue);
        const maxCanBuy = Math.min(maxAffordable, character.inventory.maxCapacity - character.inventory.items.length);
        
        itemDiv.innerHTML = `
          <span class="item-name">${item.name}</span>
          <span class="item-price">${item.buyValue} each</span>
          ${canAfford ? `
            <input type="number" class="buy-quantity" data-item-id="${item.id}" min="1" max="${maxCanBuy}" value="1" style="width: 60px; padding: 4px; border-radius: 4px; border: 1px solid #555; background-color: #333; color: #fff; font-size: 12px; margin-right: 5px;">
            <button class="buy-btn" data-item-id="${item.id}" data-max-count="${maxCanBuy}">Buy</button>
          ` : `
            <button class="buy-btn" disabled>Too Expensive</button>
          `}
        `;
        buyList.appendChild(itemDiv);
      });

      // Add event listeners for buy buttons
      buyList.querySelectorAll('.buy-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const target = e.target as HTMLElement;
          const itemId = target.getAttribute('data-item-id');
          const maxCount = parseInt(target.getAttribute('data-max-count') || '1', 10);
          
          if (itemId) {
            // Get quantity from input
            const quantityInput = buyList.querySelector(`.buy-quantity[data-item-id="${itemId}"]`) as HTMLInputElement;
            const quantity = quantityInput ? Math.min(Math.max(1, parseInt(quantityInput.value, 10) || 1), maxCount) : 1;
            
            this.buyItems(character, itemId, quantity);
          }
        });
      });
    }

    // Update sell section - show items in inventory
    const sellList = sellSection.querySelector('.sell-list');
    if (sellList) {
      sellList.innerHTML = '';
      
      if (character.inventory.items.length === 0) {
        sellList.innerHTML = '<div class="empty-message">No items to sell</div>';
      } else {
        // Group items by ID to show count
        const itemCounts = new Map<string, { item: any; count: number }>();
        character.inventory.items.forEach(item => {
          if (itemCounts.has(item.id)) {
            itemCounts.get(item.id)!.count++;
          } else {
            itemCounts.set(item.id, { item, count: 1 });
          }
        });

        // Display each unique item with count and quantity selector
        itemCounts.forEach(({ item, count }) => {
          const itemDiv = document.createElement('div');
          itemDiv.className = 'store-item';
          const canSell = item.sellValue > 0;
          itemDiv.innerHTML = `
            <span class="item-name">${item.name} (${count})</span>
            <span class="item-price">${item.sellValue} each</span>
            ${canSell ? `
              <input type="number" class="sell-quantity" data-item-id="${item.id}" min="1" max="${count}" value="1" style="width: 60px; padding: 4px; border-radius: 4px; border: 1px solid #555; background-color: #333; color: #fff; font-size: 12px; margin-right: 5px;">
              <button class="sell-btn" data-item-id="${item.id}" data-max-count="${count}">Sell</button>
            ` : `
              <button class="sell-btn" disabled>Cannot Sell</button>
            `}
          `;
          sellList.appendChild(itemDiv);
        });

        // Add event listeners for sell buttons
        sellList.querySelectorAll('.sell-btn').forEach(btn => {
          btn.addEventListener('click', (e) => {
            const target = e.target as HTMLElement;
            const itemId = target.getAttribute('data-item-id');
            const maxCount = parseInt(target.getAttribute('data-max-count') || '1', 10);
            
            if (itemId) {
              // Get quantity from input
              const quantityInput = sellList.querySelector(`.sell-quantity[data-item-id="${itemId}"]`) as HTMLInputElement;
              const quantity = quantityInput ? Math.min(Math.max(1, parseInt(quantityInput.value, 10) || 1), maxCount) : 1;
              
              this.sellItems(character, itemId, quantity);
            }
          });
        });
      }
    }
  }

  /**
   * Buy an item from the store
   */
  private buyItem(character: Character, itemId: string): void {
    const item = ITEMS[itemId];
    if (!item) {
      return;
    }

    const success = this.storeSystem.buyItem(character, item);
    
    if (success) {
      alert(`Purchased ${item.name} for ${item.buyValue}`);
      this.notifyStateChange();
    } else {
      alert('Cannot purchase item (insufficient funds or inventory full)');
    }
  }

  /**
   * Buy multiple items of the same type from the store
   */
  private buyItems(character: Character, itemId: string, quantity: number): void {
    const item = ITEMS[itemId];
    if (!item) {
      return;
    }

    let successCount = 0;
    let failureReason = '';

    // Buy the specified quantity
    for (let i = 0; i < quantity; i++) {
      const success = this.storeSystem.buyItem(character, item);
      if (success) {
        successCount++;
      } else {
        // Determine failure reason
        if (character.money < item.buyValue) {
          failureReason = 'Insufficient funds';
        } else if (character.inventory.items.length >= character.inventory.maxCapacity) {
          failureReason = 'Inventory full';
        } else {
          failureReason = 'Cannot purchase';
        }
        break; // Stop on first failure
      }
    }

    // Show result message
    if (successCount > 0) {
      const itemName = successCount === 1 ? item.name : `${item.name}s`;
      const totalCost = item.buyValue * successCount;
      if (successCount === quantity) {
        alert(`Purchased ${successCount} ${itemName} for $${totalCost}!`);
      } else {
        alert(`Purchased ${successCount} ${itemName} for $${totalCost}. Stopped: ${failureReason}`);
      }
      this.notifyStateChange();
    } else {
      alert(`Cannot purchase item: ${failureReason}`);
    }
  }

  /**
   * Sell an item to the store
   */
  private sellItem(character: Character, itemId: string): void {
    const item = this.inventorySystem.findItem(character.inventory, itemId);
    if (!item) {
      return;
    }

    const success = this.storeSystem.sellItem(character, itemId);
    
    if (success) {
      alert(`Sold ${item.name} for ${item.sellValue}`);
      this.notifyStateChange();
    } else {
      alert('Cannot sell item');
    }
  }

  /**
   * Sell multiple items of the same type to the store
   */
  private sellItems(character: Character, itemId: string, quantity: number): void {
    const item = this.inventorySystem.findItem(character.inventory, itemId);
    if (!item) {
      return;
    }

    let successCount = 0;

    // Sell the specified quantity
    for (let i = 0; i < quantity; i++) {
      const success = this.storeSystem.sellItem(character, itemId);
      if (success) {
        successCount++;
      } else {
        break; // Stop on first failure
      }
    }

    // Show result message
    if (successCount > 0) {
      const itemName = successCount === 1 ? item.name : `${item.name}s`;
      const earnedMoney = item.sellValue * successCount;
      if (successCount === quantity) {
        alert(`Sold ${successCount} ${itemName} for $${earnedMoney}!`);
      } else {
        alert(`Sold ${successCount} ${itemName} for $${earnedMoney}. Could not sell all items.`);
      }
      this.notifyStateChange();
    } else {
      alert('Cannot sell item');
    }
  }

  /**
   * Update stats display with current character stats
   */
  updateStatsDisplay(character: Character): void {
    if (!this.statsDisplay) return;

    const hungerBar = this.statsDisplay.querySelector('.hunger-bar .bar-fill') as HTMLElement;
    const sleepBar = this.statsDisplay.querySelector('.sleep-bar .bar-fill') as HTMLElement;
    const happinessBar = this.statsDisplay.querySelector('.happiness-bar .bar-fill') as HTMLElement;
    const moneyDisplay = this.statsDisplay.querySelector('.money-value');

    if (hungerBar) {
      hungerBar.style.width = `${character.stats.hunger}%`;
      hungerBar.textContent = `${Math.round(character.stats.hunger)}`;
    }

    if (sleepBar) {
      sleepBar.style.width = `${character.stats.sleep}%`;
      sleepBar.textContent = `${Math.round(character.stats.sleep)}`;
    }

    if (happinessBar) {
      happinessBar.style.width = `${character.stats.happiness}%`;
      happinessBar.textContent = `${Math.round(character.stats.happiness)}`;
    }

    if (moneyDisplay) {
      moneyDisplay.textContent = `${character.money}`;
    }
  }

  /**
   * Show or hide game over overlay
   */
  updateGameOverDisplay(isGameOver: boolean): void {
    if (!this.gameOverOverlay) return;

    this.gameOverOverlay.style.display = isGameOver ? 'flex' : 'none';
  }

  /**
   * Hide all overlays
   */
  hideAllOverlays(): void {
    if (this.inventoryOverlay) {
      this.inventoryOverlay.style.display = 'none';
    }
    if (this.storeOverlay) {
      this.storeOverlay.style.display = 'none';
    }
  }

  /**
   * Update all UI elements
   */
  updateAll(gameState: GameState): void {
    this.updateStatsDisplay(gameState.character);
    this.updateInventoryUI(gameState.character, gameState.craftingRecipes);
    this.updateStoreUI(gameState.character);
    this.updateGameOverDisplay(gameState.gameOver);
  }
}
