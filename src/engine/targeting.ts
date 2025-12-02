import { GameState, GridCell } from '../models/types';

export type TargetType = 'CELL' | 'AREA' | 'PLAYER' | 'STRUCTURE';
export type AreaShape = 'RADIUS' | 'LINE' | 'CONE';

export interface TargetResult {
    valid: boolean;
    cells: { x: number, y: number }[];
    message?: string;
}

export class TargetingEngine {

    static validateTarget(
        state: GameState,
        targetType: TargetType,
        origin: { x: number, y: number },
        params: any
    ): TargetResult {

        if (targetType === 'CELL') {
            // Simple bounds check
            if (origin.x < 0 || origin.x >= 20 || origin.y < 0 || origin.y >= 20) {
                return { valid: false, cells: [], message: "Out of bounds" };
            }
            return { valid: true, cells: [origin] };
        }

        if (targetType === 'AREA') {
            const shape = params.shape as AreaShape;
            const range = params.range || 1;
            const cells: { x: number, y: number }[] = [];

            if (shape === 'RADIUS') {
                for (let dy = -range; dy <= range; dy++) {
                    for (let dx = -range; dx <= range; dx++) {
                        if (Math.abs(dx) + Math.abs(dy) <= range) { // Manhattan distance
                            const nx = origin.x + dx;
                            const ny = origin.y + dy;
                            if (nx >= 0 && nx < 20 && ny >= 0 && ny < 20) {
                                cells.push({ x: nx, y: ny });
                            }
                        }
                    }
                }
            }
            // Add LINE and CONE logic here later

            return { valid: true, cells };
        }

        return { valid: false, cells: [], message: "Unknown target type" };
    }

    static applyEffect(state: GameState, effectId: string, cells: { x: number, y: number }[]) {
        // Apply effect logic
        // e.g., DESTROY_STRUCTURE, FREEZE_PRODUCTION, etc.
        console.log(`Applying effect ${effectId} to ${cells.length} cells`);

        for (const cell of cells) {
            // Find structure at cell
            const struct = state.structures.find(s => s.gridCell.x === cell.x && s.gridCell.y === cell.y);

            if (effectId === 'DESTROY' && struct) {
                // Remove structure
                const idx = state.structures.indexOf(struct);
                if (idx > -1) state.structures.splice(idx, 1);

                // Reset grid
                const gridIdx = cell.y * 20 + cell.x;
                if (state.grid[gridIdx]) {
                    state.grid[gridIdx].zone = 'EMPTY';
                    state.grid[gridIdx].ownerId = undefined;
                    state.grid[gridIdx].level = 0;
                }
            }
        }
    }
}
