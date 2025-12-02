import { GameState, MarketConfig } from './models/types';
import { updateProduction } from './engine/production';
import { sourceResources } from './engine/market';

// 1. Setup Initial State
const gameState: GameState = {
    epoch: 0,
    players: {
        'P_A': {
            id: 'P_A',
            credits: 100,
            hand: [],
            inv: {},
            acceleratedPaidDrawsThisHour: 0,
            pityCounters: {},
            recentPlays: []
        },
        'P_B': {
            id: 'P_B',
            credits: 50,
            hand: [],
            inv: {},
            acceleratedPaidDrawsThisHour: 0,
            pityCounters: {},
            recentPlays: []
        },
    },
    structures: [
        {
            structureId: 'STR_MINER_1',
            catalogType: 'MINER_ORE_L1',
            ownerId: 'P_B',
            gridCell: { x: 8, y: 7 },
            level: 1,
            persistent: true,
            stock: { 'ORE': 0 },
            lastUpdateEpoch: 0
        },
        {
            structureId: 'STR_MINER_2',
            catalogType: 'MINER_ORE_L1',
            ownerId: 'P_B',
            gridCell: { x: 14, y: 10 },
            level: 1,
            persistent: true,
            stock: { 'ORE': 0 },
            lastUpdateEpoch: 0
        }
    ],
    grid: [],
    deck: []
};

const marketConfig: MarketConfig = {
    supplierPriority: 'NEAREST',
    fallbackSupplier: 'BANK',
    maxSearchRadius: 10,
    bankPrices: {
        'ORE': { 'CREDITS': 2 },
        'FUEL': { 'CREDITS': 3 }
    }
};

console.log('--- Initial State ---');
console.log('Epoch:', gameState.epoch);
console.log('P_B Credits:', gameState.players['P_B']!.credits);
console.log('Miner 1 Stock:', gameState.structures[0]!.stock);
console.log('Miner 2 Stock:', gameState.structures[1]!.stock);

// 2. Advance Time (Production)
console.log('\n--- Advancing Time (5 Hours) ---');
updateProduction(gameState, 5);

console.log('Epoch:', gameState.epoch);
console.log('Miner 1 Stock:', gameState.structures[0]!.stock); // Should be 2 * 5 = 10
console.log('Miner 2 Stock:', gameState.structures[1]!.stock); // Should be 2 * 5 = 10

// 3. Simulate Build Action
// Player A wants to build at (10, 7). Needs 5 ORE.
// Miner 1 is at (8, 7) -> dist 2
// Miner 2 is at (14, 10) -> dist 4 + 3 = 7
// Should take from Miner 1 first.

console.log('\n--- Player A Builds at (10, 7) ---');
const targetCell = { x: 10, y: 7 };
const requirements = { 'ORE': 5 };

const result = sourceResources(gameState, 'P_A', targetCell, requirements, marketConfig);

console.log('Sourcing Result:', JSON.stringify(result, null, 2));

console.log('\n--- Final State ---');
console.log('P_A Credits:', gameState.players['P_A']!.credits); // 100 - 5 = 95
console.log('P_B Credits:', gameState.players['P_B']!.credits); // 50 + 5 = 55
console.log('Miner 1 Stock:', gameState.structures[0]!.stock); // 10 - 5 = 5
console.log('Miner 2 Stock:', gameState.structures[1]!.stock); // 10 (unchanged)

// 4. Simulate Large Build (Exceeding Supply)
// Player A needs 20 ORE.
// Miner 1 has 5 left.
// Miner 2 has 10.
// Total Supply = 15.
// Need 5 more from Bank.

console.log('\n--- Player A Builds Huge Structure (Needs 20 ORE) ---');
const hugeReq = { 'ORE': 20 };
const result2 = sourceResources(gameState, 'P_A', targetCell, hugeReq, marketConfig);

console.log('Sourcing Result 2:', JSON.stringify(result2, null, 2));

console.log('\n--- Final State 2 ---');
console.log('P_A Credits:', gameState.players['P_A']!.credits);
// Cost:
// Miner 1: 5 * 1 = 5
// Miner 2: 10 * 1 = 10
// Bank: 5 * 2 = 10
// Total: 25
// P_A Start: 95 -> 70

console.log('P_B Credits:', gameState.players['P_B']!.credits);
// P_B Start: 55 -> +5 +10 = 70

console.log('Miner 1 Stock:', gameState.structures[0]!.stock); // 0
console.log('Miner 2 Stock:', gameState.structures[1]!.stock); // 0
