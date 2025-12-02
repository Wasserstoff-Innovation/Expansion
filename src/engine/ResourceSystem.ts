/**
 * Resource System
 * 
 * Comprehensive resource management system with multiple resource types,
 * production/consumption tracking, and resource flow calculations.
 */

// ============================================================================
// RESOURCE TYPES
// ============================================================================

/**
 * All resource types in the game
 */
export type ResourceId =
    // Basic resources
    | 'ORE'
    | 'FUEL'
    | 'WATER'
    // Refined resources
    | 'STEEL'
    | 'CONCRETE'
    // Utility resources
    | 'POWER'
    | 'FOOD'
    // Currency
    | 'CREDITS'
    // Political resources
    | 'HUMAN_RESOURCE'
    | 'PROPAGANDA'
    | 'INFLUENCE'
    // Advanced resources
    | 'CRYSTAL'
    | 'RESEARCH'
    | 'LUXURY';

/**
 * Resource categories for organization
 */
export type ResourceCategory =
    | 'BASIC'        // Raw materials
    | 'REFINED'      // Processed materials
    | 'UTILITY'      // Consumables
    | 'CURRENCY'     // Money
    | 'POLITICAL'    // Political power
    | 'ADVANCED';    // High-tech/luxury

/**
 * Production rate timeframe
 */
export type ProductionRate = 'MINUTE' | 'HOUR' | 'DAY';

/**
 * Resource amount mapping
 */
export interface ResourceAmount {
    [key: string]: number; // ResourceId -> amount
}

/**
 * Resource definition
 */
export interface ResourceDefinition {
    id: ResourceId;
    name: string;
    category: ResourceCategory;
    icon: string;
    description: string;

    // Storage
    defaultStorageCap: number;
    stackable: boolean;

    // Market
    baseValue: number;         // In credits
    tradeable: boolean;

    // Production
    productionRate: ProductionRate;

    // Display
    color: string;             // For UI
    priority: number;          // Display order (lower = higher priority)
}

/**
 * Resource catalog
 */
export const RESOURCE_CATALOG: Record<ResourceId, ResourceDefinition> = {
    // BASIC RESOURCES
    ORE: {
        id: 'ORE',
        name: 'Ore',
        category: 'BASIC',
        icon: '⛏️',
        description: 'Raw mineral ore extracted from the ground',
        defaultStorageCap: 1000,
        stackable: true,
        baseValue: 10,
        tradeable: true,
        productionRate: 'HOUR',
        color: '#8B7355',
        priority: 4,
    },

    FUEL: {
        id: 'FUEL',
        name: 'Fuel',
        category: 'BASIC',
        icon: '⛽',
        description: 'Energy source for vehicles and machinery',
        defaultStorageCap: 500,
        stackable: true,
        baseValue: 20,
        tradeable: true,
        productionRate: 'HOUR',
        color: '#FF6B35',
        priority: 5,
    },

    WATER: {
        id: 'WATER',
        name: 'Water',
        category: 'BASIC',
        icon: '💧',
        description: 'Essential resource for all structures',
        defaultStorageCap: 2000,
        stackable: true,
        baseValue: 5,
        tradeable: true,
        productionRate: 'HOUR',
        color: '#4A90E2',
        priority: 3,
    },

    // REFINED RESOURCES
    STEEL: {
        id: 'STEEL',
        name: 'Steel',
        category: 'REFINED',
        icon: '🔩',
        description: 'Refined metal for construction',
        defaultStorageCap: 500,
        stackable: true,
        baseValue: 50,
        tradeable: true,
        productionRate: 'HOUR',
        color: '#A8A8A8',
        priority: 6,
    },

    CONCRETE: {
        id: 'CONCRETE',
        name: 'Concrete',
        category: 'REFINED',
        icon: '🧱',
        description: 'Building material for structures',
        defaultStorageCap: 500,
        stackable: true,
        baseValue: 30,
        tradeable: true,
        productionRate: 'HOUR',
        color: '#9E9E9E',
        priority: 7,
    },

    // UTILITY RESOURCES
    POWER: {
        id: 'POWER',
        name: 'Power',
        category: 'UTILITY',
        icon: '⚡',
        description: 'Electricity for industrial and commercial zones',
        defaultStorageCap: 1000,
        stackable: false,
        baseValue: 15,
        tradeable: false,
        productionRate: 'MINUTE',
        color: '#FFD700',
        priority: 2,
    },

    FOOD: {
        id: 'FOOD',
        name: 'Food',
        category: 'UTILITY',
        icon: '🍎',
        description: 'Sustenance for population',
        defaultStorageCap: 1000,
        stackable: true,
        baseValue: 8,
        tradeable: true,
        productionRate: 'HOUR',
        color: '#7CB342',
        priority: 8,
    },

    // CURRENCY
    CREDITS: {
        id: 'CREDITS',
        name: 'Credits',
        category: 'CURRENCY',
        icon: '🪙',
        description: 'Universal currency',
        defaultStorageCap: 999999999,
        stackable: true,
        baseValue: 1,
        tradeable: false,
        productionRate: 'HOUR',
        color: '#FFC107',
        priority: 1,
    },

    // POLITICAL RESOURCES
    HUMAN_RESOURCE: {
        id: 'HUMAN_RESOURCE',
        name: 'Population',
        category: 'POLITICAL',
        icon: '👥',
        description: 'People available for political actions and labor',
        defaultStorageCap: 10000,
        stackable: true,
        baseValue: 100,
        tradeable: false,
        productionRate: 'HOUR',
        color: '#E91E63',
        priority: 9,
    },

    PROPAGANDA: {
        id: 'PROPAGANDA',
        name: 'Propaganda',
        category: 'POLITICAL',
        icon: '📢',
        description: 'Media influence for political campaigns',
        defaultStorageCap: 500,
        stackable: true,
        baseValue: 200,
        tradeable: false,
        productionRate: 'HOUR',
        color: '#9C27B0',
        priority: 11,
    },

    INFLUENCE: {
        id: 'INFLUENCE',
        name: 'Influence',
        category: 'POLITICAL',
        icon: '⭐',
        description: 'Political power and authority',
        defaultStorageCap: 1000,
        stackable: true,
        baseValue: 500,
        tradeable: false,
        productionRate: 'HOUR',
        color: '#673AB7',
        priority: 10,
    },

    // ADVANCED RESOURCES
    CRYSTAL: {
        id: 'CRYSTAL',
        name: 'Crystal',
        category: 'ADVANCED',
        icon: '💎',
        description: 'Rare crystalline resource',
        defaultStorageCap: 100,
        stackable: true,
        baseValue: 1000,
        tradeable: true,
        productionRate: 'DAY',
        color: '#00BCD4',
        priority: 12,
    },

    RESEARCH: {
        id: 'RESEARCH',
        name: 'Research',
        category: 'ADVANCED',
        icon: '🔬',
        description: 'Scientific knowledge for unlocking technology',
        defaultStorageCap: 500,
        stackable: true,
        baseValue: 300,
        tradeable: false,
        productionRate: 'HOUR',
        color: '#3F51B5',
        priority: 13,
    },

    LUXURY: {
        id: 'LUXURY',
        name: 'Luxury',
        category: 'ADVANCED',
        icon: '💍',
        description: 'High-end goods for premium residential',
        defaultStorageCap: 200,
        stackable: true,
        baseValue: 800,
        tradeable: true,
        productionRate: 'HOUR',
        color: '#FF9800',
        priority: 14,
    },
};

// ============================================================================
// CARD RESOURCE PROFILES
// ============================================================================

/**
 * Resource profile for a card
 */
export interface CardResourceProfile {
    cardId: string;

    // Construction costs
    buildCosts: {
        gridPrice: number;       // From pricing system
        resources: ResourceAmount;
    };

    // Production (what it generates)
    production: {
        perMinute?: ResourceAmount;
        perHour?: ResourceAmount;
        perDay?: ResourceAmount;
    };

    // Consumption (what it needs to operate)
    consumption: {
        perMinute?: ResourceAmount;
        perHour?: ResourceAmount;
        perDay?: ResourceAmount;
    };

    // Storage capacity
    storage: ResourceAmount;

    // Efficiency (affects production)
    efficiency: number;        // 0-100

    // Maintenance cost
    maintenanceCost?: ResourceAmount;
}

/**
 * Card resource profiles catalog
 */
export const CARD_RESOURCE_PROFILES: Record<string, CardResourceProfile> = {
    // RESIDENTIAL ZONES
    'ZONE_RES_L1': {
        cardId: 'ZONE_RES_L1',
        buildCosts: {
            gridPrice: 1000,
            resources: {
                STEEL: 10,
                CONCRETE: 15,
                CREDITS: 500,
            },
        },
        production: {
            perHour: {
                HUMAN_RESOURCE: 5,
                CREDITS: 10,
            },
        },
        consumption: {
            perHour: {
                WATER: 2,
                POWER: 3,
                FOOD: 5,
            },
        },
        storage: {
            HUMAN_RESOURCE: 100,
        },
        efficiency: 100,
    },

    // COMMERCIAL ZONES
    'ZONE_COM_L1': {
        cardId: 'ZONE_COM_L1',
        buildCosts: {
            gridPrice: 1500,
            resources: {
                STEEL: 15,
                CONCRETE: 20,
                CREDITS: 1000,
            },
        },
        production: {
            perHour: {
                CREDITS: 30,
                LUXURY: 2,
            },
        },
        consumption: {
            perHour: {
                WATER: 3,
                POWER: 5,
                HUMAN_RESOURCE: 5,
            },
        },
        storage: {
            CREDITS: 1000,
            LUXURY: 50,
        },
        efficiency: 100,
    },

    // INDUSTRIAL ZONES
    'ZONE_IND_L1': {
        cardId: 'ZONE_IND_L1',
        buildCosts: {
            gridPrice: 2000,
            resources: {
                STEEL: 30,
                CONCRETE: 40,
                CREDITS: 2000,
            },
        },
        production: {
            perHour: {
                STEEL: 10,
                CREDITS: 50,
            },
        },
        consumption: {
            perHour: {
                ORE: 20,
                POWER: 10,
                WATER: 5,
                HUMAN_RESOURCE: 10,
            },
        },
        storage: {
            STEEL: 200,
            ORE: 100,
        },
        efficiency: 100,
    },

    // MINERS
    'MINER_ORE_L1': {
        cardId: 'MINER_ORE_L1',
        buildCosts: {
            gridPrice: 800,
            resources: {
                STEEL: 20,
                CREDITS: 1000,
            },
        },
        production: {
            perHour: {
                ORE: 15,
            },
        },
        consumption: {
            perHour: {
                POWER: 5,
                HUMAN_RESOURCE: 3,
            },
        },
        storage: {
            ORE: 500,
        },
        efficiency: 100,
    },

    'MINER_WATER_L1': {
        cardId: 'MINER_WATER_L1',
        buildCosts: {
            gridPrice: 600,
            resources: {
                STEEL: 15,
                CREDITS: 800,
            },
        },
        production: {
            perHour: {
                WATER: 30,
            },
        },
        consumption: {
            perHour: {
                POWER: 3,
                HUMAN_RESOURCE: 2,
            },
        },
        storage: {
            WATER: 1000,
        },
        efficiency: 100,
    },

    // INFRASTRUCTURE
    'POWER_PLANT_L1': {
        cardId: 'POWER_PLANT_L1',
        buildCosts: {
            gridPrice: 3000,
            resources: {
                STEEL: 50,
                CONCRETE: 60,
                CREDITS: 5000,
            },
        },
        production: {
            perMinute: {
                POWER: 20,
            },
        },
        consumption: {
            perHour: {
                FUEL: 10,
                HUMAN_RESOURCE: 5,
            },
        },
        storage: {
            POWER: 500,
            FUEL: 200,
        },
        efficiency: 100,
    },

    // SERVICES
    'SCHOOL_L1': {
        cardId: 'SCHOOL_L1',
        buildCosts: {
            gridPrice: 2500,
            resources: {
                STEEL: 20,
                CONCRETE: 30,
                CREDITS: 3000,
            },
        },
        production: {
            perHour: {
                RESEARCH: 5,
                INFLUENCE: 2,
            },
        },
        consumption: {
            perHour: {
                POWER: 5,
                WATER: 3,
                HUMAN_RESOURCE: 8,
                CREDITS: 50,
            },
        },
        storage: {
            RESEARCH: 100,
        },
        efficiency: 100,
    },

    'PARK_L1': {
        cardId: 'PARK_L1',
        buildCosts: {
            gridPrice: 1000,
            resources: {
                CONCRETE: 10,
                CREDITS: 500,
            },
        },
        production: {
            perHour: {
                INFLUENCE: 3,
            },
        },
        consumption: {
            perHour: {
                WATER: 5,
                CREDITS: 10,
            },
        },
        storage: {},
        efficiency: 100,
    },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get resource definition by ID
 */
export function getResourceDefinition(resourceId: ResourceId): ResourceDefinition {
    return RESOURCE_CATALOG[resourceId];
}

/**
 * Get card resource profile
 */
export function getCardResourceProfile(cardId: string): CardResourceProfile | undefined {
    return CARD_RESOURCE_PROFILES[cardId];
}

/**
 * Create empty resource amount
 */
export function createEmptyResourceAmount(): ResourceAmount {
    return {};
}

/**
 * Add resources together
 */
export function addResources(a: ResourceAmount, b: ResourceAmount): ResourceAmount {
    const result: ResourceAmount = { ...a };
    for (const key in b) {
        result[key] = (result[key] || 0) + b[key];
    }
    return result;
}

/**
 * Subtract resources
 */
export function subtractResources(a: ResourceAmount, b: ResourceAmount): ResourceAmount {
    const result: ResourceAmount = { ...a };
    for (const key in b) {
        result[key] = (result[key] || 0) - b[key];
    }
    return result;
}

/**
 * Check if player has enough resources
 */
export function hasEnoughResources(available: ResourceAmount, required: ResourceAmount): boolean {
    for (const key in required) {
        if ((available[key] || 0) < required[key]) {
            return false;
        }
    }
    return true;
}

/**
 * Scale resource amount by a factor
 */
export function scaleResources(resources: ResourceAmount, factor: number): ResourceAmount {
    const result: ResourceAmount = {};
    for (const key in resources) {
        result[key] = resources[key] * factor;
    }
    return result;
}
