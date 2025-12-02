import { DeterministicRNG } from './rng';
import { ConfigLoader, CardConfig } from '../config/loader';
import { GameState, CardInstance } from '../models/types';

export interface DrawContext {
    epochHour: number;
    playerId: string;
    deckIds: string[];
    hand: CardInstance[];
    inPlayCounts: Record<string, number>;
    recentPlays: Array<{ cardId: string; hour: number }>;
    pityCounters: Record<string, number>;
    state: GameState;
}

export class CardDrawEngine {
    /**
     * Calculate the cost to draw a card
     * 1st draw per hour is free, subsequent draws use accelerated formula
     */
    static getDrawCost(ctx: DrawContext, nthDrawThisHour: number): number {
        if (nthDrawThisHour === 1) return 0; // Free draw

        const rules = ConfigLoader.getDrawRules();
        const base = rules.baseCreditsCost;

        // Each draw costs 10% more than the previous
        // Draw 2: base * 1.0 = 10
        // Draw 3: base * 1.1 = 11
        // Draw 4: base * 1.21 = 12.1
        // etc.
        const multiplier = Math.pow(1.1, nthDrawThisHour - 2);

        return Math.ceil(base * multiplier);
    }

    /**
     * Calculate weight for a specific card based on:
     * - Rarity × pool
     * - Duplicate dampening
     * - Deck heat (spam penalty)
     * - Synergy boosts
     * - Pity timers
     */
    static cardWeight(ctx: DrawContext, cardId: string): number {
        const rules = ConfigLoader.getDrawRules();
        const card = ConfigLoader.getCard(cardId);

        if (!card || card.pool <= 0) return 0;

        // Base: rarity × pool
        let weight = rules.rarityWeights[card.rarity] * Math.max(1, card.pool);

        // Duplicate dampening
        if (rules.duplicateDampening.enabled) {
            const inHand = ctx.hand.filter(instance => instance.cardId === cardId).length;
            const onBoard = ctx.inPlayCounts[cardId] || 0;

            if (inHand > 0) {
                weight *= rules.duplicateDampening.weightMulIfInHand;
            }
            if (onBoard > 0) {
                weight *= rules.duplicateDampening.weightMulIfOnBoard;
            }
        }

        // Deck heat (recent spam penalty)
        const windowHours = rules.deckHeat.windowHours;
        const penalty = rules.deckHeat.heatPenaltyPerPlay;
        const minMul = rules.deckHeat.minMul;

        const recentPlays = ctx.recentPlays.filter(
            p => ctx.epochHour - p.hour <= windowHours && p.cardId === cardId
        ).length;

        weight *= Math.max(minMul, 1 - penalty * recentPlays);

        // Synergy boosts (board-state aware)
        weight *= this.getSynergyMultiplier(ctx, cardId);

        // Pity: massively boost if pity triggered for this rarity
        const pityRarity = this.getPityTriggeredRarity(ctx);
        if (pityRarity && card.rarity === pityRarity) {
            weight *= 1000; // Guarantee this rarity
        }

        return weight;
    }

    /**
     * Check if pity timer has triggered for any rarity
     */
    private static getPityTriggeredRarity(ctx: DrawContext): string | null {
        const rules = ConfigLoader.getDrawRules();

        for (const pityRule of rules.pity) {
            const count = ctx.pityCounters[pityRule.rarity] || 0;
            if (count >= pityRule.rollsWithoutHitMax) {
                return pityRule.rarity;
            }
        }

        return null;
    }

    /**
     * Calculate synergy multiplier based on board state
     */
    private static getSynergyMultiplier(ctx: DrawContext, cardId: string): number {
        const rules = ConfigLoader.getDrawRules();
        let multiplier = 1.0;

        // Check if we need miners near industrial zones
        if (rules.synergyBoosts.needsMinerNearIND) {
            const boost = rules.synergyBoosts.needsMinerNearIND;
            if (boost.boostCards.includes(cardId)) {
                const indZonesWithoutMiners = this.countINDWithoutNearbyMiners(ctx.state);
                if (indZonesWithoutMiners >= boost.ifINDWithoutNearbyMinerCellsAtLeast) {
                    multiplier *= boost.multiplier;
                }
            }
        }

        // Check if we need roads
        if (rules.synergyBoosts.needsRoads) {
            const boost = rules.synergyBoosts.needsRoads;
            if (boost.boostCards.includes(cardId)) {
                const roadlessCells = this.countRoadlessBuildableCells(ctx.state);
                if (roadlessCells >= boost.ifRoadlessBuildableCellsAtLeast) {
                    multiplier *= boost.multiplier;
                }
            }
        }

        return multiplier;
    }

    /**
     * Count industrial zones without nearby miners
     */
    /**
     * Count industrial zones without nearby miners
     */
    private static countINDWithoutNearbyMiners(state: GameState): number {
        // Fix: Use structures instead of state.grid which is undefined in chunk system
        const indCells = state.structures
            .filter(s => s.catalogType.includes('ZONE_IND'))
            .map(s => s.gridCell);

        const minerCells = state.structures
            .filter(s => s.catalogType.includes('MINER'))
            .map(s => s.gridCell);

        let count = 0;
        for (const indCell of indCells) {
            const hasNearbyMiner = minerCells.some(miner =>
                Math.abs(miner.x - indCell.x) + Math.abs(miner.y - indCell.y) <= 3
            );
            if (!hasNearbyMiner) count++;
        }

        return count;
    }

    /**
     * Count buildable cells without roads nearby
     */
    private static countRoadlessBuildableCells(state: GameState): number {
        // Fix: state.grid is undefined in chunk system. 
        // For now, return 0 to prevent crash. 
        // In future, we'd need to query ChunkSystem or check loaded chunks.
        return 0;
    }

    /**
     * Draw one card using weighted random selection
     */
    static drawOne(ctx: DrawContext): string | null {
        // Build candidate pool from requested decks
        const poolIds = ConfigLoader.getAllCardsInDecks(ctx.deckIds);

        // Calculate weights for all candidates
        const weighted: [string, number][] = [];
        for (const cardId of poolIds) {
            const weight = this.cardWeight(ctx, cardId);
            if (weight > 0) {
                weighted.push([cardId, weight]);
            }
        }

        if (weighted.length === 0) return null;

        // Deterministic selection using seeded RNG
        const seed = `${ctx.playerId}:${ctx.epochHour}:${ctx.hand.length}`;
        const rng = new DeterministicRNG(Math.abs(this.hashString(seed)));

        return rng.weightedChoice(weighted);
    }

    /**
     * Simple string hash for seeding
     */
    private static hashString(str: string): number {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash;
    }

    /**
     * Update pity counters after a draw
     */
    static updatePityCounters(ctx: DrawContext, drawnCardId: string): void {
        const card = ConfigLoader.getCard(drawnCardId);
        if (!card) return;

        // Increment all pity counters
        const rules = ConfigLoader.getDrawRules();
        for (const pityRule of rules.pity) {
            if (!ctx.pityCounters[pityRule.rarity]) {
                ctx.pityCounters[pityRule.rarity] = 0;
            }
            ctx.pityCounters[pityRule.rarity]++;
        }

        // Reset counter for the drawn rarity
        if (ctx.pityCounters[card.rarity] !== undefined) {
            ctx.pityCounters[card.rarity] = 0;
        }
    }
}
