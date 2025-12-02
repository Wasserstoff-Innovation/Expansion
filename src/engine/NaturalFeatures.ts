/**
 * Natural Features System
 * 
 * Defines natural world features like highways, rivers, lakes, mountains,
 * and their impacts on the game world.
 */

import { GridCell } from '../models/types';
import { ResourceAmount, ResourceId } from './ResourceSystem';
import { StructureImpactProfile } from './GridValuation';

// ============================================================================
// NATURAL FEATURE TYPES
// ============================================================================

/**
 * Types of natural features in the world
 */
export type NaturalFeatureType =
    | 'HIGHWAY'           // Major road
    | 'RIVER'             // Water source
    | 'LAKE'              // Large water body
    | 'MOUNTAIN'          // Elevated terrain
    | 'FOREST'            // Natural vegetation
    | 'ORE_DEPOSIT'       // Mineral resource
    | 'OIL_FIELD'         // Fuel resource
    | 'CRYSTAL_VEIN'      // Rare resource
    | 'FERTILE_LAND'      // Good for farming
    | 'DESERT'            // Harsh terrain
    | 'WETLAND';          // Swamp/marsh

/**
 * Natural feature instance
 */
export interface NaturalFeature {
    featureId: string;
    type: NaturalFeatureType;
    gridCell: GridCell;

    // Feature-specific data
    metadata: {
        // For rivers
        flowDirection?: 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW';
        flowRate?: number;

        // For highways
        highwayId?: string;
        lanes?: number;

        // For mountains
        elevation?: number;  // 0-100

        // For resources
        resourceType?: ResourceId;
        remainingAmount?: number;

        // For lakes
        lakeId?: string;
        depth?: number;
    };

    // Can it be destroyed/replaced?
    replaceable: boolean;

    // Cost to destroy (if replaceable)
    destructionCost?: ResourceAmount;

    // Penalty for destroying
    destructionPenalty?: {
        environmentalImpact: number;  // -100 to 0
        publicOpinion: number;        // -100 to 0
    };
}

// ============================================================================
// FEATURE IMPACT PROFILES
// ============================================================================

/**
 * Impact profiles for natural features
 */
export const NATURAL_FEATURE_IMPACTS: Record<NaturalFeatureType, StructureImpactProfile> = {
    HIGHWAY: {
        structureType: 'HIGHWAY',
        provides: {
            transportation: 100,
        },
        impacts: {
            immediate: {
                transportation: 80,
                commerce: 20,
                pollution: -10,
            },
            local: {
                transportation: 50,
                commerce: 15,
            },
            district: {
                transportation: 20,
            },
        },
    },

    RIVER: {
        structureType: 'RIVER',
        provides: {},
        impacts: {
            immediate: {
                environment: 30,
                recreation: 20,
            },
            local: {
                environment: 15,
                recreation: 10,
            },
        },
    },

    LAKE: {
        structureType: 'LAKE',
        provides: {},
        impacts: {
            immediate: {
                environment: 40,
                recreation: 30,
            },
            local: {
                environment: 20,
                recreation: 15,
            },
            district: {
                environment: 10,
                recreation: 5,
            },
        },
    },

    MOUNTAIN: {
        structureType: 'MOUNTAIN',
        provides: {},
        impacts: {
            immediate: {
                environment: 25,
                recreation: 15,
            },
            local: {
                environment: 10,
            },
        },
    },

    FOREST: {
        structureType: 'FOREST',
        provides: {},
        impacts: {
            immediate: {
                environment: 35,
                pollution: 15,  // Absorbs pollution
            },
            local: {
                environment: 20,
                pollution: 10,
            },
        },
    },

    ORE_DEPOSIT: {
        structureType: 'ORE_DEPOSIT',
        provides: {},
        impacts: {
            immediate: {
                employment: 20,  // Mining opportunity
            },
        },
    },

    OIL_FIELD: {
        structureType: 'OIL_FIELD',
        provides: {},
        impacts: {
            immediate: {
                employment: 25,
                pollution: -5,
            },
        },
    },

    CRYSTAL_VEIN: {
        structureType: 'CRYSTAL_VEIN',
        provides: {},
        impacts: {
            immediate: {
                employment: 30,
                commerce: 20,
            },
        },
    },

    FERTILE_LAND: {
        structureType: 'FERTILE_LAND',
        provides: {},
        impacts: {
            immediate: {
                environment: 20,
            },
            local: {
                environment: 10,
            },
        },
    },

    DESERT: {
        structureType: 'DESERT',
        provides: {},
        impacts: {
            immediate: {
                environment: -20,
            },
        },
    },

    WETLAND: {
        structureType: 'WETLAND',
        provides: {},
        impacts: {
            immediate: {
                environment: 25,
                recreation: 10,
            },
            local: {
                environment: 15,
            },
        },
    },
};

// ============================================================================
// FEATURE DEFINITIONS
// ============================================================================

/**
 * Destruction costs for natural features
 */
export const FEATURE_DESTRUCTION_COSTS: Record<NaturalFeatureType, {
    cost: ResourceAmount;
    penalty: { environmentalImpact: number; publicOpinion: number };
}> = {
    HIGHWAY: {
        cost: { CREDITS: 10000, CONCRETE: 20 },
        penalty: { environmentalImpact: -10, publicOpinion: -20 },
    },
    RIVER: {
        cost: { CREDITS: 50000, CONCRETE: 100, STEEL: 50 },
        penalty: { environmentalImpact: -80, publicOpinion: -60 },
    },
    LAKE: {
        cost: { CREDITS: 100000, CONCRETE: 200, STEEL: 100 },
        penalty: { environmentalImpact: -90, publicOpinion: -70 },
    },
    MOUNTAIN: {
        cost: { CREDITS: 150000, CONCRETE: 300, STEEL: 150 },
        penalty: { environmentalImpact: -70, publicOpinion: -50 },
    },
    FOREST: {
        cost: { CREDITS: 20000, CONCRETE: 30 },
        penalty: { environmentalImpact: -60, publicOpinion: -40 },
    },
    ORE_DEPOSIT: {
        cost: { CREDITS: 5000 },
        penalty: { environmentalImpact: -20, publicOpinion: -10 },
    },
    OIL_FIELD: {
        cost: { CREDITS: 8000 },
        penalty: { environmentalImpact: -30, publicOpinion: -15 },
    },
    CRYSTAL_VEIN: {
        cost: { CREDITS: 15000 },
        penalty: { environmentalImpact: -25, publicOpinion: -20 },
    },
    FERTILE_LAND: {
        cost: { CREDITS: 10000 },
        penalty: { environmentalImpact: -40, publicOpinion: -30 },
    },
    DESERT: {
        cost: { CREDITS: 30000, WATER: 100 },
        penalty: { environmentalImpact: -10, publicOpinion: 0 },
    },
    WETLAND: {
        cost: { CREDITS: 40000, CONCRETE: 80 },
        penalty: { environmentalImpact: -70, publicOpinion: -50 },
    },
};

/**
 * Visual rendering data for features
 */
export const FEATURE_VISUALS: Record<NaturalFeatureType, {
    color: string;
    icon: string;
    size: number;
}> = {
    HIGHWAY: { color: '#333333', icon: '🛣️', size: 3 },
    RIVER: { color: '#4A90E2', icon: '🌊', size: 2 },
    LAKE: { color: '#2E7DD2', icon: '🏞️', size: 5 },
    MOUNTAIN: { color: '#8B7355', icon: '⛰️', size: 1 },
    FOREST: { color: '#228B22', icon: '🌲', size: 1 },
    ORE_DEPOSIT: { color: '#A0522D', icon: '⛏️', size: 1 },
    OIL_FIELD: { color: '#1C1C1C', icon: '🛢️', size: 1 },
    CRYSTAL_VEIN: { color: '#00CED1', icon: '💎', size: 1 },
    FERTILE_LAND: { color: '#90EE90', icon: '🌾', size: 1 },
    DESERT: { color: '#EDC9AF', icon: '🏜️', size: 1 },
    WETLAND: { color: '#6B8E23', icon: '🌿', size: 1 },
};
