import { describe, it, expect, beforeEach, vi } from 'vitest';
import { InputHandler } from '../../src/systems/InputHandler';
import { Direction } from '../../src/types';

describe('InputHandler', () => {
  let inputHandler: InputHandler;

  beforeEach(() => {
    inputHandler = new InputHandler();
  });

  describe('key mapping to directions', () => {
    it('should map WASD keys to directions', () => {
      expect(inputHandler.getDirectionForKey('w')).toBe('up');
      expect(inputHandler.getDirectionForKey('a')).toBe('left');
      expect(inputHandler.getDirectionForKey('s')).toBe('down');
      expect(inputHandler.getDirectionForKey('d')).toBe('right');
    });

    it('should map uppercase WASD keys to directions', () => {
      expect(inputHandler.getDirectionForKey('W')).toBe('up');
      expect(inputHandler.getDirectionForKey('A')).toBe('left');
      expect(inputHandler.getDirectionForKey('S')).toBe('down');
      expect(inputHandler.getDirectionForKey('D')).toBe('right');
    });

    it('should map arrow keys to directions', () => {
      expect(inputHandler.getDirectionForKey('ArrowUp')).toBe('up');
      expect(inputHandler.getDirectionForKey('ArrowLeft')).toBe('left');
      expect(inputHandler.getDirectionForKey('ArrowDown')).toBe('down');
      expect(inputHandler.getDirectionForKey('ArrowRight')).toBe('right');
    });

    it('should return undefined for non-movement keys', () => {
      expect(inputHandler.getDirectionForKey('i')).toBeUndefined();
      expect(inputHandler.getDirectionForKey('c')).toBeUndefined();
      expect(inputHandler.getDirectionForKey('e')).toBeUndefined();
      expect(inputHandler.getDirectionForKey('x')).toBeUndefined();
      expect(inputHandler.getDirectionForKey('Enter')).toBeUndefined();
    });
  });

  describe('isMovementKey', () => {
    it('should return true for WASD keys', () => {
      expect(inputHandler.isMovementKey('w')).toBe(true);
      expect(inputHandler.isMovementKey('a')).toBe(true);
      expect(inputHandler.isMovementKey('s')).toBe(true);
      expect(inputHandler.isMovementKey('d')).toBe(true);
      expect(inputHandler.isMovementKey('W')).toBe(true);
      expect(inputHandler.isMovementKey('A')).toBe(true);
      expect(inputHandler.isMovementKey('S')).toBe(true);
      expect(inputHandler.isMovementKey('D')).toBe(true);
    });

    it('should return true for arrow keys', () => {
      expect(inputHandler.isMovementKey('ArrowUp')).toBe(true);
      expect(inputHandler.isMovementKey('ArrowLeft')).toBe(true);
      expect(inputHandler.isMovementKey('ArrowDown')).toBe(true);
      expect(inputHandler.isMovementKey('ArrowRight')).toBe(true);
    });

    it('should return false for non-movement keys', () => {
      expect(inputHandler.isMovementKey('i')).toBe(false);
      expect(inputHandler.isMovementKey('c')).toBe(false);
      expect(inputHandler.isMovementKey('e')).toBe(false);
      expect(inputHandler.isMovementKey('x')).toBe(false);
    });
  });

  describe('movement callbacks', () => {
    it('should call movement callback when WASD keys are pressed', () => {
      const movementCallback = vi.fn();
      inputHandler.onMovement(movementCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('w');
      expect(movementCallback).toHaveBeenCalledWith('up');

      inputHandler.simulateKeyPress('a');
      expect(movementCallback).toHaveBeenCalledWith('left');

      inputHandler.simulateKeyPress('s');
      expect(movementCallback).toHaveBeenCalledWith('down');

      inputHandler.simulateKeyPress('d');
      expect(movementCallback).toHaveBeenCalledWith('right');

      inputHandler.stopListening();
    });

    it('should call movement callback when arrow keys are pressed', () => {
      const movementCallback = vi.fn();
      inputHandler.onMovement(movementCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('ArrowUp');
      expect(movementCallback).toHaveBeenCalledWith('up');

      inputHandler.simulateKeyPress('ArrowLeft');
      expect(movementCallback).toHaveBeenCalledWith('left');

      inputHandler.simulateKeyPress('ArrowDown');
      expect(movementCallback).toHaveBeenCalledWith('down');

      inputHandler.simulateKeyPress('ArrowRight');
      expect(movementCallback).toHaveBeenCalledWith('right');

      inputHandler.stopListening();
    });

    it('should handle uppercase WASD keys', () => {
      const movementCallback = vi.fn();
      inputHandler.onMovement(movementCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('W');
      expect(movementCallback).toHaveBeenCalledWith('up');

      inputHandler.simulateKeyPress('A');
      expect(movementCallback).toHaveBeenCalledWith('left');

      inputHandler.stopListening();
    });

    it('should not call movement callback when no callback is set', () => {
      inputHandler.startListening();
      
      // Should not throw error
      expect(() => inputHandler.simulateKeyPress('w')).not.toThrow();
      
      inputHandler.stopListening();
    });
  });

  describe('inventory toggle callback', () => {
    it('should call inventory toggle callback when I key is pressed', () => {
      const inventoryCallback = vi.fn();
      inputHandler.onInventoryToggle(inventoryCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('i');
      expect(inventoryCallback).toHaveBeenCalledTimes(1);

      inputHandler.stopListening();
    });

    it('should handle uppercase I key', () => {
      const inventoryCallback = vi.fn();
      inputHandler.onInventoryToggle(inventoryCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('I');
      expect(inventoryCallback).toHaveBeenCalledTimes(1);

      inputHandler.stopListening();
    });

    it('should not call inventory callback when no callback is set', () => {
      inputHandler.startListening();
      
      // Should not throw error
      expect(() => inputHandler.simulateKeyPress('i')).not.toThrow();
      
      inputHandler.stopListening();
    });
  });

  describe('crafting toggle callback', () => {
    it('should call crafting toggle callback when C key is pressed', () => {
      const craftingCallback = vi.fn();
      inputHandler.onCraftingToggle(craftingCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('c');
      expect(craftingCallback).toHaveBeenCalledTimes(1);

      inputHandler.stopListening();
    });

    it('should handle uppercase C key', () => {
      const craftingCallback = vi.fn();
      inputHandler.onCraftingToggle(craftingCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('C');
      expect(craftingCallback).toHaveBeenCalledTimes(1);

      inputHandler.stopListening();
    });

    it('should not call crafting callback when no callback is set', () => {
      inputHandler.startListening();
      
      // Should not throw error
      expect(() => inputHandler.simulateKeyPress('c')).not.toThrow();
      
      inputHandler.stopListening();
    });
  });

  describe('store toggle callback', () => {
    it('should call store toggle callback when E key is pressed', () => {
      const storeCallback = vi.fn();
      inputHandler.onStoreToggle(storeCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('e');
      expect(storeCallback).toHaveBeenCalledTimes(1);

      inputHandler.stopListening();
    });

    it('should handle uppercase E key', () => {
      const storeCallback = vi.fn();
      inputHandler.onStoreToggle(storeCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('E');
      expect(storeCallback).toHaveBeenCalledTimes(1);

      inputHandler.stopListening();
    });

    it('should not call store callback when no callback is set', () => {
      inputHandler.startListening();
      
      // Should not throw error
      expect(() => inputHandler.simulateKeyPress('e')).not.toThrow();
      
      inputHandler.stopListening();
    });
  });

  describe('multiple callbacks', () => {
    it('should handle multiple different callbacks simultaneously', () => {
      const movementCallback = vi.fn();
      const inventoryCallback = vi.fn();
      const craftingCallback = vi.fn();
      const storeCallback = vi.fn();

      inputHandler.onMovement(movementCallback);
      inputHandler.onInventoryToggle(inventoryCallback);
      inputHandler.onCraftingToggle(craftingCallback);
      inputHandler.onStoreToggle(storeCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('w');
      expect(movementCallback).toHaveBeenCalledWith('up');
      expect(inventoryCallback).not.toHaveBeenCalled();

      inputHandler.simulateKeyPress('i');
      expect(inventoryCallback).toHaveBeenCalledTimes(1);
      expect(craftingCallback).not.toHaveBeenCalled();

      inputHandler.simulateKeyPress('c');
      expect(craftingCallback).toHaveBeenCalledTimes(1);
      expect(storeCallback).not.toHaveBeenCalled();

      inputHandler.simulateKeyPress('e');
      expect(storeCallback).toHaveBeenCalledTimes(1);

      inputHandler.stopListening();
    });
  });

  describe('event listener management', () => {
    it('should start and stop listening correctly', () => {
      const movementCallback = vi.fn();
      inputHandler.onMovement(movementCallback);

      // Before starting, simulate should work but not trigger window events
      inputHandler.simulateKeyPress('w');
      expect(movementCallback).not.toHaveBeenCalled();

      // Start listening
      inputHandler.startListening();
      inputHandler.simulateKeyPress('w');
      expect(movementCallback).toHaveBeenCalledWith('up');

      // Stop listening
      movementCallback.mockClear();
      inputHandler.stopListening();
      
      // After stopping, simulate should still work (it calls handler directly)
      inputHandler.simulateKeyPress('w');
      expect(movementCallback).not.toHaveBeenCalled();
    });

    it('should handle multiple start calls without duplicating listeners', () => {
      const movementCallback = vi.fn();
      inputHandler.onMovement(movementCallback);

      inputHandler.startListening();
      inputHandler.startListening(); // Second call should remove old listener first

      inputHandler.simulateKeyPress('w');
      // Should only be called once, not twice
      expect(movementCallback).toHaveBeenCalledTimes(1);

      inputHandler.stopListening();
    });

    it('should handle stop without start', () => {
      // Should not throw error
      expect(() => inputHandler.stopListening()).not.toThrow();
    });

    it('should handle multiple stop calls', () => {
      inputHandler.startListening();
      inputHandler.stopListening();
      
      // Should not throw error
      expect(() => inputHandler.stopListening()).not.toThrow();
    });
  });

  describe('edge cases', () => {
    it('should not interfere with non-game keys', () => {
      const movementCallback = vi.fn();
      inputHandler.onMovement(movementCallback);
      inputHandler.startListening();

      // Press keys that shouldn't trigger any callbacks
      inputHandler.simulateKeyPress('x');
      inputHandler.simulateKeyPress('Enter');
      inputHandler.simulateKeyPress('Escape');
      inputHandler.simulateKeyPress(' ');

      expect(movementCallback).not.toHaveBeenCalled();

      inputHandler.stopListening();
    });

    it('should handle rapid key presses', () => {
      const movementCallback = vi.fn();
      inputHandler.onMovement(movementCallback);
      inputHandler.startListening();

      // Simulate rapid key presses
      for (let i = 0; i < 10; i++) {
        inputHandler.simulateKeyPress('w');
      }

      expect(movementCallback).toHaveBeenCalledTimes(10);
      expect(movementCallback).toHaveBeenCalledWith('up');

      inputHandler.stopListening();
    });

    it('should handle alternating between different key types', () => {
      const movementCallback = vi.fn();
      const inventoryCallback = vi.fn();
      
      inputHandler.onMovement(movementCallback);
      inputHandler.onInventoryToggle(inventoryCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('w');
      inputHandler.simulateKeyPress('i');
      inputHandler.simulateKeyPress('ArrowDown');
      inputHandler.simulateKeyPress('i');
      inputHandler.simulateKeyPress('d');

      expect(movementCallback).toHaveBeenCalledTimes(3);
      expect(inventoryCallback).toHaveBeenCalledTimes(2);

      inputHandler.stopListening();
    });
  });

  describe('callback updates', () => {
    it('should allow updating movement callback', () => {
      const firstCallback = vi.fn();
      const secondCallback = vi.fn();

      inputHandler.onMovement(firstCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('w');
      expect(firstCallback).toHaveBeenCalledWith('up');
      expect(secondCallback).not.toHaveBeenCalled();

      // Update callback
      inputHandler.onMovement(secondCallback);
      inputHandler.simulateKeyPress('w');
      
      expect(firstCallback).toHaveBeenCalledTimes(1); // Still only once
      expect(secondCallback).toHaveBeenCalledWith('up');

      inputHandler.stopListening();
    });

    it('should allow updating UI callbacks', () => {
      const firstInventoryCallback = vi.fn();
      const secondInventoryCallback = vi.fn();

      inputHandler.onInventoryToggle(firstInventoryCallback);
      inputHandler.startListening();

      inputHandler.simulateKeyPress('i');
      expect(firstInventoryCallback).toHaveBeenCalledTimes(1);

      // Update callback
      inputHandler.onInventoryToggle(secondInventoryCallback);
      inputHandler.simulateKeyPress('i');
      
      expect(firstInventoryCallback).toHaveBeenCalledTimes(1); // Still only once
      expect(secondInventoryCallback).toHaveBeenCalledTimes(1);

      inputHandler.stopListening();
    });
  });
});
