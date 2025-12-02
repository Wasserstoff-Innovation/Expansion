import { GameState, StructureInstance } from '../models/types';
import {
    GridImpactFactors,
    GridValuation,
    StructureImpactProfile,
    ImpactRange,
    IMPACT_RANGES,
    STRUCTURE_IMPACT_PROFILES,
    createEmptyImpactFactors,
    mergeImpactFactors,
    applyDecay,
    Ideology,
    getIdeologyWeights,
} from './GridValuation';

/**
 * Grid Valuation Calculator
 * 
 * Calculates property values for grid cells based on surrounding structures
 * and environmental factors.
 */
export class GridValuationCalculator {
    /**
     * Calculate valuation for a specific grid cell
     */
    static calculateGridValuation(
        state: GameState,
        gridX: number,
        gridY: number
    ): GridValuation {
        const factors = this.calculateImpactFactors(state, gridX, gridY);
        const { baseValue, improvementValue, totalValue, desirability, growthPotential } =
            this.calculateValues(factors);

        return {
            gridX,
            gridY,
            factors,
            baseValue,
            improvementValue,
            totalValue,
            desirability,
            growthPotential,
            lastCalculated: Date.now(),
        };
    }

    /**
     * Calculate all impact factors for a grid by scanning surrounding structures
     */
    private static calculateImpactFactors(
        state: GameState,
        gridX: number,
        gridY: number
    ): GridImpactFactors {
        let factors = createEmptyImpactFactors();

        // Scan in expanding circles for each range
        const ranges: ImpactRange[] = ['immediate', 'local', 'district', 'regional'];

        for (const range of ranges) {
            const radius = IMPACT_RANGES[range];
            const structures = this.getStructuresInRange(state, gridX, gridY, radius);

            for (const structure of structures) {
                const profile = STRUCTURE_IMPACT_PROFILES[structure.catalogType];
                if (!profile) continue;

                const distance = this.getDistance(gridX, gridY, structure.gridCell.x, structure.gridCell.y);
                const impacts = this.getImpactsForDistance(profile, distance);

                if (impacts) {
                    // Apply distance decay
                    const decayFactor = this.calculateDecayFactor(distance, radius);
                    const decayedImpacts = applyDecay(impacts, decayFactor);
                    factors = mergeImpactFactors(factors, decayedImpacts);
                }
            }
        }

        return factors;
    }

    /**
     * Get all structures within a certain range of a grid
     */
    private static getStructuresInRange(
        state: GameState,
        gridX: number,
        gridY: number,
        radius: number
    ): StructureInstance[] {
        return state.structures.filter(structure => {
            const distance = this.getDistance(gridX, gridY, structure.gridCell.x, structure.gridCell.y);
            return distance <= radius;
        });
    }

    /**
     * Calculate Manhattan distance between two grid cells
     */
    private static getDistance(x1: number, y1: number, x2: number, y2: number): number {
        return Math.abs(x1 - x2) + Math.abs(y1 - y2);
    }

    /**
     * Get the appropriate impact range for a given distance
     */
    private static getImpactsForDistance(
        profile: StructureImpactProfile,
        distance: number
    ): Partial<GridImpactFactors> | undefined {
        if (distance <= IMPACT_RANGES.immediate) {
            return profile.impacts.immediate;
        } else if (distance <= IMPACT_RANGES.local) {
            return profile.impacts.local;
        } else if (distance <= IMPACT_RANGES.district) {
            return profile.impacts.district;
        } else if (distance <= IMPACT_RANGES.regional) {
            return profile.impacts.regional;
        }
        return undefined;
    }

    /**
     * Calculate decay factor based on distance within a range
     * Returns 1.0 at center, decreasing to 0.5 at edge of range
     */
    private static calculateDecayFactor(distance: number, maxRange: number): number {
        if (distance === 0) return 1.0;
        const ratio = distance / maxRange;
        return Math.max(0.5, 1.0 - (ratio * 0.5));
    }

    /**
     * Calculate property values from impact factors
     */
    private static calculateValues(factors: GridImpactFactors): {
        baseValue: number;
        improvementValue: number;
        totalValue: number;
        desirability: number;
        growthPotential: number;
    } {
        // Calculate desirability score (0-100)
        const desirability = this.calculateDesirability(factors);

        // Base land value
        const baseValue = 1000;

        // Improvement value based on desirability
        const improvementValue = baseValue * (desirability / 100);

        // Total value
        const totalValue = baseValue + improvementValue;

        // Growth potential based on balance of factors
        const growthPotential = this.calculateGrowthPotential(factors);

        return {
            baseValue,
            improvementValue,
            totalValue,
            desirability,
            growthPotential,
        };
    }

    /**
     * Calculate desirability score from impact factors
     * Returns 0-100 score
     * @param factors Impact factors
     * @param ideology Optional ideology to use custom weights (defaults to CAPITALIST)
     */
    private static calculateDesirability(
        factors: GridImpactFactors,
        ideology: Ideology = 'CAPITALIST'
    ): number {
        // Get ideology-specific weights
        const weights = getIdeologyWeights(ideology);

        // Weighted sum of positive factors using ideology weights
        const positiveScore =
            (Math.max(0, factors.environment) * weights.environment) +
            (Math.min(100, factors.education) * weights.education) +
            (Math.min(100, factors.recreation) * weights.recreation) +
            (Math.min(100, factors.transportation) * weights.transportation) +
            (Math.min(100, factors.commerce) * weights.commerce) +
            (Math.min(100, factors.employment) * weights.employment) +
            (Math.min(100, factors.healthcare) * weights.healthcare) +
            (Math.min(100, factors.safety) * weights.safety);

        // Pollution is a negative factor (ideology-specific penalty)
        const pollutionPenalty = Math.abs(Math.min(0, factors.pollution)) * weights.pollutionPenalty;

        // Population density has diminishing returns
        const populationBonus = Math.min(20, Math.sqrt(factors.population) * 0.5);

        const rawScore = positiveScore + populationBonus - pollutionPenalty;

        // Clamp to 0-100
        return Math.max(0, Math.min(100, rawScore));
    }

    /**
     * Calculate growth potential
     * Returns -100 to +100 score
     */
    private static calculateGrowthPotential(factors: GridImpactFactors): number {
        // High employment + low population = growth potential
        const employmentFactor = factors.employment / 100;
        const populationFactor = Math.min(1, factors.population / 500);

        // Good infrastructure + low development = opportunity
        const infrastructureFactor =
            (factors.transportation + factors.commerce) / 200;

        // Low pollution = attractive for development
        const environmentFactor =
            (100 + factors.pollution) / 100; // Convert -100 to 0 into 0 to 1

        const potential =
            (employmentFactor * 30) +
            (infrastructureFactor * 30) +
            (environmentFactor * 20) +
            ((1 - populationFactor) * 20); // Inverse population

        // Convert to -100 to +100 range
        return (potential - 50) * 2;
    }

    /**
     * Batch calculate valuations for multiple grids
     * More efficient than calculating one at a time
     */
    static calculateBatchValuations(
        state: GameState,
        grids: Array<{ x: number; y: number }>
    ): Map<string, GridValuation> {
        const results = new Map<string, GridValuation>();

        for (const grid of grids) {
            const key = `${grid.x},${grid.y}`;
            const valuation = this.calculateGridValuation(state, grid.x, grid.y);
            results.set(key, valuation);
        }

        return results;
    }

    /**
     * Get grids affected by a structure placement
     * Returns all grids within the structure's maximum impact range
     */
    static getAffectedGrids(
        structure: StructureInstance
    ): Array<{ x: number; y: number }> {
        const profile = STRUCTURE_IMPACT_PROFILES[structure.catalogType];
        if (!profile) return [];

        // Find maximum impact range
        let maxRange = 0;
        if (profile.impacts.immediate) maxRange = IMPACT_RANGES.immediate;
        if (profile.impacts.local) maxRange = IMPACT_RANGES.local;
        if (profile.impacts.district) maxRange = IMPACT_RANGES.district;
        if (profile.impacts.regional) maxRange = IMPACT_RANGES.regional;

        if (maxRange === 0) return [];

        // Generate all grids within range
        const affected: Array<{ x: number; y: number }> = [];
        const { x: centerX, y: centerY } = structure.gridCell;

        for (let dx = -maxRange; dx <= maxRange; dx++) {
            for (let dy = -maxRange; dy <= maxRange; dy++) {
                const distance = Math.abs(dx) + Math.abs(dy);
                if (distance <= maxRange) {
                    affected.push({ x: centerX + dx, y: centerY + dy });
                }
            }
        }

        return affected;
    }
}
