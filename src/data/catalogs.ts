import { StructureCatalogEntry } from '../models/types';

export const STRUCTURES_CATALOG: Record<string, StructureCatalogEntry> = {
    'MINER_ORE_L1': {
        type: 'MINER',
        level: 1,
        resourceOutput: {
            perHour: { 'ORE': 2 },
            storageCap: { 'ORE': 20 }
        },
        sellConfig: {
            resourceId: 'ORE',
            pricePerUnit: { 'CREDITS': 1 },
            maxSellPerHour: 4,
            supplyRadius: 4
        }
    },
    'MINER_FUEL_L1': {
        type: 'MINER',
        level: 1,
        resourceOutput: {
            perHour: { 'FUEL': 1 },
            storageCap: { 'FUEL': 10 }
        },
        sellConfig: {
            resourceId: 'FUEL',
            pricePerUnit: { 'CREDITS': 2 },
            maxSellPerHour: 2,
            supplyRadius: 6
        }
    },
    'ZONE_IND_L1': {
        type: 'ZONE',
        zoneKind: 'INDUSTRIAL',
        level: 1,
        resourceInputPerBuild: {
            'ORE': 5,
            'FUEL': 1
        },
        upkeepPerHour: {
            'CREDITS': 2
        },
        outputPerHour: {
            'CREDITS': 6
        }
    },
    'ROAD_L1': {
        type: 'MINER',
        level: 1,
        resourceOutput: {
            perHour: {},
            storageCap: {}
        }
    }
};
