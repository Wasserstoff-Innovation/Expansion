import gameConfig from '../../config/game_config.json';

export type GameConfig = typeof gameConfig;

export interface DrawRules {
    freePerHour: number;
    baseCreditsCost: number;
    handLimit: number;
    rarityWeights: Record<string, number>;
    pity: Array<{
        rarity: string;
        rollsWithoutHitMax: number;
        guaranteeOne: boolean;
    }>;
    duplicateDampening: {
        enabled: boolean;
        weightMulIfInHand: number;
        weightMulIfOnBoard: number;
    };
    deckHeat: {
        windowHours: number;
        heatPenaltyPerPlay: number;
        minMul: number;
    };
    synergyBoosts: Record<string, any>;
}

export interface CardConfig {
    name: string;
    type: string;
    rarity: string;
    pool: number;
    playCost: Record<string, number>;
    targeting?: any;
    effects?: any[];
    counters?: string[];
    stacking?: any;
}

export class ConfigLoader {
    private static instance: GameConfig | null = null;

    static load(): GameConfig {
        if (!this.instance) {
            this.instance = gameConfig as GameConfig;
        }
        return this.instance;
    }

    static getDrawRules(): DrawRules {
        return this.load().drawRules as DrawRules;
    }

    static getCard(cardId: string): CardConfig | null {
        const config = this.load();
        return (config.cards as Record<string, CardConfig>)[cardId] || null;
    }

    static getDeck(deckName: string): string[] {
        const config = this.load();
        return (config.decks as Record<string, string[]>)[deckName] || [];
    }

    static getAllCardsInDecks(deckNames: string[]): string[] {
        const cards = new Set<string>();
        for (const deckName of deckNames) {
            const deck = this.getDeck(deckName);
            deck.forEach(cardId => cards.add(cardId));
        }
        return Array.from(cards);
    }
}
