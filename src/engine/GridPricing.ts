import { GameState } from '../models/types';
import { GridValuation, Ideology, Constituency, Leader, IDEOLOGY_PROFILES } from './GridValuation';
import { GridValuationCalculator } from './GridValuationCalculator';

/**
 * Grid Pricing System
 * 
 * Calculates dynamic prices for grid cells based on valuation,
 * development level, ideology, and market factors.
 */

export interface GridPricing {
    gridX: number;
    gridY: number;
    basePrice: number;           // Starting price (1000 credits)
    currentValue: number;        // From valuation system
    marketPrice: number;         // What players pay to build here
    appreciationRate: number;    // % increase per turn
    lastUpdated: number;
}

/**
 * Calculate the price to build on a grid
 */
export function calculateGridPrice(
    state: GameState,
    gridX: number,
    gridY: number,
    constituency?: Constituency
): number {
    const basePrice = 1000;

    // Get valuation (or calculate if not cached)
    const valuation = GridValuationCalculator.calculateGridValuation(state, gridX, gridY);

    // Development multiplier (how built-up is the area)
    const developmentLevel = calculateDevelopmentLevel(state, gridX, gridY);
    const developmentMultiplier = 1.0 + (developmentLevel / 100);

    // Ideology multiplier
    const ideology = constituency?.ideology || 'CAPITALIST';
    const ideologyMultiplier = getIdeologyPriceMultiplier(ideology, valuation);

    // Leader bonus
    const leaderMultiplier = constituency?.currentLeader?.bonuses.valuationMultiplier || 1.0;

    // Time appreciation (1% per turn)
    const turnsPassed = Math.floor(state.epoch / 3600); // Assuming 1 hour per turn
    const timeMultiplier = Math.pow(1.01, turnsPassed);

    const finalPrice =
        basePrice *
        developmentMultiplier *
        ideologyMultiplier *
        leaderMultiplier *
        timeMultiplier;

    return Math.floor(finalPrice);
}

/**
 * Calculate development level (0-100) based on nearby structures
 */
function calculateDevelopmentLevel(
    state: GameState,
    gridX: number,
    gridY: number
): number {
    const radius = 10;
    let structureCount = 0;
    let maxStructures = 0;

    for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
            const distance = Math.abs(dx) + Math.abs(dy);
            if (distance <= radius) {
                maxStructures++;
                const hasStructure = state.structures.some(s =>
                    s.gridCell.x === gridX + dx && s.gridCell.y === gridY + dy
                );
                if (hasStructure) structureCount++;
            }
        }
    }

    return Math.min(100, (structureCount / maxStructures) * 100);
}

/**
 * Get ideology-specific price multiplier
 */
function getIdeologyPriceMultiplier(
    ideology: Ideology,
    valuation: GridValuation
): number {
    const profile = IDEOLOGY_PROFILES[ideology];
    const factors = valuation.factors;

    // Different ideologies value different factors more
    switch (ideology) {
        case 'CAPITALIST':
            // High commerce/employment = higher prices
            return 1.0 + ((factors.commerce + factors.employment) / 400);

        case 'SOCIALIST':
            // High education/healthcare = higher prices
            return 1.0 + ((factors.education + factors.healthcare) / 400);

        case 'GREEN':
            // High environment/low pollution = higher prices
            const envScore = (factors.environment - factors.pollution) / 200;
            return 1.0 + Math.max(0, envScore);

        case 'LIBERTARIAN':
            // More volatile pricing
            return 0.8 + (Math.random() * 0.4); // 0.8 to 1.2

        case 'AUTHORITARIAN':
            // Stable, controlled pricing
            return 1.0;

        case 'TECHNOCRATIC':
            // Balanced approach
            return 1.0 + (valuation.desirability / 200);

        default:
            return 1.0;
    }
}

/**
 * Get the constituency that contains a grid
 */
export function getConstituencyForGrid(
    state: GameState,
    gridX: number,
    gridY: number
): Constituency | undefined {
    if (!state.constituencies) return undefined;

    for (const constituencyId in state.constituencies) {
        const constituency = state.constituencies[constituencyId];
        const distance = Math.abs(constituency.centerGrid.x - gridX) +
            Math.abs(constituency.centerGrid.y - gridY);

        if (distance <= constituency.radius) {
            return constituency;
        }
    }

    return undefined;
}

/**
 * Calculate price for a grid including all factors
 */
export function getGridMarketPrice(
    state: GameState,
    gridX: number,
    gridY: number
): GridPricing {
    const constituency = getConstituencyForGrid(state, gridX, gridY);
    const marketPrice = calculateGridPrice(state, gridX, gridY, constituency);
    const valuation = GridValuationCalculator.calculateGridValuation(state, gridX, gridY);

    return {
        gridX,
        gridY,
        basePrice: 1000,
        currentValue: valuation.totalValue,
        marketPrice,
        appreciationRate: 1.0, // 1% per turn
        lastUpdated: Date.now(),
    };
}
