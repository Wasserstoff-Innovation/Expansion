/**
 * Grid Valuation System
 * 
 * This module handles the calculation of property values for each grid cell
 * based on environmental factors, proximity to amenities, and surrounding development.
 */

// ============================================================================
// IMPACT FACTOR TYPES
// ============================================================================

/**
 * Represents all the factors that affect a grid's value
 * Values are normalized scores (typically -100 to +100)
 */
export interface GridImpactFactors {
    /** Environmental quality (-100 to +100) */
    environment: number;

    /** Population density (0 to 1000+) */
    population: number;

    /** Pollution level (-100 to 0, negative impact) */
    pollution: number;

    /** Education access (0 to 100) */
    education: number;

    /** Recreation access (0 to 100) */
    recreation: number;

    /** Transportation access (0 to 100) */
    transportation: number;

    /** Commercial access (0 to 100) */
    commerce: number;

    /** Employment access (0 to 100) */
    employment: number;

    /** Healthcare access (0 to 100) */
    healthcare: number;

    /** Safety/Security (0 to 100) */
    safety: number;
}

/**
 * Range categories for impact calculation
 */
export type ImpactRange = 'immediate' | 'local' | 'district' | 'regional';

/**
 * Range distances in grid cells
 */
export const IMPACT_RANGES: Record<ImpactRange, number> = {
    immediate: 5,   // 1-5 grids
    local: 20,      // 6-20 grids
    district: 50,   // 21-50 grids
    regional: 100,  // 51-100 grids
};

/**
 * What a structure provides directly
 */
export interface StructureProvides {
    population?: number;
    education?: number;
    recreation?: number;
    commerce?: number;
    employment?: number;
    healthcare?: number;
    transportation?: number;
}

/**
 * Impact profile for a structure type
 */
export interface StructureImpactProfile {
    structureType: string;

    /** Direct provisions (what this structure offers) */
    provides: StructureProvides;

    /** Range-based impacts on surrounding grids */
    impacts: {
        immediate?: Partial<GridImpactFactors>;
        local?: Partial<GridImpactFactors>;
        district?: Partial<GridImpactFactors>;
        regional?: Partial<GridImpactFactors>;
    };
}

/**
 * Calculated valuation for a grid
 */
export interface GridValuation {
    gridX: number;
    gridY: number;

    /** Aggregated impact factors */
    factors: GridImpactFactors;

    /** Calculated property values */
    baseValue: number;
    improvementValue: number;
    totalValue: number;

    /** Value modifiers */
    desirability: number;      // 0-100 score
    growthPotential: number;   // -100 to +100

    /** Last calculation timestamp */
    lastCalculated: number;
}

// ============================================================================
// STRUCTURE IMPACT PROFILES CATALOG
// ============================================================================

export const STRUCTURE_IMPACT_PROFILES: Record<string, StructureImpactProfile> = {
    // RESIDENTIAL ZONES
    'ZONE_RES_L1': {
        structureType: 'ZONE_RES_L1',
        provides: {
            population: 50,
        },
        impacts: {
            immediate: {
                environment: -5,
                population: 50,
            },
            local: {
                population: 10,
            },
        },
    },

    // COMMERCIAL ZONES
    'ZONE_COM_L1': {
        structureType: 'ZONE_COM_L1',
        provides: {
            commerce: 80,
            employment: 30,
        },
        impacts: {
            immediate: {
                commerce: 60,
                employment: 25,
                environment: -10,
            },
            local: {
                commerce: 30,
                employment: 15,
                transportation: 10,
            },
            district: {
                commerce: 10,
            },
        },
    },

    // INDUSTRIAL ZONES
    'ZONE_IND_L1': {
        structureType: 'ZONE_IND_L1',
        provides: {
            employment: 100,
        },
        impacts: {
            immediate: {
                pollution: -30,
                environment: -20,
                employment: 80,
            },
            local: {
                pollution: -15,
                environment: -10,
                employment: 50,
            },
            district: {
                pollution: -5,
                employment: 20,
            },
        },
    },

    // SERVICES
    'SCHOOL_L1': {
        structureType: 'SCHOOL_L1',
        provides: {
            education: 100,
        },
        impacts: {
            immediate: {
                education: 80,
                environment: 10,
                safety: 15,
            },
            local: {
                education: 50,
                environment: 5,
            },
            district: {
                education: 20,
            },
        },
    },

    'PARK_L1': {
        structureType: 'PARK_L1',
        provides: {
            recreation: 100,
        },
        impacts: {
            immediate: {
                environment: 30,
                recreation: 80,
                pollution: 10, // Parks reduce pollution
            },
            local: {
                environment: 15,
                recreation: 40,
                pollution: 5,
            },
            district: {
                environment: 5,
                recreation: 10,
            },
        },
    },

    'HOSPITAL_L1': {
        structureType: 'HOSPITAL_L1',
        provides: {
            healthcare: 100,
            employment: 50,
        },
        impacts: {
            immediate: {
                healthcare: 80,
                safety: 20,
            },
            local: {
                healthcare: 50,
                safety: 10,
            },
            district: {
                healthcare: 25,
            },
            regional: {
                healthcare: 10,
            },
        },
    },

    // INFRASTRUCTURE
    'ROAD_L1': {
        structureType: 'ROAD_L1',
        provides: {
            transportation: 50,
        },
        impacts: {
            immediate: {
                transportation: 40,
                pollution: -5, // Roads create some pollution
            },
            local: {
                transportation: 20,
            },
        },
    },

    'POWER_PLANT_L1': {
        structureType: 'POWER_PLANT_L1',
        provides: {
            employment: 20,
        },
        impacts: {
            immediate: {
                pollution: -25,
                environment: -15,
                safety: -10,
            },
            local: {
                pollution: -10,
                environment: -5,
            },
            district: {
                pollution: -3,
            },
        },
    },

    'WATER_PLANT_L1': {
        structureType: 'WATER_PLANT_L1',
        provides: {
            employment: 15,
        },
        impacts: {
            immediate: {
                environment: 5,
                safety: 10,
            },
            local: {
                environment: 3,
            },
        },
    },

    // MINERS
    'MINER_ORE_L1': {
        structureType: 'MINER_ORE_L1',
        provides: {
            employment: 30,
        },
        impacts: {
            immediate: {
                pollution: -20,
                environment: -25,
                employment: 25,
            },
            local: {
                pollution: -10,
                environment: -10,
            },
        },
    },

    'MINER_WATER_L1': {
        structureType: 'MINER_WATER_L1',
        provides: {
            employment: 20,
        },
        impacts: {
            immediate: {
                environment: -10,
                employment: 15,
            },
            local: {
                environment: -5,
            },
        },
    },

    // PROCESSING
    'REFINERY_L1': {
        structureType: 'REFINERY_L1',
        provides: {
            employment: 60,
        },
        impacts: {
            immediate: {
                pollution: -35,
                environment: -30,
                employment: 50,
            },
            local: {
                pollution: -20,
                environment: -15,
                employment: 25,
            },
            district: {
                pollution: -8,
            },
        },
    },

    'WAREHOUSE_L1': {
        structureType: 'WAREHOUSE_L1',
        provides: {
            employment: 40,
            commerce: 20,
        },
        impacts: {
            immediate: {
                commerce: 15,
                employment: 30,
                environment: -5,
            },
            local: {
                commerce: 10,
                employment: 15,
            },
        },
    },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Create empty impact factors
 */
export function createEmptyImpactFactors(): GridImpactFactors {
    return {
        environment: 0,
        population: 0,
        pollution: 0,
        education: 0,
        recreation: 0,
        transportation: 0,
        commerce: 0,
        employment: 0,
        healthcare: 0,
        safety: 0,
    };
}

/**
 * Merge impact factors (additive)
 */
export function mergeImpactFactors(
    base: GridImpactFactors,
    add: Partial<GridImpactFactors>
): GridImpactFactors {
    return {
        environment: base.environment + (add.environment || 0),
        population: base.population + (add.population || 0),
        pollution: base.pollution + (add.pollution || 0),
        education: base.education + (add.education || 0),
        recreation: base.recreation + (add.recreation || 0),
        transportation: base.transportation + (add.transportation || 0),
        commerce: base.commerce + (add.commerce || 0),
        employment: base.employment + (add.employment || 0),
        healthcare: base.healthcare + (add.healthcare || 0),
        safety: base.safety + (add.safety || 0),
    };
}

/**
 * Apply distance decay to impact factors
 */
export function applyDecay(
    factors: Partial<GridImpactFactors>,
    decayFactor: number
): Partial<GridImpactFactors> {
    const result: Partial<GridImpactFactors> = {};
    for (const key in factors) {
        result[key as keyof GridImpactFactors] =
            (factors[key as keyof GridImpactFactors] || 0) * decayFactor;
    }
    return result;
}

// ============================================================================
// POLITICAL SYSTEM TYPES
// ============================================================================

/**
 * Political ideologies that affect valuation weightage
 */
export type Ideology =
    | 'CAPITALIST'
    | 'SOCIALIST'
    | 'GREEN'
    | 'LIBERTARIAN'
    | 'AUTHORITARIAN'
    | 'TECHNOCRATIC';

/**
 * Ideology profile with custom valuation weights
 */
export interface IdeologyProfile {
    ideology: Ideology;
    name: string;
    description: string;

    /** Custom weightage for valuation factors */
    valuationWeights: {
        environment: number;
        education: number;
        recreation: number;
        transportation: number;
        commerce: number;
        employment: number;
        healthcare: number;
        safety: number;
        pollutionPenalty: number;
    };

    /** Special modifiers */
    modifiers: {
        growthRate: number;        // Multiplier for growth potential
        stabilityBonus: number;    // Affects random events
        taxRate: number;           // Revenue multiplier
    };
}

/**
 * Ideology profiles catalog
 */
export const IDEOLOGY_PROFILES: Record<Ideology, IdeologyProfile> = {
    CAPITALIST: {
        ideology: 'CAPITALIST',
        name: 'Capitalist',
        description: 'Free market economy prioritizing commerce and employment',
        valuationWeights: {
            environment: 0.10,
            education: 0.10,
            recreation: 0.05,
            transportation: 0.15,
            commerce: 0.25,        // Boosted
            employment: 0.20,      // Boosted
            healthcare: 0.10,
            safety: 0.05,
            pollutionPenalty: 0.3, // Reduced penalty
        },
        modifiers: {
            growthRate: 1.3,
            stabilityBonus: 0,
            taxRate: 0.8,
        },
    },

    SOCIALIST: {
        ideology: 'SOCIALIST',
        name: 'Socialist',
        description: 'Welfare state prioritizing education, healthcare, and equality',
        valuationWeights: {
            environment: 0.15,
            education: 0.25,       // Boosted
            recreation: 0.10,
            transportation: 0.15,
            commerce: 0.05,        // Reduced
            employment: 0.20,      // Boosted
            healthcare: 0.20,      // Boosted
            safety: 0.10,
            pollutionPenalty: 0.5,
        },
        modifiers: {
            growthRate: 0.9,
            stabilityBonus: 15,
            taxRate: 1.3,
        },
    },

    GREEN: {
        ideology: 'GREEN',
        name: 'Green/Environmental',
        description: 'Sustainability-focused prioritizing environment and clean energy',
        valuationWeights: {
            environment: 0.35,     // Heavily boosted
            education: 0.15,
            recreation: 0.20,      // Boosted
            transportation: 0.10,
            commerce: 0.05,
            employment: 0.10,
            healthcare: 0.10,
            safety: 0.05,
            pollutionPenalty: 1.0, // Double penalty
        },
        modifiers: {
            growthRate: 0.8,
            stabilityBonus: 10,
            taxRate: 1.1,
        },
    },

    LIBERTARIAN: {
        ideology: 'LIBERTARIAN',
        name: 'Libertarian',
        description: 'Minimal government, maximum freedom and individual choice',
        valuationWeights: {
            environment: 0.15,
            education: 0.10,
            recreation: 0.10,
            transportation: 0.20,  // Boosted
            commerce: 0.20,        // Boosted
            employment: 0.15,
            healthcare: 0.05,
            safety: 0.15,          // Boosted
            pollutionPenalty: 0.4,
        },
        modifiers: {
            growthRate: 1.5,       // High volatility
            stabilityBonus: -10,   // Less stable
            taxRate: 0.5,          // Low taxes
        },
    },

    AUTHORITARIAN: {
        ideology: 'AUTHORITARIAN',
        name: 'Authoritarian',
        description: 'Strong central control prioritizing order and efficiency',
        valuationWeights: {
            environment: 0.10,
            education: 0.15,
            recreation: 0.05,
            transportation: 0.20,  // Boosted
            commerce: 0.15,
            employment: 0.20,      // Boosted
            healthcare: 0.10,
            safety: 0.20,          // Heavily boosted
            pollutionPenalty: 0.3,
        },
        modifiers: {
            growthRate: 1.1,
            stabilityBonus: 20,    // Very stable
            taxRate: 1.2,
        },
    },

    TECHNOCRATIC: {
        ideology: 'TECHNOCRATIC',
        name: 'Technocratic',
        description: 'Data-driven governance prioritizing efficiency and innovation',
        valuationWeights: {
            environment: 0.15,
            education: 0.20,       // Boosted
            recreation: 0.10,
            transportation: 0.15,
            commerce: 0.15,
            employment: 0.15,
            healthcare: 0.15,
            safety: 0.10,
            pollutionPenalty: 0.5,
        },
        modifiers: {
            growthRate: 1.2,
            stabilityBonus: 5,
            taxRate: 1.0,
        },
    },
};

/**
 * Constituency (region with a leader)
 */
export interface Constituency {
    id: string;
    name: string;
    centerGrid: { x: number; y: number };
    radius: number;
    currentLeader?: Leader;
    ideology: Ideology;
    population: number;
    satisfaction: number; // 0-100
}

/**
 * Leader (placed via cards)
 */
export interface Leader {
    leaderId: string;
    name: string;
    ideology: Ideology;
    ownerId: string;
    constituencyId: string;

    bonuses: {
        valuationMultiplier: number;  // 0.8 to 1.5
        growthBonus: number;           // -20 to +50
        specialEffect?: {
            type: string;
            value: number;
            description: string;
        };
    };

    influence: number;    // 0-100
    corruption: number;   // 0-100
    term: number;         // -1 for permanent, or turns remaining
}

/**
 * Get ideology-based valuation weights
 */
export function getIdeologyWeights(ideology: Ideology): IdeologyProfile['valuationWeights'] {
    return IDEOLOGY_PROFILES[ideology].valuationWeights;
}
