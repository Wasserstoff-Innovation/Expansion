/**
 * Coordinate system utilities for orthogonal grid with infinite bounds
 * Replaces isometric coordinate conversion with simple 1:1 mapping
 */

export interface GridCoord {
  x: number;
  y: number;
}

export interface ScreenCoord {
  x: number;
  y: number;
}

export interface ChunkCoord {
  chunkX: number;
  chunkY: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

// Constants for grid rendering
export const TILE_SIZE = 32; // 32x32 pixel tiles for orthogonal view
export const CHUNK_SIZE = 32; // 32x32 tiles per chunk

/**
 * Convert screen coordinates to world grid coordinates
 * @param screenX Screen pixel X coordinate
 * @param screenY Screen pixel Y coordinate
 * @param cameraX Camera offset X
 * @param cameraY Camera offset Y
 * @param zoom Current zoom level (1.0 = normal)
 */
export function screenToGrid(
  screenX: number,
  screenY: number,
  cameraX: number,
  cameraY: number,
  zoom: number = 1.0
): GridCoord {
  // Convert screen coordinates to world coordinates
  const worldX = (screenX / zoom) + cameraX;
  const worldY = (screenY / zoom) + cameraY;

  // Convert world coordinates to grid coordinates
  const gridX = Math.floor(worldX / TILE_SIZE);
  const gridY = Math.floor(worldY / TILE_SIZE);

  return { x: gridX, y: gridY };
}

/**
 * Convert world grid coordinates to screen coordinates
 * @param gridX Grid X coordinate
 * @param gridY Grid Y coordinate
 * @param cameraX Camera offset X
 * @param cameraY Camera offset Y
 * @param zoom Current zoom level (1.0 = normal)
 */
export function gridToScreen(
  gridX: number,
  gridY: number,
  cameraX: number,
  cameraY: number,
  zoom: number = 1.0
): ScreenCoord {
  // Convert grid to world coordinates
  const worldX = gridX * TILE_SIZE;
  const worldY = gridY * TILE_SIZE;

  // Convert world to screen coordinates
  const screenX = (worldX - cameraX) * zoom;
  const screenY = (worldY - cameraY) * zoom;

  return { x: screenX, y: screenY };
}

/**
 * Convert grid coordinates to chunk coordinates
 */
export function gridToChunk(gridX: number, gridY: number): ChunkCoord {
  const chunkX = Math.floor(gridX / CHUNK_SIZE);
  const chunkY = Math.floor(gridY / CHUNK_SIZE);
  return { chunkX, chunkY };
}

/**
 * Get the local coordinates within a chunk (0 to CHUNK_SIZE-1)
 */
export function getLocalChunkCoord(gridX: number, gridY: number): GridCoord {
  let localX = gridX % CHUNK_SIZE;
  let localY = gridY % CHUNK_SIZE;

  // Handle negative coordinates properly
  if (localX < 0) localX += CHUNK_SIZE;
  if (localY < 0) localY += CHUNK_SIZE;

  return { x: localX, y: localY };
}

/**
 * Convert chunk coordinates and local coordinates back to grid coordinates
 */
export function chunkToGrid(
  chunkX: number,
  chunkY: number,
  localX: number,
  localY: number
): GridCoord {
  return {
    x: chunkX * CHUNK_SIZE + localX,
    y: chunkY * CHUNK_SIZE + localY
  };
}

/**
 * Get all chunk coordinates that are visible in the current viewport
 */
export function getVisibleChunks(
  cameraX: number,
  cameraY: number,
  viewportWidth: number,
  viewportHeight: number,
  zoom: number
): ChunkCoord[] {
  // Calculate world bounds of visible area
  const worldLeft = cameraX;
  const worldRight = cameraX + (viewportWidth / zoom);
  const worldTop = cameraY;
  const worldBottom = cameraY + (viewportHeight / zoom);

  // Convert to grid coordinates
  const gridLeft = Math.floor(worldLeft / TILE_SIZE);
  const gridRight = Math.floor(worldRight / TILE_SIZE);
  const gridTop = Math.floor(worldTop / TILE_SIZE);
  const gridBottom = Math.floor(worldBottom / TILE_SIZE);

  // Convert to chunk coordinates
  const chunkLeft = Math.floor(gridLeft / CHUNK_SIZE);
  const chunkRight = Math.floor(gridRight / CHUNK_SIZE);
  const chunkTop = Math.floor(gridTop / CHUNK_SIZE);
  const chunkBottom = Math.floor(gridBottom / CHUNK_SIZE);

  const chunks: ChunkCoord[] = [];

  for (let chunkX = chunkLeft; chunkX <= chunkRight; chunkX++) {
    for (let chunkY = chunkTop; chunkY <= chunkBottom; chunkY++) {
      chunks.push({ chunkX, chunkY });
    }
  }

  return chunks;
}

/**
 * Calculate Manhattan distance between two grid points
 */
export function manhattanDistance(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): number {
  return Math.abs(toX - fromX) + Math.abs(toY - fromY);
}

/**
 * Calculate Euclidean distance between two grid points
 */
export function euclideanDistance(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): number {
  const dx = toX - fromX;
  const dy = toY - fromY;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Check if a grid coordinate is within a rectangular bounds
 */
export function isInBounds(
  gridX: number,
  gridY: number,
  bounds: WorldBounds
): boolean {
  return gridX >= bounds.minX && gridX <= bounds.maxX &&
         gridY >= bounds.minY && gridY <= bounds.maxY;
}

/**
 * Get a unique string key for a grid coordinate (for Map/Set storage)
 */
export function gridKey(gridX: number, gridY: number): string {
  return `${gridX},${gridY}`;
}

/**
 * Parse a grid key back to coordinates
 */
export function parseGridKey(key: string): GridCoord {
  const [x, y] = key.split(',').map(Number);
  return { x, y };
}

/**
 * Get a unique string key for a chunk coordinate
 */
export function chunkKey(chunkX: number, chunkY: number): string {
  return `chunk_${chunkX}_${chunkY}`;
}

/**
 * Parse a chunk key back to coordinates
 */
export function parseChunkKey(key: string): ChunkCoord {
  const parts = key.split('_');
  return { chunkX: Number(parts[1]), chunkY: Number(parts[2]) };
}

/**
 * Get all grid coordinates within a radius of a center point
 */
export function getGridCircle(
  centerX: number,
  centerY: number,
  radius: number,
  useEuclidean: boolean = false
): GridCoord[] {
  const coords: GridCoord[] = [];

  for (let x = centerX - radius; x <= centerX + radius; x++) {
    for (let y = centerY - radius; y <= centerY + radius; y++) {
      const distance = useEuclidean
        ? euclideanDistance(centerX, centerY, x, y)
        : manhattanDistance(centerX, centerY, x, y);

      if (distance <= radius) {
        coords.push({ x, y });
      }
    }
  }

  return coords;
}