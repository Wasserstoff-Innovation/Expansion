/**
 * ChunkSystem - Manages infinite grid through chunk-based loading/unloading
 * Replaces the fixed 20x20 grid with dynamic chunks for unlimited world size
 */

import {
  GridCoord,
  ChunkCoord,
  CHUNK_SIZE,
  gridToChunk,
  getLocalChunkCoord,
  chunkToGrid,
  chunkKey,
  gridKey
} from '../utils/coordinates.js';

export interface GridCellData {
  x: number;
  y: number;
  zone: 'EMPTY' | 'RES' | 'COM' | 'IND';
  level: number;
  ownerId?: string;
  structureId?: string;
  baseResource?: string;
}

export interface ChunkData {
  chunkX: number;
  chunkY: number;
  cells: Map<string, GridCellData>; // gridKey -> GridCellData
  structures: Set<string>; // structure IDs in this chunk
  lastAccessed: number; // timestamp for LRU eviction
  isDirty: boolean; // needs saving
}

export interface ChunkSystemEvents {
  onChunkLoaded?: (chunk: ChunkData) => void;
  onChunkUnloaded?: (chunk: ChunkData) => void;
  onCellChanged?: (cell: GridCellData) => void;
}

export class ChunkSystem {
  private chunks: Map<string, ChunkData> = new Map();
  private loadedChunks: Set<string> = new Set();
  private maxLoadedChunks: number = 25; // Max chunks to keep in memory
  private defaultCellGenerator: (x: number, y: number) => GridCellData;
  private events: ChunkSystemEvents;

  constructor(
    defaultCellGenerator?: (x: number, y: number) => GridCellData,
    events?: ChunkSystemEvents
  ) {
    this.defaultCellGenerator = defaultCellGenerator || this.createDefaultCell;
    this.events = events || {};
  }

  /**
   * Get a cell at the specified grid coordinates
   * Automatically loads chunk if not present
   */
  getCell(gridX: number, gridY: number): GridCellData {
    const chunk = this.getOrCreateChunk(gridX, gridY);
    const key = gridKey(gridX, gridY);

    let cell = chunk.cells.get(key);
    if (!cell) {
      // Create new cell with default values
      cell = this.defaultCellGenerator(gridX, gridY);
      chunk.cells.set(key, cell);
      chunk.isDirty = true;
    }

    chunk.lastAccessed = Date.now();
    return cell;
  }

  /**
   * Set a cell at the specified grid coordinates
   */
  setCell(gridX: number, gridY: number, cellData: Partial<GridCellData>): void {
    const chunk = this.getOrCreateChunk(gridX, gridY);
    const key = gridKey(gridX, gridY);

    let cell = chunk.cells.get(key);
    if (!cell) {
      cell = this.defaultCellGenerator(gridX, gridY);
    }

    // Update cell with provided data
    const updatedCell: GridCellData = { ...cell, ...cellData, x: gridX, y: gridY };
    chunk.cells.set(key, updatedCell);
    chunk.isDirty = true;
    chunk.lastAccessed = Date.now();

    this.events.onCellChanged?.(updatedCell);
  }

  /**
   * Get all cells in a rectangular area
   */
  getCellsInArea(
    minX: number,
    minY: number,
    maxX: number,
    maxY: number
  ): GridCellData[] {
    const cells: GridCellData[] = [];

    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        cells.push(this.getCell(x, y));
      }
    }

    return cells;
  }

  /**
   * Get all cells in a circular area
   */
  getCellsInRadius(
    centerX: number,
    centerY: number,
    radius: number
  ): GridCellData[] {
    const cells: GridCellData[] = [];
    const radiusSquared = radius * radius;

    for (let x = centerX - radius; x <= centerX + radius; x++) {
      for (let y = centerY - radius; y <= centerY + radius; y++) {
        const distanceSquared = (x - centerX) * (x - centerX) + (y - centerY) * (y - centerY);
        if (distanceSquared <= radiusSquared) {
          cells.push(this.getCell(x, y));
        }
      }
    }

    return cells;
  }

  /**
   * Check if a cell exists (is loaded)
   */
  hasCell(gridX: number, gridY: number): boolean {
    const chunkCoord = gridToChunk(gridX, gridY);
    const chunkKeyStr = chunkKey(chunkCoord.chunkX, chunkCoord.chunkY);
    const chunk = this.chunks.get(chunkKeyStr);

    if (!chunk) return false;

    const cellKey = gridKey(gridX, gridY);
    return chunk.cells.has(cellKey);
  }

  /**
   * Add a structure to a chunk's structure index
   */
  addStructureToChunk(gridX: number, gridY: number, structureId: string): void {
    const chunk = this.getOrCreateChunk(gridX, gridY);
    chunk.structures.add(structureId);
    chunk.isDirty = true;
    chunk.lastAccessed = Date.now();
  }

  /**
   * Remove a structure from a chunk's structure index
   */
  removeStructureFromChunk(gridX: number, gridY: number, structureId: string): void {
    const chunkCoord = gridToChunk(gridX, gridY);
    const chunkKeyStr = chunkKey(chunkCoord.chunkX, chunkCoord.chunkY);
    const chunk = this.chunks.get(chunkKeyStr);

    if (chunk) {
      chunk.structures.delete(structureId);
      chunk.isDirty = true;
      chunk.lastAccessed = Date.now();
    }
  }

  /**
   * Get all structures in a chunk
   */
  getStructuresInChunk(chunkX: number, chunkY: number): string[] {
    const chunkKeyStr = chunkKey(chunkX, chunkY);
    const chunk = this.chunks.get(chunkKeyStr);
    return chunk ? Array.from(chunk.structures) : [];
  }

  /**
   * Preload chunks for specified coordinates
   */
  preloadChunks(chunkCoords: ChunkCoord[]): void {
    for (const coord of chunkCoords) {
      this.loadChunk(coord.chunkX, coord.chunkY);
    }
  }

  /**
   * Unload chunks that haven't been accessed recently
   */
  unloadStaleChunks(maxAge: number = 60000): void {
    const now = Date.now();
    const chunksToUnload: string[] = [];

    for (const [key, chunk] of this.chunks) {
      if (now - chunk.lastAccessed > maxAge && this.loadedChunks.size > this.maxLoadedChunks) {
        chunksToUnload.push(key);
      }
    }

    // Sort by lastAccessed time (oldest first) and unload
    chunksToUnload
      .map(key => ({ key, chunk: this.chunks.get(key)! }))
      .sort((a, b) => a.chunk.lastAccessed - b.chunk.lastAccessed)
      .slice(0, this.loadedChunks.size - this.maxLoadedChunks)
      .forEach(({ key, chunk }) => {
        this.unloadChunk(chunk.chunkX, chunk.chunkY);
      });
  }

  /**
   * Get all loaded chunks
   */
  getLoadedChunks(): ChunkCoord[] {
    return Array.from(this.loadedChunks).map(key => {
      const parts = key.split('_');
      return { chunkX: Number(parts[1]), chunkY: Number(parts[2]) };
    });
  }

  /**
   * Get chunk data for serialization
   */
  getChunkData(chunkX: number, chunkY: number): ChunkData | null {
    const key = chunkKey(chunkX, chunkY);
    return this.chunks.get(key) || null;
  }

  /**
   * Load chunk data from serialized data
   */
  loadChunkData(chunkData: any): void {
    const chunk: ChunkData = {
      chunkX: chunkData.chunkX,
      chunkY: chunkData.chunkY,
      cells: new Map(chunkData.cells || []),
      structures: new Set(chunkData.structures || []),
      lastAccessed: Date.now(),
      isDirty: false
    };

    const key = chunkKey(chunk.chunkX, chunk.chunkY);
    this.chunks.set(key, chunk);
    this.loadedChunks.add(key);

    this.events.onChunkLoaded?.(chunk);
  }

  /**
   * Get all dirty chunks (need saving)
   */
  getDirtyChunks(): ChunkData[] {
    return Array.from(this.chunks.values()).filter(chunk => chunk.isDirty);
  }

  /**
   * Mark all chunks as clean (saved)
   */
  markAllChunksClean(): void {
    for (const chunk of this.chunks.values()) {
      chunk.isDirty = false;
    }
  }

  /**
   * Clear all loaded chunks
   */
  clearAll(): void {
    this.chunks.clear();
    this.loadedChunks.clear();
  }

  /**
   * Get memory usage statistics
   */
  getStats() {
    const totalCells = Array.from(this.chunks.values())
      .reduce((total, chunk) => total + chunk.cells.size, 0);

    const totalStructures = Array.from(this.chunks.values())
      .reduce((total, chunk) => total + chunk.structures.size, 0);

    return {
      loadedChunks: this.loadedChunks.size,
      totalCells,
      totalStructures,
      memoryEstimate: (totalCells * 100 + totalStructures * 50) // rough estimate in bytes
    };
  }

  // Private methods

  private getOrCreateChunk(gridX: number, gridY: number): ChunkData {
    const chunkCoord = gridToChunk(gridX, gridY);
    return this.loadChunk(chunkCoord.chunkX, chunkCoord.chunkY);
  }

  private loadChunk(chunkX: number, chunkY: number): ChunkData {
    const key = chunkKey(chunkX, chunkY);

    let chunk = this.chunks.get(key);
    if (chunk) {
      chunk.lastAccessed = Date.now();
      return chunk;
    }

    // Create new chunk
    chunk = {
      chunkX,
      chunkY,
      cells: new Map(),
      structures: new Set(),
      lastAccessed: Date.now(),
      isDirty: false
    };

    this.chunks.set(key, chunk);
    this.loadedChunks.add(key);

    // Manage memory by unloading old chunks
    if (this.loadedChunks.size > this.maxLoadedChunks) {
      this.unloadStaleChunks();
    }

    this.events.onChunkLoaded?.(chunk);
    return chunk;
  }

  private unloadChunk(chunkX: number, chunkY: number): void {
    const key = chunkKey(chunkX, chunkY);
    const chunk = this.chunks.get(key);

    if (chunk) {
      this.events.onChunkUnloaded?.(chunk);
      this.chunks.delete(key);
      this.loadedChunks.delete(key);
    }
  }

  private createDefaultCell(x: number, y: number): GridCellData {
    // Generate some variety in base resources (same logic as original)
    // Clean map - no random resources
    // if (random < 10) { ... }

    return {
      x,
      y,
      zone: 'EMPTY',
      level: 1
      // baseResource removed
    };
  }
}