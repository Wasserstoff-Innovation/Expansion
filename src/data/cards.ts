import { Card } from '../models/types';

export const CARDS_CATALOG: Record<string, Card> = {
    // Miners
    'CARD_MINER_ORE': {
        cardId: 'CARD_MINER_ORE',
        name: 'Ore Miner',
        type: 'MINER',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'FUEL': 1, 'HR': 1, 'CREDITS': 40 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'MINER_ORE_L1' }]
    },
    'CARD_MINER_WATER': {
        cardId: 'CARD_MINER_WATER',
        name: 'Water Pump',
        type: 'MINER',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 1, 'HR': 1, 'CREDITS': 30 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'MINER_WATER_L1' }]
    },

    // Energy
    'CARD_POWER_PLANT': {
        cardId: 'CARD_POWER_PLANT',
        name: 'Micro Reactor',
        type: 'ENERGY',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 4, 'FUEL': 2, 'HR': 2, 'CREDITS': 60 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'POWER_PLANT_L1' }]
    },
    'CARD_ENERGY_DAM': {
        cardId: 'CARD_ENERGY_DAM',
        name: 'Hydro Dam',
        type: 'ENERGY',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 8, 'WATER': 5, 'HR': 2, 'CREDITS': 80 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'ENERGY_DAM_L1' }]
    },
    'CARD_ENERGY_WIND': {
        cardId: 'CARD_ENERGY_WIND',
        name: 'Wind Turbine',
        type: 'ENERGY',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 4, 'HR': 1, 'CREDITS': 50 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'ENERGY_WIND_L1' }]
    },
    'CARD_ENERGY_SOLAR': {
        cardId: 'CARD_ENERGY_SOLAR',
        name: 'Solar Panel',
        type: 'ENERGY',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 3, 'CRYSTAL': 1, 'HR': 1, 'CREDITS': 45 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'ENERGY_SOLAR_L1' }]
    },

    // Utilities
    'CARD_WATER_PLANT': {
        cardId: 'CARD_WATER_PLANT',
        name: 'Purifier',
        type: 'UTILITY',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 3, 'HR': 1, 'CREDITS': 50 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'WATER_PLANT_L1' }]
    },

    // Services
    'CARD_PARK': {
        cardId: 'CARD_PARK',
        name: 'BioDome Park',
        type: 'SERVICE',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'HR': 1, 'CREDITS': 15 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'PARK_L1' }]
    },
    'CARD_SCHOOL': {
        cardId: 'CARD_SCHOOL',
        name: 'Academy',
        type: 'SERVICE',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 2, 'HR': 2, 'CREDITS': 45 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'SCHOOL_L1' }]
    },
    'CARD_HOSPITAL': {
        cardId: 'CARD_HOSPITAL',
        name: 'Clinic',
        type: 'SERVICE',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'CRYSTAL': 1, 'HR': 2, 'CREDITS': 55 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'HOSPITAL_L1' }]
    },

    // Processing
    'CARD_REFINERY': {
        cardId: 'CARD_REFINERY',
        name: 'Fuel Crack',
        type: 'PROCESSING',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 5, 'HR': 2, 'CREDITS': 70 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'REFINERY_L1' }]
    },
    'CARD_WAREHOUSE': {
        cardId: 'CARD_WAREHOUSE',
        name: 'Storage Hub',
        type: 'STORAGE',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 2, 'CREDITS': 35 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'WAREHOUSE_L1' }]
    },

    // Zones
    'CARD_ZONE_RES': {
        cardId: 'CARD_ZONE_RES',
        name: 'Residential Zone',
        type: 'ZONE',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 2, 'WATER': 1, 'HR': 1, 'CREDITS': 20 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'ZONE_RES_L1' }]
    },
    'CARD_ZONE_COM': {
        cardId: 'CARD_ZONE_COM',
        name: 'Commercial Zone',
        type: 'ZONE',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 3, 'POWER': 1, 'HR': 1, 'CREDITS': 25 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'ZONE_COM_L1' }]
    },
    'CARD_ZONE_IND': {
        cardId: 'CARD_ZONE_IND',
        name: 'Industrial Zone',
        type: 'ZONE',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'ORE': 5, 'POWER': 2, 'HR': 1, 'CREDITS': 30 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'ZONE_IND_L1' }]
    },

    // Resource Packs
    'CARD_FUEL_PACK': {
        cardId: 'CARD_FUEL_PACK',
        name: 'Fuel Pack',
        type: 'RESOURCE',
        placement: {
            requiresOwnership: false,
            requiresResources: { 'CREDITS': 10 },
            coverage: { shape: 'CELL', maxCells: 0 }
        },
        effects: [{ op: 'ADD_RESOURCE', type: 'FUEL', amount: 3 }]
    },
    'CARD_CRYSTAL_FIND': {
        cardId: 'CARD_CRYSTAL_FIND',
        name: 'Crystal Find',
        type: 'RESOURCE',
        placement: {
            requiresOwnership: false,
            requiresResources: { 'CREDITS': 20 },
            coverage: { shape: 'CELL', maxCells: 0 }
        },
        effects: [{ op: 'ADD_RESOURCE', type: 'CRYSTAL', amount: 1 }]
    },

    // PvP / Disasters
    'CARD_EMP_BLAST': {
        cardId: 'CARD_EMP_BLAST',
        name: 'EMP Blast',
        type: 'DISASTER',
        placement: {
            requiresOwnership: false,
            requiresResources: { 'POWER': 5, 'CREDITS': 100 },
            coverage: { shape: 'CELL', maxCells: 1 } // Radius 1 actually
        },
        effects: [{ op: 'DESTROY_STRUCTURE', radius: 1 }]
    },
    'CARD_WEATHER_SHIELD': {
        cardId: 'CARD_WEATHER_SHIELD',
        name: 'Weather Shield',
        type: 'UTILITY',
        placement: {
            requiresOwnership: true,
            requiresResources: { 'POWER': 2, 'CREDITS': 50 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'ADD_EFFECT', type: 'SHIELD', duration: 24 }]
    },

    // Infrastructure
    'CARD_ROAD_SEG': {
        cardId: 'CARD_ROAD_SEG',
        name: 'Road Segment',
        type: 'UTILITY',
        placement: {
            requiresOwnership: false,
            requiresResources: { 'ORE': 1, 'CREDITS': 5 },
            coverage: { shape: 'CELL', maxCells: 1 }
        },
        effects: [{ op: 'PLACE_STRUCTURE', type: 'ROAD_L1' }]
    }
};

