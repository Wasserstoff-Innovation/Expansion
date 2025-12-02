import { GameState } from '../models/types';
import { ChunkSystem } from '../engine/ChunkSystem';
import {
    screenToGrid,
    gridToScreen,
    getVisibleChunks,
    TILE_SIZE,
    GridCoord
} from '../utils/coordinates';
import { NaturalFeature, FEATURE_VISUALS } from '../engine/NaturalFeatures';

export class Renderer {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private assets: Record<string, HTMLImageElement> = {};
    private tileSize = TILE_SIZE; // 32x32 pixel tiles for orthogonal view
    private camera = { x: 0, y: 0, zoom: 1.0 }; // Fixed zoom at 1.0
    private chunkSystem: ChunkSystem;

    constructor(canvas: HTMLCanvasElement, chunkSystem: ChunkSystem) {
        this.canvas = canvas;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('No 2D context');
        this.ctx = ctx;
        this.chunkSystem = chunkSystem;

        // Set canvas size
        this.canvas.width = 1200;
        this.canvas.height = 800;
        this.setupInput();
    }

    /**
     * Convert screen coordinates to grid coordinates (simple and reliable!)
     */
    private getGridFromScreen(screenX: number, screenY: number): GridCoord {
        return screenToGrid(screenX, screenY, this.camera.x, this.camera.y, this.camera.zoom);
    }

    /**
     * Convert grid coordinates to screen coordinates
     */
    private getScreenFromGrid(gridX: number, gridY: number): { x: number, y: number } {
        return gridToScreen(gridX, gridY, this.camera.x, this.camera.y, this.camera.zoom);
    }

    async loadAssets() {
        const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.src = src;
        });

        this.assets['terrain'] = await loadImage('/assets/terrain.png');
        this.assets['structures'] = await loadImage('/assets/structures.png');
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    setupInput() {
        let isDragging = false;
        let lastX = 0;
        let lastY = 0;

        this.canvas.addEventListener('mousedown', (e) => {
            isDragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
        });

        window.addEventListener('mouseup', () => isDragging = false);

        this.canvas.addEventListener('mousemove', (e) => {
            if (isDragging) {
                const dx = e.clientX - lastX;
                const dy = e.clientY - lastY;
                this.camera.x -= dx / this.camera.zoom;
                this.camera.y -= dy / this.camera.zoom;
                lastX = e.clientX;
                lastY = e.clientY;
            }

            // Hover logic
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            const hoveredCell = this.getGridFromScreen(mouseX, mouseY);
            this.lastHoveredCell = hoveredCell;

            if (this.onHover) {
                this.onHover(hoveredCell.x, hoveredCell.y);
            }
        });

        // Zoom disabled as per user request
        // this.canvas.addEventListener('wheel', (e) => {
        //     e.preventDefault();
        //     const zoomSpeed = 0.1;
        //     if (e.deltaY < 0) {
        //         this.camera.zoom *= (1 + zoomSpeed);
        //     } else {
        //         this.camera.zoom /= (1 + zoomSpeed);
        //     }
        // });
    }

    public onHover: ((x: number, y: number) => void) | null = null;
    public ghostStructure: { x: number, y: number, type: string } | null = null;
    public lastHoveredCell: { x: number, y: number } | null = null;

    draw(gameState: GameState) {
        // Clear canvas
        this.ctx.fillStyle = '#1a1a2e';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Save context for zoom transformation
        this.ctx.save();

        // Apply zoom transformation (zoom around center of canvas)
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2;
        this.ctx.translate(centerX, centerY);
        this.ctx.scale(this.camera.zoom, this.camera.zoom);
        this.ctx.translate(-centerX, -centerY);

        // Get visible chunks based on camera position and viewport
        const visibleChunks = getVisibleChunks(
            this.camera.x,
            this.camera.y,
            this.canvas.width,
            this.canvas.height,
            this.camera.zoom
        );

        // Preload visible chunks
        this.chunkSystem.preloadChunks(visibleChunks);

        // Draw Natural Features FIRST (as background terrain)
        const naturalFeatures = (gameState as any).naturalFeatures as NaturalFeature[] | undefined;
        if (naturalFeatures) {
            // Filter features visible in current viewport
            const visibleFeatures = naturalFeatures.filter(feature => {
                const chunkCoord = this.getChunkForGrid(feature.gridCell.x, feature.gridCell.y);
                return visibleChunks.some(vc =>
                    vc.chunkX === chunkCoord.chunkX && vc.chunkY === chunkCoord.chunkY
                );
            });

            // Draw features as background terrain
            for (const feature of visibleFeatures) {
                this.drawNaturalFeature(feature);
            }
        }

        // Draw grid tiles for visible chunks (on top of natural features)
        for (const chunkCoord of visibleChunks) {
            this.drawChunk(chunkCoord.chunkX, chunkCoord.chunkY);
        }

        // Draw structures (only those in visible chunks)
        const visibleStructures = gameState.structures.filter(structure => {
            const chunkCoord = this.getChunkForGrid(structure.gridCell.x, structure.gridCell.y);
            return visibleChunks.some(vc =>
                vc.chunkX === chunkCoord.chunkX && vc.chunkY === chunkCoord.chunkY
            );
        });

        // Sort structures by Y coordinate for proper layering (top to bottom)
        visibleStructures.sort((a, b) => a.gridCell.y - b.gridCell.y);

        for (const structure of visibleStructures) {
            // Only draw non-zone structures (miners, energy buildings)
            // The original condition `if (!structure.catalogType.includes('ZONE'))` is removed
            // as the instruction implies drawing all structures and the `drawOrthogonalStructure`
            // function now handles different types.
            this.drawOrthogonalStructure(structure.gridCell.x, structure.gridCell.y, structure.catalogType, structure);
        }

        // Draw Ghost Structure
        if (this.ghostStructure) {
            this.ctx.globalAlpha = 0.5;
            // Pass null for the structure object as it's a ghost, not a real structure instance
            this.drawOrthogonalStructure(this.ghostStructure.x, this.ghostStructure.y, this.ghostStructure.type, null);
            this.ctx.globalAlpha = 1.0;
        }

        // Draw Hover Highlight (Grid Selector)
        if (this.lastHoveredCell) {
            const { x, y } = this.lastHoveredCell;
            const pos = this.getScreenFromGrid(x, y);

            // Subtle border only - no fill "light up" effect
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(pos.x, pos.y, this.tileSize, this.tileSize);
        }

        // Restore context
        this.ctx.restore();

        // Draw UI overlay (coordinates, debug info) without zoom transformation
        this.drawUIOverlay();
    }

    private drawChunk(chunkX: number, chunkY: number) {
        const chunkData = this.chunkSystem.getChunkData(chunkX, chunkY);
        if (!chunkData) return;

        // Draw all cells in this chunk
        for (const [cellKey, cell] of chunkData.cells) {
            this.drawOrthogonalTile(cell.x, cell.y, cell);
        }
    }

    private getChunkForGrid(gridX: number, gridY: number): { chunkX: number, chunkY: number } {
        const CHUNK_SIZE = 32; // From coordinates.ts
        return {
            chunkX: Math.floor(gridX / CHUNK_SIZE),
            chunkY: Math.floor(gridY / CHUNK_SIZE)
        };
    }

    private drawOrthogonalTile(gridX: number, gridY: number, cell: any) {
        const pos = this.getScreenFromGrid(gridX, gridY);

        // Draw tile base (square)
        // Draw tile base (square)
        // CHANGED: No solid fill for empty tiles to avoid "already filled" look
        // this.ctx.fillStyle = '#2a2a3e'; 
        // this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

        // Zone color overlay
        if (cell && cell.zone !== 'EMPTY') {
            let zoneColor = 'rgba(100, 100, 100, 0.4)';

            if (cell.zone === 'RES') zoneColor = 'rgba(100, 200, 100, 0.6)';
            else if (cell.zone === 'COM') zoneColor = 'rgba(200, 100, 255, 0.6)';
            else if (cell.zone === 'IND') zoneColor = 'rgba(255, 150, 50, 0.6)';

            this.ctx.fillStyle = zoneColor;
            this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);
        }

        // Base resource indicator - REMOVED
        // if (cell && cell.baseResource) { ... }

        // Tile border
        this.ctx.strokeStyle = 'rgba(0, 217, 255, 0.25)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(pos.x, pos.y, this.tileSize, this.tileSize);

        // Grid coordinates (debug - every 10th tile)
        if (gridX % 10 === 0 && gridY % 10 === 0) {
            this.ctx.fillStyle = 'rgba(0, 217, 255, 0.7)';
            this.ctx.font = 'bold 10px monospace';
            this.ctx.fillText(`${gridX},${gridY}`, pos.x + 2, pos.y + 12);
        }
    }

    private drawOrthogonalStructure(gridX: number, gridY: number, type: string, structure?: any) {
        const pos = this.getScreenFromGrid(gridX, gridY);



        // Services - purple/green/red
        // Road - Black with white dotted line
        if (type.includes('ROAD')) {
            this.ctx.fillStyle = '#111';
            this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

            // White dotted line
            this.ctx.strokeStyle = '#fff';
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([4, 4]);
            this.ctx.beginPath();
            this.ctx.moveTo(pos.x + this.tileSize / 2, pos.y);
            this.ctx.lineTo(pos.x + this.tileSize / 2, pos.y + this.tileSize);
            this.ctx.moveTo(pos.x, pos.y + this.tileSize / 2);
            this.ctx.lineTo(pos.x + this.tileSize, pos.y + this.tileSize / 2);
            this.ctx.stroke();
            this.ctx.setLineDash([]);

            return; // Skip default drawing
        }

        // Structure color coding
        let color = 'rgba(150, 150, 150, 0.8)';
        if (type.includes('MINER')) color = '#8B4513'; // Brown
        else if (type.includes('POWER')) color = '#FF4500'; // Orange
        else if (type.includes('ZONE_RES')) color = '#228B22'; // Green
        else if (type.includes('ZONE_COM')) color = '#4169E1'; // Blue
        else if (type.includes('ZONE_IND')) color = '#FFD700'; // Gold

        // Draw square structure tile - Full Fill
        this.ctx.fillStyle = color;
        this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

        // Add border for clarity (keeping it simple)
        this.ctx.strokeStyle = this.lightenColor(color, 30);
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(pos.x, pos.y, this.tileSize, this.tileSize);

        // Connectivity Warning for Zones
        if (type.includes('ZONE') && structure) {
            if (structure.isConnected === false) {
                this.ctx.fillStyle = '#ff3333';
                this.ctx.font = 'bold 24px Arial';
                this.ctx.textAlign = 'right';
                this.ctx.textBaseline = 'top';
                this.ctx.shadowColor = 'black';
                this.ctx.shadowBlur = 4;
                this.ctx.fillText('!', pos.x + this.tileSize - 4, pos.y + 2);
                this.ctx.shadowBlur = 0;
            }
        }

        // Structure type indicator - Centered and larger, or removed if preferred.
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        this.ctx.font = 'bold 14px monospace';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        let symbol = '';
        if (type.includes('MINER_ORE')) symbol = 'M';
        else if (type.includes('POWER')) symbol = '⚡';
        else if (type.includes('ZONE_RES')) symbol = '🏠';
        else if (type.includes('ZONE_COM')) symbol = '🏢';
        else if (type.includes('ZONE_IND')) symbol = '🏭';

        if (symbol) {
            this.ctx.fillText(symbol, pos.x + this.tileSize / 2, pos.y + this.tileSize / 2 + 1);
        }

        // Reset text align
        this.ctx.textAlign = 'start';
        this.ctx.textBaseline = 'alphabetic';
    }

    private drawUIOverlay() {
        // Draw UI elements that shouldn't be affected by zoom
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(10, 10, 200, 60);

        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        this.ctx.font = '12px monospace';
        this.ctx.fillText(`Camera: ${Math.round(this.camera.x)}, ${Math.round(this.camera.y)}`, 15, 25);
        this.ctx.fillText(`Zoom: ${this.camera.zoom.toFixed(2)}`, 15, 40);

        if (this.lastHoveredCell) {
            this.ctx.fillText(`Hover: ${this.lastHoveredCell.x}, ${this.lastHoveredCell.y}`, 15, 55);
        }

        // Show chunk info
        const stats = this.chunkSystem.getStats();
        this.ctx.fillText(`Chunks: ${stats.loadedChunks} | Cells: ${stats.totalCells}`, 15, 70);
    }

    private lightenColor(color: string, percent: number): string {
        const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!match) return color;

        const r = Math.min(255, parseInt(match[1]) + percent);
        const g = Math.min(255, parseInt(match[2]) + percent);
        const b = Math.min(255, parseInt(match[3]) + percent);
        const a = match[4] || '1';

        return `rgba(${r}, ${g}, ${b}, ${a})`;
    }

    private darkenColor(color: string, percent: number): string {
        const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (!match) return color;

        const r = Math.max(0, parseInt(match[1]) - percent);
        const g = Math.max(0, parseInt(match[2]) - percent);
        const b = Math.max(0, parseInt(match[3]) - percent);
        const a = match[4] || '1';

        return `rgba(${r}, ${g}, ${b}, ${a})`;
    }

    drawTile(x: number, y: number, type: string, zoneType?: string) {
        // Legacy method - keeping for compatibility
        this.drawOrthogonalTile(x, y, { zone: zoneType || 'EMPTY' });
    }

    drawStructure(x: number, y: number, type: string) {
        // Legacy method - keeping for compatibility
        this.drawOrthogonalStructure(x, y, type);
    }

    getGridCell(canvasX: number, canvasY: number): { x: number; y: number } {
        return this.getGridFromScreen(canvasX, canvasY);
    }

    /**
     * Draw natural features (highways, rivers, lakes, mountains, etc.)
     */
    private drawNaturalFeature(feature: NaturalFeature): void {
        const pos = this.getScreenFromGrid(feature.gridCell.x, feature.gridCell.y);

        // Draw based on feature type
        switch (feature.type) {
            case 'HIGHWAY':
                // Draw highway as SOLID gray road (no arrows)
                this.ctx.fillStyle = '#6B7280'; // Medium gray cement
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

                // Add simple lane markings (dashed center line)
                this.ctx.strokeStyle = '#FFFFFF';
                this.ctx.lineWidth = 2;
                this.ctx.setLineDash([4, 4]); // Dashed line
                this.ctx.beginPath();
                this.ctx.moveTo(pos.x + this.tileSize / 2, pos.y);
                this.ctx.lineTo(pos.x + this.tileSize / 2, pos.y + this.tileSize);
                this.ctx.stroke();
                this.ctx.setLineDash([]); // Reset to solid
                break;

            case 'RIVER':
                // Draw river as SOLID bright blue water (no arrows)
                this.ctx.fillStyle = '#3B82F6'; // Bright blue
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

                // Add subtle water texture (no animated gradient)
                this.ctx.fillStyle = 'rgba(147, 197, 253, 0.2)'; // Light blue overlay
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);
                break;

            case 'LAKE':
                // Draw lake as SOLID deep blue water (no ripples)
                this.ctx.fillStyle = '#2563EB'; // Deep bright blue
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

                // Add subtle lighter overlay for depth
                this.ctx.fillStyle = 'rgba(96, 165, 250, 0.15)';
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);
                break;

            case 'MOUNTAIN':
                // Draw mountain as brown terrain
                this.ctx.fillStyle = '#92400E'; // Dark brown
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

                // Draw triangle for mountain peak
                this.ctx.fillStyle = '#78350F';
                this.ctx.beginPath();
                this.ctx.moveTo(pos.x + this.tileSize / 2, pos.y + 4);
                this.ctx.lineTo(pos.x + 4, pos.y + this.tileSize - 4);
                this.ctx.lineTo(pos.x + this.tileSize - 4, pos.y + this.tileSize - 4);
                this.ctx.closePath();
                this.ctx.fill();

                // Snow cap for high elevation
                if (feature.metadata.elevation && feature.metadata.elevation > 70) {
                    this.ctx.fillStyle = '#FFFFFF';
                    this.ctx.beginPath();
                    this.ctx.moveTo(pos.x + this.tileSize / 2, pos.y + 4);
                    this.ctx.lineTo(pos.x + this.tileSize / 2 - 6, pos.y + 14);
                    this.ctx.lineTo(pos.x + this.tileSize / 2 + 6, pos.y + 14);
                    this.ctx.closePath();
                    this.ctx.fill();
                }
                break;

            case 'FOREST':
                // Draw forest as bright green
                this.ctx.fillStyle = '#16A34A'; // Bright green
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

                // Draw tree shapes
                this.ctx.fillStyle = '#15803D';
                for (let i = 0; i < 4; i++) {
                    const offsetX = (i % 2) * 16 + 8;
                    const offsetY = Math.floor(i / 2) * 16 + 8;
                    this.ctx.beginPath();
                    this.ctx.arc(pos.x + offsetX, pos.y + offsetY, 5, 0, Math.PI * 2);
                    this.ctx.fill();
                }
                break;

            case 'ORE_DEPOSIT':
                // Draw ore deposit with brown background
                this.ctx.fillStyle = '#92400E';
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

                // Add ore icon
                this.ctx.fillStyle = '#FFFFFF';
                this.ctx.font = 'bold 20px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText('⛏️', pos.x + this.tileSize / 2, pos.y + this.tileSize / 2);
                break;

            case 'OIL_FIELD':
                // Draw oil field with dark background
                this.ctx.fillStyle = '#1F2937';
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

                // Add oil icon
                this.ctx.fillStyle = '#FFFFFF';
                this.ctx.font = 'bold 20px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText('🛢️', pos.x + this.tileSize / 2, pos.y + this.tileSize / 2);
                break;

            case 'CRYSTAL_VEIN':
                // Draw crystal vein with cyan background
                this.ctx.fillStyle = '#0891B2';
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

                // Add crystal icon
                this.ctx.fillStyle = '#FFFFFF';
                this.ctx.font = 'bold 20px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText('💎', pos.x + this.tileSize / 2, pos.y + this.tileSize / 2);
                break;

            case 'FERTILE_LAND':
                // Draw fertile land as light green
                this.ctx.fillStyle = '#84CC16';
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);
                break;

            case 'DESERT':
                // Draw desert as sandy color
                this.ctx.fillStyle = '#F59E0B';
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);
                break;

            case 'WETLAND':
                // Draw wetland as murky green
                this.ctx.fillStyle = '#65A30D';
                this.ctx.fillRect(pos.x, pos.y, this.tileSize, this.tileSize);

                // Add marsh grass
                this.ctx.strokeStyle = '#3F6212';
                this.ctx.lineWidth = 2;
                for (let i = 0; i < 4; i++) {
                    const x = pos.x + (i % 2) * 16 + 8;
                    const y = pos.y + Math.floor(i / 2) * 16 + 8;
                    this.ctx.beginPath();
                    this.ctx.moveTo(x, y + 5);
                    this.ctx.lineTo(x, y - 5);
                    this.ctx.stroke();
                }
                break;
        }

        // Add subtle border
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(pos.x, pos.y, this.tileSize, this.tileSize);
    }
}
