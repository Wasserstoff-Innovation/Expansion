import { CardDrawEngine, DrawContext } from './draw';
import { GameState, GridCell, Player, StructureInstance, ZoneType, CardDef, GridCellData, GameAction } from '../models/types';
import { CARDS_CATALOG } from '../data/cards';
import { RoadNetwork } from './roads';
import { DistrictManager } from './districts';
import { ChunkSystem } from './ChunkSystem';
import { StateManager } from './StateManager';

export const SIM_CONFIG = {
    gridW: 20,
    gridH: 20,
    freeDrawsPerHour: 1,
    baseDrawCredits: 10,
    maxSearchRadius: 10,
    bankPrices: {
        ORE: 2,
        FUEL: 3,
        CRYSTAL: 8,
        WATER: 1,
        POWER: 2
    } as Record<string, number>,
    initial: {
        CREDITS: 500,
        ORE: 5,
        FUEL: 2,
        HR: 3,
        WATER: 10,
        POWER: 0
    },
    rngSeed: 1337
};

// Minimal RNG
function mulberry32(a: number) {
    return function () {
        let t = (a += 0x6D2B79F5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const rand = mulberry32(SIM_CONFIG.rngSeed);

function choiceWeighted<T>(pairs: [T, number][]): T {
    const total = pairs.reduce((a, [, w]) => a + w, 0);
    let r = rand() * total;
    for (const [item, w] of pairs) { if ((r -= w) <= 0) return item; }
    return pairs[pairs.length - 1][0];
}

const RARITY_W = { COMMON: 64, UNCOMMON: 24, RARE: 8, EPIC: 3, LEGENDARY: 1 };

export class Simulation {

    static init(chunkSystem: ChunkSystem, stateManager: StateManager): GameState {
        // Create new game state with enhanced tracking
        const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const deck = this.buildDeck();

        const state: GameState = {
            epoch: 0,
            players: {
                'P_A': {
                    id: 'P_A',
                    credits: SIM_CONFIG.initial.CREDITS,
                    hand: [],
                    inv: { ...SIM_CONFIG.initial },
                    acceleratedPaidDrawsThisHour: 0,
                    pityCounters: { 'EPIC': 0, 'LEGENDARY': 0 },
                    recentPlays: [],
                    portfolio: { netWorth: 0, incomePerHour: 0, expensesPerHour: 0, monopolies: 0 }
                }
            },
            structures: [],
            deck,
            loadedChunks: {},
            actions: [],
            metadata: {
                version: '1.0.0',
                createdAt: Date.now(),
                lastSavedAt: 0,
                sessionId: sessionId,
                totalActions: 0
            },
            stats: {
                totalCellsModified: 0,
                totalStructuresPlaced: 0,
                totalResourcesGenerated: {},
                peakChunksLoaded: 0
            },
            roadNetwork: new RoadNetwork(),
            districts: new DistrictManager()
        };

        // Record initial action
        stateManager.recordAction(state, {
            epoch: 0,
            playerId: 'SYSTEM',
            actionType: 'HOURLY_PRODUCTION',
            data: { type: 'GAME_INITIALIZED' },
            result: 'SUCCESS'
        });

        return state;
    }

    /**
     * Update connectivity status for all zones
     * A zone is connected if it is adjacent to a road OR adjacent to a connected zone of the same type.
     */
    static updateConnectivity(state: GameState): void {
        // Reset all to false
        state.structures.forEach(s => {
            if (s.catalogType.includes('ZONE')) {
                s.isConnected = false;
            } else {
                s.isConnected = true; // Non-zones (like miners/roads) don't need this check or are sources
            }
        });

        // Find all roads
        const roads = state.structures.filter(s => s.catalogType.includes('ROAD'));

        // Propagate from roads to adjacent zones
        // We can use a set of "connected" grid keys "x,y"
        const connectedKeys = new Set<string>();
        const queue: { x: number, y: number, type?: string }[] = [];

        // Initialize queue with all road positions
        roads.forEach(r => {
            const key = `${r.gridCell.x},${r.gridCell.y}`;
            connectedKeys.add(key);
            queue.push({ x: r.gridCell.x, y: r.gridCell.y, type: 'ROAD' });
        });

        // BFS
        while (queue.length > 0) {
            const current = queue.shift()!;

            // Check 4 neighbors
            const neighbors = [
                { x: current.x + 1, y: current.y },
                { x: current.x - 1, y: current.y },
                { x: current.x, y: current.y + 1 },
                { x: current.x, y: current.y - 1 }
            ];

            for (const n of neighbors) {
                const nKey = `${n.x},${n.y}`;
                if (connectedKeys.has(nKey)) continue;

                // Find structure at this neighbor
                const struct = state.structures.find(s => s.gridCell.x === n.x && s.gridCell.y === n.y);
                if (!struct) continue;

                // Logic:
                // 1. If current is ROAD, it connects to any adjacent ZONE.
                // 2. If current is ZONE, it connects to adjacent ZONE of SAME TYPE.

                let canConnect = false;
                if (current.type === 'ROAD') {
                    if (struct.catalogType.includes('ZONE')) canConnect = true;
                } else if (current.type && struct.catalogType === current.type) {
                    // Same zone type extension
                    canConnect = true;
                }

                if (canConnect) {
                    struct.isConnected = true;
                    connectedKeys.add(nKey);
                    queue.push({ x: n.x, y: n.y, type: struct.catalogType });
                }
            }
        }
    }

    static buildDeck(): CardDef[] {
        return [
            // Miners
            { id: "CARD_MINER_ORE", name: "Ore Miner", rarity: "UNCOMMON", pool: 40, playCost: { FUEL: 1, HR: 1, CREDITS: 40 } },
            { id: "CARD_MINER_WATER", name: "Water Pump", rarity: "COMMON", pool: 50, playCost: { ORE: 1, HR: 1, CREDITS: 30 } },

            // Energy Production
            { id: "CARD_POWER_PLANT", name: "Micro Reactor", rarity: "UNCOMMON", pool: 30, playCost: { ORE: 4, FUEL: 2, HR: 2, CREDITS: 60 } },
            { id: "CARD_ENERGY_DAM", name: "Hydro Dam", rarity: "RARE", pool: 20, playCost: { ORE: 8, WATER: 5, HR: 2, CREDITS: 80 } },
            { id: "CARD_ENERGY_WIND", name: "Wind Turbine", rarity: "UNCOMMON", pool: 35, playCost: { ORE: 4, HR: 1, CREDITS: 50 } },
            { id: "CARD_ENERGY_SOLAR", name: "Solar Panel", rarity: "UNCOMMON", pool: 35, playCost: { ORE: 3, CRYSTAL: 1, HR: 1, CREDITS: 45 } },

            // Utilities
            { id: "CARD_WATER_PLANT", name: "Purifier", rarity: "UNCOMMON", pool: 30, playCost: { ORE: 3, HR: 1, CREDITS: 50 } },

            // Services
            { id: "CARD_PARK", name: "BioDome Park", rarity: "COMMON", pool: 40, playCost: { HR: 1, CREDITS: 15 } },
            { id: "CARD_SCHOOL", name: "Academy", rarity: "UNCOMMON", pool: 25, playCost: { ORE: 2, HR: 2, CREDITS: 45 } },
            { id: "CARD_HOSPITAL", name: "Clinic", rarity: "RARE", pool: 20, playCost: { CRYSTAL: 1, HR: 2, CREDITS: 55 } },

            // Processing
            { id: "CARD_REFINERY", name: "Fuel Crack", rarity: "UNCOMMON", pool: 25, playCost: { ORE: 5, HR: 2, CREDITS: 70 } },
            { id: "CARD_WAREHOUSE", name: "Storage Hub", rarity: "COMMON", pool: 35, playCost: { ORE: 2, CREDITS: 35 } },

            // Zones
            { id: "CARD_ZONE_RES", name: "Residential Zone", rarity: "COMMON", pool: 100, playCost: { ORE: 2, WATER: 1, HR: 1, CREDITS: 20 } },
            { id: "CARD_ZONE_COM", name: "Commercial Zone", rarity: "COMMON", pool: 100, playCost: { ORE: 3, POWER: 1, HR: 1, CREDITS: 25 } },
            { id: "CARD_ZONE_IND", name: "Industrial Zone", rarity: "COMMON", pool: 100, playCost: { ORE: 5, POWER: 2, HR: 1, CREDITS: 30 } },

            // Resource Packs
            { id: "CARD_FUEL_PACK", name: "Fuel Pack", rarity: "RARE", pool: 25, playCost: { CREDITS: 10 } },
            { id: "CARD_CRYSTAL_FIND", name: "Crystal Find", rarity: "EPIC", pool: 10, playCost: { CREDITS: 20 } },

            // PvP
            { id: "CARD_EMP_BLAST", name: "EMP Blast", rarity: "LEGENDARY", pool: 5, playCost: { POWER: 5, CREDITS: 100 } },
            { id: "CARD_WEATHER_SHIELD", name: "Weather Shield", rarity: "RARE", pool: 15, playCost: { POWER: 2, CREDITS: 50 } }
        ];
    }

    static drawCard(state: GameState, playerId: string, stateManager: StateManager): { success: boolean, cardId?: string, cost?: number, message?: string } {
        const player = state.players[playerId];
        if (!player) return { success: false, message: "Player not found" };

        // Create DrawContext
        const ctx: DrawContext = {
            epochHour: Math.floor(state.epoch / 60), // Assuming epoch is minutes
            playerId: player.id,
            deckIds: ['CORE', 'SPECIAL'], // Default decks
            hand: player.hand,
            inPlayCounts: this.countInPlayCards(state, player.id),
            recentPlays: player.recentPlays || [],
            pityCounters: player.pityCounters || {},
            state: state
        };

        // Calculate Cost
        // 1st draw is free (index 1), subsequent are paid
        const drawsThisHour = player.acceleratedPaidDrawsThisHour + 1;
        const cost = CardDrawEngine.getDrawCost(ctx, drawsThisHour);

        if (player.credits < cost) {
            return { success: false, message: `Not enough credits. Cost: ${cost}` };
        }

        // Attempt Draw
        const cardId = CardDrawEngine.drawOne(ctx);

        if (!cardId) {
            return { success: false, message: "No cards available" };
        }

        // Apply Cost
        player.credits -= cost;
        player.acceleratedPaidDrawsThisHour++;

        // Add to Hand
        const instanceId = `CARD_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        player.hand.push({ instanceId, cardId });

        // Update Pity
        CardDrawEngine.updatePityCounters(ctx, cardId);

        // Record Action
        state.actions.push({
            actionId: `ACT_${Date.now()}`,
            timestamp: Date.now(),
            epoch: state.epoch,
            playerId,
            actionType: 'CARD_DRAW',
            data: { cardId, cost, instanceId }
        });

        return { success: true, cardId, cost };
    }

    private static countInPlayCards(state: GameState, playerId: string): Record<string, number> {
        const counts: Record<string, number> = {};
        for (const s of state.structures) {
            if (s.ownerId === playerId) {
                // Map structure type back to card ID if possible, or just count types
                // For now, we'll just count structure types as a proxy
                counts[s.catalogType] = (counts[s.catalogType] || 0) + 1;
            }
        }
        return counts;
    }

    static getDrawCost(state: GameState, playerId: string): number {
        const player = state.players[playerId];
        if (!player) return 0;

        const ctx: DrawContext = {
            epochHour: Math.floor(state.epoch / 60),
            playerId: player.id,
            deckIds: [],
            hand: player.hand,
            inPlayCounts: {},
            recentPlays: [],
            pityCounters: {},
            state: state
        };

        return CardDrawEngine.getDrawCost(ctx, player.acceleratedPaidDrawsThisHour + 1);
    }


    static hourlyProduction(state: GameState) {
        // Update District Stats
        if (state.districts) {
            (state.districts as DistrictManager).updateStats(state);
        }

        for (const st of state.structures) {
            const elapsed = state.epoch - (st.lastUpdateEpoch ?? state.epoch);
            if (elapsed <= 0) continue;
            st.lastUpdateEpoch = state.epoch;

            const type = st.catalogType;

            // MINERS
            if (type === "MINER_ORE_L1") {
                const perHour = 2;
                const cap = 20;
                const curr = st.stock['ORE'] ?? 0;
                const produced = Math.min(cap - curr, perHour * elapsed);
                st.stock['ORE'] = curr + produced;
            }
            else if (type === "MINER_WATER_L1") {
                const perHour = 5;
                const cap = 50;
                const curr = st.stock['WATER'] ?? 0;
                const produced = Math.min(cap - curr, perHour * elapsed);
                st.stock['WATER'] = curr + produced;
            }

            // ENERGY PRODUCTION
            else if (type === "POWER_PLANT_L1") {
                const perHour = 200;
                const cap = 500;
                const curr = st.stock['POWER'] ?? 0;
                const produced = Math.min(cap - curr, perHour * elapsed);
                st.stock['POWER'] = curr + produced;

                // Upkeep: 5 credits/hour
                const owner = state.players[st.ownerId];
                if (owner) owner.credits -= 5 * elapsed;
            }
            else if (type === "ENERGY_DAM_L1") {
                const perHour = 300;
                const cap = 600;
                const curr = st.stock['POWER'] ?? 0;
                const produced = Math.min(cap - curr, perHour * elapsed);
                st.stock['POWER'] = curr + produced;

                // Upkeep: 3 credits/hour
                const owner = state.players[st.ownerId];
                if (owner) owner.credits -= 3 * elapsed;
            }
            else if (type === "ENERGY_WIND_L1") {
                const perHour = 150;
                const cap = 400;
                const curr = st.stock['POWER'] ?? 0;
                const produced = Math.min(cap - curr, perHour * elapsed);
                st.stock['POWER'] = curr + produced;

                // Upkeep: 2 credits/hour
                const owner = state.players[st.ownerId];
                if (owner) owner.credits -= 2 * elapsed;
            }
            else if (type === "ENERGY_SOLAR_L1") {
                const perHour = 100;
                const cap = 300;
                const curr = st.stock['POWER'] ?? 0;
                const produced = Math.min(cap - curr, perHour * elapsed);
                st.stock['POWER'] = curr + produced;

                // Upkeep: 1 credit/hour
                const owner = state.players[st.ownerId];
                if (owner) owner.credits -= 1 * elapsed;
            }

            // UTILITIES
            else if (type === "WATER_PLANT_L1") {
                const perHour = 150;
                const cap = 400;
                const curr = st.stock['WATER'] ?? 0;
                const produced = Math.min(cap - curr, perHour * elapsed);
                st.stock['WATER'] = curr + produced;

                // Upkeep: 4 credits/hour
                const owner = state.players[st.ownerId];
                if (owner) owner.credits -= 4 * elapsed;
            }

            // PROCESSING (REFINERY: ORE → FUEL)
            else if (type === "REFINERY_L1") {
                const owner = state.players[st.ownerId];
                if (owner && owner.inv['ORE'] >= 3 * elapsed) {
                    // Consume 3 ORE per hour → produce 2 FUEL per hour
                    const oreConsumed = 3 * elapsed;
                    const fuelProduced = 2 * elapsed;

                    owner.inv['ORE'] -= oreConsumed;
                    owner.inv['FUEL'] = (owner.inv['FUEL'] || 0) + fuelProduced;

                    // Upkeep: 5 credits/hour
                    owner.credits -= 5 * elapsed;
                }
            }
        }


        // Tribute System (Phase 5)
        if (state.districts) {
            const dm = state.districts as DistrictManager;
            const districts = dm.getAllDistricts();

            for (const s of state.structures) {
                // Identify district
                const dx = Math.floor(s.gridCell.x / 5); // 5 is district size
                const dy = Math.floor(s.gridCell.y / 5);
                const district = districts.find(d => d.x === dx && d.y === dy);

                if (district && district.ownerId && district.ownerId !== s.ownerId) {
                    // Tribute: 1 credit per hour per structure
                    const owner = state.players[s.ownerId];
                    const monopolyOwner = state.players[district.ownerId];

                    if (owner && monopolyOwner && owner.credits >= 1) {
                        owner.credits -= 1;
                        monopolyOwner.credits += 1;
                        // console.log(`💸 Tribute paid by ${owner.id} to ${monopolyOwner.id} in ${district.name}`);
                    }
                }
            }
        }

        // Update Player Portfolio
        for (const pid in state.players) {
            const p = state.players[pid];
            let income = 0;
            let expenses = 0;

            // Calculate based on structures
            for (const s of state.structures) {
                if (s.ownerId === pid) {
                    // Hardcoded values for now, should come from catalog
                    if (s.catalogType.includes('MINER')) expenses += 0; // Miners usually just consume resources
                    if (s.catalogType.includes('POWER')) expenses += (s.catalogType.includes('PLANT') ? 5 : 3);
                    if (s.catalogType.includes('REFINERY')) expenses += 5;
                }
            }

            // Monopolies
            let monopolyCount = 0;
            if (state.districts) {
                const dm = state.districts as DistrictManager;
                monopolyCount = dm.getAllDistricts().filter(d => d.ownerId === pid).length;
            }

            p.portfolio = {
                netWorth: p.credits, // + asset value (todo)
                incomePerHour: income,
                expensesPerHour: expenses,
                monopolies: monopolyCount
            };
        }
    }

    static tryPlayCard(state: GameState, playerId: string, instanceId: string, target: { x: number, y: number }, chunkSystem: ChunkSystem, stateManager: StateManager): { success: boolean, message?: string } {
        const player = state.players[playerId];

        // Find card instance in hand
        const cardInstance = player.hand.find(c => c.instanceId === instanceId);
        if (!cardInstance) return { success: false, message: "Card instance not found in hand" };

        const cardId = cardInstance.cardId;

        // Fix: Use CARDS_CATALOG instead of state.deck to ensure we find all cards (like ROAD)
        const cardDef = CARDS_CATALOG[cardId];
        if (!cardDef) return { success: false, message: "Card not found in catalog" };

        // With infinite grid, no bounds checking needed - any coordinates are valid!

        // Check occupancy
        const occupied = state.structures.some(s => s.gridCell.x === target.x && s.gridCell.y === target.y);
        if (occupied) return { success: false, message: "Occupied" };

        // Calculate Cost
        const resReq: Record<string, number> = {};
        let creditReq = 0;

        // Adapt to Card interface (placement.requiresResources)
        const costs = cardDef.placement?.requiresResources || {};

        for (const [rid, qty] of Object.entries(costs)) {
            if (rid === "CREDITS") creditReq += qty;
            else resReq[rid] = qty;
        }

        if (player.credits < creditReq) return { success: false, message: "Not enough credits" };

        // Source Resources
        const sourceResult = this.sourceResources(state, playerId, target, resReq);

        console.log("💰 Resource sourcing result:", {
            required: resReq,
            fromInventory: sourceResult.invSpent,
            fromSuppliers: sourceResult.supplierSpent,
            fromBank: sourceResult.bankCreditsSpent,
            totalCost: creditReq + sourceResult.bankCreditsSpent
        });

        // Check if player can afford TOTAL cost (credits + bank purchases)
        const totalCost = creditReq + sourceResult.bankCreditsSpent;
        if (player.credits < totalCost) {
            return { success: false, message: `Not enough credits. Need ${totalCost}, have ${player.credits}` };
        }

        // Check if we have enough resources (can't buy from bank if not enough credits)
        if (!sourceResult.ok) return { success: false, message: "Resource sourcing failed" };

        // Execute Payment
        player.credits -= creditReq;
        player.credits -= sourceResult.bankCreditsSpent;

        // Deduct Inventory
        for (const [rid, amount] of Object.entries(sourceResult.invSpent)) {
            player.inv[rid] -= amount;
        }

        // Deduct Suppliers
        for (const sup of sourceResult.supplierSpent) {
            const st = state.structures.find(s => s.structureId === sup.structureId);
            if (st && st.stock[sup.resource]) {
                st.stock[sup.resource]! -= sup.amount;
                const unitPrice = SIM_CONFIG.bankPrices[sup.resource] ?? 1;
                player.credits -= unitPrice * sup.amount;
            }
        }

        console.log(`✅ Placing card: ${cardId}`);

        // Place Structure and UPDATE GRID
        let structType = "";
        let zoneType: ZoneType = "EMPTY";

        // Miners
        if (cardId === "CARD_MINER_ORE") {
            structType = "MINER_ORE_L1";
        } else if (cardId === "CARD_MINER_WATER") {
            structType = "MINER_WATER_L1";
            // Energy
        } else if (cardId === "CARD_POWER_PLANT") {
            structType = "POWER_PLANT_L1";
        } else if (cardId === "CARD_ENERGY_DAM") {
            structType = "ENERGY_DAM_L1";
        } else if (cardId === "CARD_ENERGY_WIND") {
            structType = "ENERGY_WIND_L1";
        } else if (cardId === "CARD_ENERGY_SOLAR") {
            structType = "ENERGY_SOLAR_L1";
            // Utilities
        } else if (cardId === "CARD_WATER_PLANT") {
            structType = "WATER_PLANT_L1";
            // Services
        } else if (cardId === "CARD_PARK") {
            structType = "PARK_L1";
        } else if (cardId === "CARD_SCHOOL") {
            structType = "SCHOOL_L1";
        } else if (cardId === "CARD_HOSPITAL") {
            structType = "HOSPITAL_L1";
            // Processing
        } else if (cardId === "CARD_REFINERY") {
            structType = "REFINERY_L1";
        } else if (cardId === "CARD_WAREHOUSE") {
            structType = "WAREHOUSE_L1";
            // Zones
        } else if (cardId === "CARD_ZONE_IND") {
            structType = "ZONE_IND_L1";
            zoneType = "IND";
        } else if (cardId === "CARD_ZONE_RES") {
            structType = "ZONE_RES_L1";
            zoneType = "RES";
        } else if (cardId === "CARD_ZONE_COM") {
            structType = "ZONE_COM_L1";
            zoneType = "COM";
        } else if (cardId === "CARD_ROAD_SEG") {
            structType = "ROAD_L1";
            // Roads don't change zone type usually, or maybe they do?
            // Let's say they are a structure on top of EMPTY
        }

        if (structType) {
            // Add structure
            // Determine initial stock based on structure type
            let initialStock: Record<string, number> = {};
            if (structType.includes("MINER_ORE")) initialStock = { 'ORE': 0 };
            else if (structType.includes("MINER_WATER")) initialStock = { 'WATER': 0 };
            else if (structType.includes("POWER") || structType.includes("ENERGY")) initialStock = { 'POWER': 0 };
            else if (structType.includes("WATER_PLANT")) initialStock = { 'WATER': 0 };

            state.structures.push({
                structureId: `STR_${Date.now()}`,
                catalogType: structType,
                ownerId: playerId,
                gridCell: target,
                level: 1,
                persistent: true,
                stock: initialStock,
                lastUpdateEpoch: state.epoch
            });

            console.log(`🏗️ Created structure: ${structType} at (${target.x}, ${target.y})`);

            // UPDATE GRID ZONE using ChunkSystem
            const cellData = {
                x: target.x,
                y: target.y,
                zone: zoneType !== "EMPTY" ? zoneType : chunkSystem.getCell(target.x, target.y).zone,
                level: 1,
                ownerId: playerId,
                structureId: `STR_${Date.now()}`
            };

            chunkSystem.setCell(target.x, target.y, cellData);
            chunkSystem.addStructureToChunk(target.x, target.y, cellData.structureId);

            // Update stats
            if (state.stats) {
                state.stats.totalCellsModified++;
                state.stats.totalStructuresPlaced++;
            }

            console.log(`🎨 Updated grid zone to: ${zoneType} at (${target.x}, ${target.y})`);
            console.log(`📊 Stats: ${state.stats?.totalStructuresPlaced} structures placed`);

            // Record action for history tracking
            stateManager.recordAction(state, {
                epoch: state.epoch,
                playerId: playerId,
                actionType: 'CARD_PLAY',
                data: {
                    cardId: cardId,
                    structureType: structType,
                    position: target,
                    cost: { ...resReq, CREDITS: creditReq }
                },
                result: 'SUCCESS'
            });

            // If it's a road, update road network
            if (structType === "ROAD_L1" && state.roadNetwork) {
                (state.roadNetwork as RoadNetwork).addRoad(target.x, target.y, state);
                console.log(`🛣️ Added road at (${target.x}, ${target.y})`);
            }
        } else {
            // Instant effect cards (Fuel Pack, Crystal Find)
            if (cardId === "CARD_FUEL_PACK") {
                player.inv['FUEL'] = (player.inv['FUEL'] || 0) + 3;
                console.log(`⛽ Added 3 FUEL to player ${playerId}`);
            } else if (cardId === "CARD_CRYSTAL_FIND") {
                player.inv['CRYSTAL'] = (player.inv['CRYSTAL'] || 0) + 1;
                console.log(`💎 Added 1 CRYSTAL to player ${playerId}`);
            } else if (cardId === "CARD_EMP_BLAST") {
                // PvP Effect
                const struct = state.structures.find(s => s.gridCell.x === target.x && s.gridCell.y === target.y);
                if (struct) {
                    // Check for Shield
                    const hasShield = struct.activeEffects?.some(e => e.type === 'SHIELD');

                    if (hasShield) {
                        console.log(`🛡️ EMP Blast blocked by Shield at (${target.x}, ${target.y})`);
                        // Consume shield? Or maybe it lasts? Let's say it consumes 1 hour of duration or just blocks.
                        // For now, it blocks completely.
                    } else {
                        // Remove structure
                        state.structures = state.structures.filter(s => s !== struct);

                        // Reset grid
                        // Fix: state.grid is undefined in infinite world.
                        // We should use chunkSystem to reset the cell, but for now just removing the structure is enough.
                        /*
                        const idx = target.y * SIM_CONFIG.gridW + target.x;
                        if (state.grid[idx]) {
                            state.grid[idx].zone = 'EMPTY';
                            state.grid[idx].ownerId = undefined;
                            state.grid[idx].level = 0;
                        }
                        */
                        console.log(`💥 EMP Blast destroyed structure at (${target.x}, ${target.y})`);
                    }
                } else {
                    console.log(`💨 EMP Blast missed at (${target.x}, ${target.y})`);
                }
            } else if (cardId === "CARD_WEATHER_SHIELD") {
                const struct = state.structures.find(s => s.gridCell.x === target.x && s.gridCell.y === target.y);
                if (struct) {
                    if (!struct.activeEffects) struct.activeEffects = [];
                    struct.activeEffects.push({
                        id: `EFF_${Date.now()}`,
                        type: 'SHIELD',
                        duration: 24 // 24 hours
                    });
                    console.log(`🛡️ Shield applied to structure at (${target.x}, ${target.y})`);
                } else {
                    console.log(`⚠️ No structure to shield at (${target.x}, ${target.y})`);
                }
            } else {
                console.warn(`⚠️ Unknown card type: ${cardId} - no structure or effect defined`);
            }
        }

        // Remove from hand
        const handIdx = player.hand.findIndex(c => c.instanceId === instanceId);
        if (handIdx > -1) player.hand.splice(handIdx, 1);

        // Update Connectivity
        this.updateConnectivity(state);

        console.log(`✅ Card ${cardId} (Instance: ${instanceId}) played successfully!`);
        return { success: true };
    }

    private static sourceResources(state: GameState, playerId: string, target: { x: number, y: number }, req: Record<string, number>) {
        const player = state.players[playerId];
        const invSpent: Record<string, number> = {};
        const supplierSpent: { structureId: string, resource: string, amount: number }[] = [];
        let bankCreditsSpent = 0;

        for (const [rid, amount] of Object.entries(req)) {
            let remaining = amount;

            // 1. Inventory
            const availInv = player.inv[rid] ?? 0;
            const takeInv = Math.min(availInv, remaining);
            if (takeInv > 0) {
                invSpent[rid] = takeInv;
                remaining -= takeInv;
            }

            // 2. Suppliers
            if (remaining > 0 && (rid === "ORE" || rid === "FUEL" || rid === "CRYSTAL")) {
                // Find suppliers
                const suppliers = state.structures
                    .filter(s => (s.stock[rid] ?? 0) > 0)
                    .map(s => ({
                        s,
                        dist: Math.abs(s.gridCell.x - target.x) + Math.abs(s.gridCell.y - target.y)
                    }))
                    .filter(item => item.dist <= SIM_CONFIG.maxSearchRadius)
                    .sort((a, b) => a.dist - b.dist);

                for (const { s, dist } of suppliers) {
                    if (remaining <= 0) break;
                    const avail = s.stock[rid] ?? 0;
                    const take = Math.min(avail, remaining);
                    supplierSpent.push({ structureId: s.structureId, resource: rid, amount: take });
                    remaining -= take;
                }
            }

            // 3. Bank
            if (remaining > 0) {
                const price = SIM_CONFIG.bankPrices[rid] ?? 1;
                bankCreditsSpent += remaining * price;
            }
        }

        return { ok: true, invSpent, supplierSpent, bankCreditsSpent };
    }
}
