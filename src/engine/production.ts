import { GameState, StructureInstance, ResourceAmount } from '../models/types';
import { STRUCTURES_CATALOG } from '../data/catalogs';

export function updateProduction(gameState: GameState, currentEpoch: number) {
    gameState.structures.forEach(structure => {
        const catalogEntry = STRUCTURES_CATALOG[structure.catalogType];
        if (!catalogEntry || !catalogEntry.resourceOutput) return;

        const elapsedHours = currentEpoch - structure.lastUpdateEpoch;
        if (elapsedHours <= 0) return;

        const output = catalogEntry.resourceOutput;

        // Produce resources
        for (const [resourceId, rate] of Object.entries(output.perHour)) {
            const produced = rate * elapsedHours;
            const currentStock = structure.stock[resourceId] || 0;
            const cap = output.storageCap[resourceId] || Infinity;

            structure.stock[resourceId] = Math.min(currentStock + produced, cap);
        }

        structure.lastUpdateEpoch = currentEpoch;
    });

    gameState.epoch = currentEpoch;
}
