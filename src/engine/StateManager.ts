/**
 * StateManager - Comprehensive JSON state management system
 * Handles saving/loading game state, action history, and chunk data
 */

import { GameState, GameAction, GameMetadata, ChunkReference } from '../models/types.js';
import { ChunkSystem, ChunkData } from './ChunkSystem.js';
import { chunkKey, parseChunkKey } from '../utils/coordinates.js';

export interface SavedGameState {
  gameState: GameState;
  chunkData: Record<string, any>; // Serialized chunk data
  version: string;
}

export interface StateManagerEvents {
  onStateSaved?: (filename: string, state: SavedGameState) => void;
  onStateLoaded?: (filename: string, state: SavedGameState) => void;
  onStateReset?: () => void;
  onError?: (error: string) => void;
}

export class StateManager {
  private readonly STATE_FILE = 'game_state.json';
  private readonly VERSION = '1.0.0';
  private chunkSystem: ChunkSystem;
  private events: StateManagerEvents;
  private autoSaveInterval?: number;
  private lastAutoSave: number = 0;

  constructor(chunkSystem: ChunkSystem, events?: StateManagerEvents) {
    this.chunkSystem = chunkSystem;
    this.events = events || {};
  }

  /**
   * Save complete game state to JSON file
   */
  /**
   * Save complete game state
   * By default saves to localStorage. Use exportState for file download.
   */
  async saveState(gameState: GameState, filename?: string): Promise<void> {
    try {
      const saveFilename = filename || this.STATE_FILE;

      // Update metadata
      gameState.metadata.lastSavedAt = Date.now();
      gameState.metadata.version = this.VERSION;

      // Serialize chunk data
      const chunkData: Record<string, any> = {};
      const loadedChunks = this.chunkSystem.getLoadedChunks();

      for (const chunkCoord of loadedChunks) {
        const chunk = this.chunkSystem.getChunkData(chunkCoord.chunkX, chunkCoord.chunkY);
        if (chunk) {
          const key = chunkKey(chunk.chunkX, chunk.chunkY);
          chunkData[key] = this.serializeChunk(chunk);

          // Update chunk reference in game state
          gameState.loadedChunks[key] = {
            chunkX: chunk.chunkX,
            chunkY: chunk.chunkY,
            cellCount: chunk.cells.size,
            structureCount: chunk.structures.size,
            lastModified: chunk.lastAccessed
          };
        }
      }

      // Update stats
      if (!gameState.stats) {
        gameState.stats = {
          totalCellsModified: 0,
          totalStructuresPlaced: 0,
          totalResourcesGenerated: {},
          peakChunksLoaded: 0
        };
      }
      gameState.stats.peakChunksLoaded = Math.max(
        gameState.stats.peakChunksLoaded,
        loadedChunks.length
      );

      const savedState: SavedGameState = {
        gameState,
        chunkData,
        version: this.VERSION
      };

      const jsonString = JSON.stringify(savedState, null, 2);

      // Save to localStorage (Silent save)
      if (typeof window !== 'undefined') {
        localStorage.setItem(`gamestate_${saveFilename}`, jsonString);
      } else {
        // Node.js environment - still write to file for dev/testing
        const fs = await import('fs');
        await fs.promises.writeFile(saveFilename, jsonString, 'utf-8');
      }

      // Mark all chunks as clean (saved)
      this.chunkSystem.markAllChunksClean();

      this.events.onStateSaved?.(saveFilename, savedState);
    } catch (error) {
      const errorMessage = `Failed to save state: ${error instanceof Error ? error.message : error}`;
      this.events.onError?.(errorMessage);
      throw new Error(errorMessage);
    }
  }

  /**
   * Export state to file (User requested download)
   */
  async exportStateToFile(gameState: GameState, filename?: string): Promise<void> {
    const saveFilename = filename || this.STATE_FILE;

    // Ensure state is up to date
    await this.saveState(gameState, saveFilename);

    if (typeof window !== 'undefined') {
      const jsonString = localStorage.getItem(`gamestate_${saveFilename}`);
      if (jsonString) {
        this.saveToFile(jsonString, saveFilename);
      }
    }
  }

  /**
   * Load complete game state from JSON file
   */
  async loadState(filename?: string): Promise<GameState> {
    try {
      const loadFilename = filename || this.STATE_FILE;
      let jsonString: string;

      // Load from file
      // Load from file
      if (typeof window !== 'undefined') {
        // Browser environment - load from localStorage
        jsonString = localStorage.getItem(`gamestate_${loadFilename}`) || '';
        if (!jsonString) {
          throw new Error('No saved state found in local storage');
        }
      } else {
        // Node.js environment
        const fs = await import('fs');
        jsonString = await fs.promises.readFile(loadFilename, 'utf-8');
      }

      const savedState: SavedGameState = JSON.parse(jsonString);

      // Validate version compatibility
      if (savedState.version !== this.VERSION) {
        console.warn(`Loading state from different version: ${savedState.version} vs ${this.VERSION}`);
        // Could implement migration logic here
      }

      // Clear existing chunks
      this.chunkSystem.clearAll();

      // Load chunk data
      for (const [key, chunkData] of Object.entries(savedState.chunkData)) {
        this.chunkSystem.loadChunkData(this.deserializeChunk(chunkData));
      }

      // Restore game state
      const gameState = savedState.gameState;

      this.events.onStateLoaded?.(loadFilename, savedState);
      return gameState;
    } catch (error) {
      const errorMessage = `Failed to load state: ${error instanceof Error ? error.message : error}`;
      this.events.onError?.(errorMessage);
      throw new Error(errorMessage);
    }
  }

  /**
   * Check if state file exists
   */
  async stateExists(filename?: string): Promise<boolean> {
    try {
      const checkFilename = filename || this.STATE_FILE;

      if (typeof window !== 'undefined') {
        // Browser - check localStorage or IndexedDB
        return localStorage.getItem(`gamestate_${checkFilename}`) !== null;
      } else {
        // Node.js
        const fs = await import('fs');
        await fs.promises.access(checkFilename);
        return true;
      }
    } catch {
      return false;
    }
  }

  /**
   * Delete state file
   */
  async deleteState(filename?: string): Promise<void> {
    try {
      const deleteFilename = filename || this.STATE_FILE;

      if (typeof window !== 'undefined') {
        // Browser
        localStorage.removeItem(`gamestate_${deleteFilename}`);
      } else {
        // Node.js
        const fs = await import('fs');
        await fs.promises.unlink(deleteFilename);
      }

      this.events.onStateReset?.();
    } catch (error) {
      const errorMessage = `Failed to delete state: ${error instanceof Error ? error.message : error}`;
      this.events.onError?.(errorMessage);
    }
  }

  /**
   * Reset to initial state
   */
  resetState(): GameState {
    // Clear chunks
    this.chunkSystem.clearAll();

    // Create fresh game state
    const gameState: GameState = {
      epoch: 0,
      players: {},
      structures: [],
      deck: [],
      loadedChunks: {},
      actions: [],
      metadata: {
        version: this.VERSION,
        createdAt: Date.now(),
        lastSavedAt: 0,
        sessionId: this.generateSessionId(),
        totalActions: 0
      },
      stats: {
        totalCellsModified: 0,
        totalStructuresPlaced: 0,
        totalResourcesGenerated: {},
        peakChunksLoaded: 0
      }
    };

    this.events.onStateReset?.();
    return gameState;
  }

  /**
   * Record a game action for history tracking
   */
  recordAction(gameState: GameState, action: Omit<GameAction, 'actionId' | 'timestamp'>): void {
    const fullAction: GameAction = {
      actionId: this.generateActionId(),
      timestamp: Date.now(),
      ...action
    };

    gameState.actions.push(fullAction);
    gameState.metadata.totalActions++;

    // Limit action history size (keep last 1000 actions)
    if (gameState.actions.length > 1000) {
      gameState.actions = gameState.actions.slice(-1000);
    }
  }

  /**
   * Get action history for a specific player
   */
  getPlayerActions(gameState: GameState, playerId: string): GameAction[] {
    return gameState.actions.filter(action => action.playerId === playerId);
  }

  /**
   * Get recent actions (last N actions)
   */
  getRecentActions(gameState: GameState, count: number = 10): GameAction[] {
    return gameState.actions.slice(-count);
  }

  /**
   * Enable auto-save every N seconds
   */
  enableAutoSave(gameState: GameState, intervalSeconds: number = 60): void {
    this.disableAutoSave();

    this.autoSaveInterval = window.setInterval(() => {
      const now = Date.now();
      if (now - this.lastAutoSave > intervalSeconds * 1000) {
        this.saveState(gameState).catch(error => {
          console.warn('Auto-save failed:', error);
        });
        this.lastAutoSave = now;
      }
    }, 5000); // Check every 5 seconds
  }

  /**
   * Disable auto-save
   */
  disableAutoSave(): void {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = undefined;
    }
  }

  /**
   * Create a snapshot of current state for A/B testing
   */
  createSnapshot(gameState: GameState, name: string): void {
    const snapshotFilename = `snapshot_${name}_${Date.now()}.json`;
    this.saveState(gameState, snapshotFilename).catch(error => {
      console.error('Failed to create snapshot:', error);
    });
  }

  /**
   * Export state for sharing (base64 encoded)
   */
  async exportStateString(gameState: GameState): Promise<string> {
    const chunkData: Record<string, any> = {};
    const loadedChunks = this.chunkSystem.getLoadedChunks();

    for (const chunkCoord of loadedChunks) {
      const chunk = this.chunkSystem.getChunkData(chunkCoord.chunkX, chunkCoord.chunkY);
      if (chunk) {
        const key = chunkKey(chunk.chunkX, chunk.chunkY);
        chunkData[key] = this.serializeChunk(chunk);
      }
    }

    const savedState: SavedGameState = {
      gameState,
      chunkData,
      version: this.VERSION
    };

    const jsonString = JSON.stringify(savedState);
    return btoa(jsonString); // Base64 encode
  }

  /**
   * Import state from string
   */
  async importStateString(stateString: string): Promise<GameState> {
    try {
      const jsonString = atob(stateString); // Base64 decode
      const savedState: SavedGameState = JSON.parse(jsonString);

      // Clear existing chunks
      this.chunkSystem.clearAll();

      // Load chunk data
      for (const [key, chunkData] of Object.entries(savedState.chunkData)) {
        this.chunkSystem.loadChunkData(this.deserializeChunk(chunkData));
      }

      return savedState.gameState;
    } catch (error) {
      throw new Error(`Failed to import state: ${error instanceof Error ? error.message : error}`);
    }
  }

  // Private methods

  private serializeChunk(chunk: ChunkData): any {
    return {
      chunkX: chunk.chunkX,
      chunkY: chunk.chunkY,
      cells: Array.from(chunk.cells.entries()),
      structures: Array.from(chunk.structures),
      lastAccessed: chunk.lastAccessed,
      isDirty: chunk.isDirty
    };
  }

  private deserializeChunk(data: any): ChunkData {
    return {
      chunkX: data.chunkX,
      chunkY: data.chunkY,
      cells: new Map(data.cells),
      structures: new Set(data.structures),
      lastAccessed: data.lastAccessed || Date.now(),
      isDirty: false
    };
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateActionId(): string {
    return `action_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private saveToFile(content: string, filename: string): void {
    // Browser file download
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    // Also save to localStorage as backup
    localStorage.setItem(`gamestate_${filename}`, content);
  }
}