// ---------- A. Config ----------
type Rarity = "COMMON" | "UNCOMMON" | "RARE" | "EPIC" | "LEGENDARY";

const SIM_CONFIG = {
    hoursToSimulate: 168,             // a week
    gridW: 10,
    gridH: 20,                        // 10 x 20 = 200 cells
    freeDrawsPerHour: 1,
    baseDrawCredits: 10,              // price of 1 draw (if not free)
    // Market & movement
    maxSearchRadius: 5,               // cells for nearest supplier
    bankPrices: { ORE: 2, FUEL: 3, CRYSTAL: 8 },
    // Initial player resources
    initial: {
        CREDITS: 500,
        ORE: 5,
        FUEL: 2,
        HR: 3
    },
    rngSeed: 1337
};

// ---------- B. Minimal RNG (deterministic) ----------
function mulberry32(a: number) {
    return function () {
        let t = (a += 0x6D2B79F5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const rand = mulberry32(SIM_CONFIG.rngSeed);

// ---------- C. Basic types ----------
type Coord = { x: number; y: number };
type ResourceId = "CREDITS" | "ORE" | "FUEL" | "CRYSTAL" | "HR";
type Zone = "EMPTY" | "RES" | "COM" | "IND";

type StructureKind = "MINER_ORE_L1" | "ZONE_RES_L1" | "ZONE_COM_L1" | "ZONE_IND_L1";

type StructureInstance = {
    id: string;
    kind: StructureKind;
    owner: "P1";
    cell: Coord;
    persistent: true;
    stock: Partial<Record<ResourceId, number>>;
    lastUpdateHour: number;
};

type Cell = {
    zone: Zone;
    level: number;          // 0 if empty, 1..3 if zoned
    owner?: "P1";
    structureId?: string;   // at most one for this toy sim
    baseResource?: "ORE" | "FUEL" | "CRYSTAL";
};

type CardId =
    | "CARD_MINER_ORE"
    | "CARD_ZONE_RES"
    | "CARD_ZONE_COM"
    | "CARD_ZONE_IND"
    | "CARD_FUEL_PACK"
    | "CARD_CRYSTAL_FIND";

type CardDef = {
    id: CardId;
    name: string;
    rarity: Rarity;
    // quantity remaining in the deck (availability)
    pool: number;
    // placement rules
    canPlace: (s: Sim, cell: Coord) => boolean;
    // cost to play (resources must be sourced)
    playCost: Partial<Record<ResourceId, number>>;
    // effect of play
    onPlace: (s: Sim, cell: Coord) => void;
};

// ---------- D. Game state ----------
type Player = {
    id: "P1";
    credits: number;
    inv: Partial<Record<ResourceId, number>>;
    hand: CardId[];
    acceleratedPaidDrawsThisHour: number;  // paid draws in current hour after the free one
};

type Sim = {
    hour: number;                 // epochHours
    grid: Cell[];                 // length = gridW*gridH
    structs: StructureInstance[]; // buildings
    deck: CardDef[];
    player: Player;
};

// ---------- E. Helpers ----------
const idx = (s: Sim, c: Coord) => c.y * SIM_CONFIG.gridW + c.x;
const inBounds = (c: Coord) => c.x >= 0 && c.y >= 0 && c.x < SIM_CONFIG.gridW && c.y < SIM_CONFIG.gridH;
const manhattan = (a: Coord, b: Coord) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function choiceWeighted<T>(pairs: [T, number][]): T {
    const total = pairs.reduce((a, [, w]) => a + w, 0);
    let r = rand() * total;
    for (const [item, w] of pairs) { if ((r -= w) <= 0) return item; }
    return pairs[pairs.length - 1][0];
}

// Get nearest suppliers (miners) for a resource around a target cell
function findSuppliers(s: Sim, target: Coord, resource: ResourceId) {
    const res: { st: StructureInstance; dist: number }[] = [];
    for (const st of s.structs) {
        const stock = st.stock[resource] ?? 0;
        if (stock <= 0) continue;
        const d = manhattan(st.cell, target);
        if (d <= SIM_CONFIG.maxSearchRadius) res.push({ st, dist: d });
    }
    res.sort((a, b) => a.dist - b.dist);
    return res;
}

// Consume resources from nearest suppliers, fallback bank
function sourceResources(
    s: Sim,
    target: Coord,
    req: Partial<Record<ResourceId, number>>
): { ok: boolean; bankCreditsSpent: number; details: string[] } {
    const details: string[] = [];
    let bankCredits = 0;

    for (const [rid, needV] of Object.entries(req) as [ResourceId, number][]) {
        if (!needV) continue;
        let remaining = needV;

        // 1) local inventory (player immediate inv)
        const availableInv = s.player.inv[rid] ?? 0;
        const takeInv = Math.min(availableInv, remaining);
        if (takeInv > 0) {
            s.player.inv[rid] = availableInv - takeInv;
            remaining -= takeInv;
            details.push(`From inventory ${rid}:${takeInv}`);
        }

        // 2) suppliers nearby
        if (remaining > 0 && (rid === "ORE" || rid === "FUEL" || rid === "CRYSTAL")) {
            const sup = findSuppliers(s, target, rid);
            for (const { st, dist } of sup) {
                if (remaining <= 0) break;
                const can = st.stock[rid] ?? 0;
                if (can <= 0) continue;
                const take = Math.min(can, remaining);
                st.stock[rid] = can - take;
                remaining -= take;
                // pay supplier owner: here always P1, so skip; if PvP later, transfer credits.
                const unitPrice = (SIM_CONFIG.bankPrices as any)[rid] ?? 1; // you can give miners their own price
                // For now, pretend supplier price = bank price; pay comes from player → (ignored owner P1)
                s.player.credits -= unitPrice * take;
                details.push(`From supplier ${rid}:${take} @${unitPrice} (d=${dist})`);
            }
        }

        // 3) bank
        if (remaining > 0) {
            const unitPrice = (SIM_CONFIG.bankPrices as any)[rid] ?? 1;
            const cost = unitPrice * remaining;
            s.player.credits -= cost;
            bankCredits += cost;
            details.push(`From bank ${rid}:${remaining} @${unitPrice}`);
            remaining = 0;
        }
    }
    return { ok: true, bankCreditsSpent: bankCredits, details };
}

// ---------- F. Structures catalog behaviors (hourly production) ----------
function hourlyProduction(s: Sim) {
    for (const st of s.structs) {
        const elapsed = s.hour - (st.lastUpdateHour ?? s.hour);
        if (elapsed <= 0) continue;
        st.lastUpdateHour = s.hour;
        if (st.kind === "MINER_ORE_L1") {
            const perHour = 2;              // tune
            const cap = 20;
            const curr = st.stock.ORE ?? 0;
            const produced = Math.min(cap - curr, perHour * elapsed);
            st.stock.ORE = curr + produced;
        }
    }
}

// ---------- G. Cards ----------
function buildDeck(): CardDef[] {
    // Availability (“pool”) and rarity weights are your balancing knobs.
    const defs: CardDef[] = [
        {
            id: "CARD_MINER_ORE",
            name: "Ore Miner",
            rarity: "UNCOMMON",
            pool: 50,
            playCost: { ORE: 0, FUEL: 1, HR: 1, CREDITS: 40 }, // building inputs
            canPlace: (s, c) => inBounds(c) && s.grid[idx(s, c)].zone !== "IND" && !s.grid[idx(s, c)].structureId,
            onPlace: (s, c) => {
                const st: StructureInstance = {
                    id: `STR${Date.now()}${Math.floor(rand() * 1e6)}`,
                    kind: "MINER_ORE_L1",
                    owner: "P1",
                    cell: c,
                    persistent: true,
                    stock: { ORE: 0 },
                    lastUpdateHour: s.hour
                };
                s.structs.push(st);
                s.grid[idx(s, c)].structureId = st.id;
            }
        },
        {
            id: "CARD_ZONE_IND",
            name: "Industrial Zone",
            rarity: "COMMON",
            pool: 120,
            playCost: { ORE: 5, FUEL: 1, HR: 1, CREDITS: 30 },
            canPlace: (s, c) => inBounds(c) && s.grid[idx(s, c)].zone === "EMPTY" && !s.grid[idx(s, c)].structureId,
            onPlace: (s, c) => {
                const cell = s.grid[idx(s, c)];
                cell.zone = "IND"; cell.level = 1; cell.owner = "P1";
            }
        },
        {
            id: "CARD_ZONE_RES",
            name: "Residential Zone",
            rarity: "COMMON",
            pool: 120,
            playCost: { ORE: 2, HR: 1, CREDITS: 20 },
            canPlace: (s, c) => inBounds(c) && s.grid[idx(s, c)].zone === "EMPTY" && !s.grid[idx(s, c)].structureId,
            onPlace: (s, c) => {
                const cell = s.grid[idx(s, c)];
                cell.zone = "RES"; cell.level = 1; cell.owner = "P1";
            }
        },
        {
            id: "CARD_ZONE_COM",
            name: "Commercial Zone",
            rarity: "COMMON",
            pool: 120,
            playCost: { ORE: 3, FUEL: 1, HR: 1, CREDITS: 25 },
            canPlace: (s, c) => inBounds(c) && s.grid[idx(s, c)].zone === "EMPTY" && !s.grid[idx(s, c)].structureId,
            onPlace: (s, c) => {
                const cell = s.grid[idx(s, c)];
                cell.zone = "COM"; cell.level = 1; cell.owner = "P1";
            }
        },
        {
            id: "CARD_FUEL_PACK",
            name: "Fuel Pack",
            rarity: "RARE",
            pool: 30,
            playCost: { CREDITS: 10 },
            canPlace: (s, c) => true,
            onPlace: (s, _c) => {
                s.player.inv.FUEL = (s.player.inv.FUEL ?? 0) + 3;
            }
        },
        {
            id: "CARD_CRYSTAL_FIND",
            name: "Crystal Find",
            rarity: "EPIC",
            pool: 10,
            playCost: { CREDITS: 20 },
            canPlace: (s, _c) => true,
            onPlace: (s) => { s.player.inv.CRYSTAL = (s.player.inv.CRYSTAL ?? 0) + 1; }
        }
    ];
    return defs;
}

// rarity → weight for selection
const RARITY_W = { COMMON: 64, UNCOMMON: 24, RARE: 8, EPIC: 3, LEGENDARY: 1 };

function drawFromDeck(s: Sim): CardId | null {
    // aggregate by defs that still have pool > 0
    const available = s.deck.filter(d => d.pool > 0);
    if (available.length === 0) return null;

    // 1) pick rarity bucket by weights of remaining cards
    const rarityWeights = new Map<Rarity, number>();
    for (const d of available) rarityWeights.set(d.rarity, (rarityWeights.get(d.rarity) ?? 0) + d.pool * RARITY_W[d.rarity]);

    const rarity = choiceWeighted([...rarityWeights.entries()]);
    // 2) pick a card inside that rarity uniformly by remaining pool
    const bucket = available.filter(d => d.rarity === rarity);
    const chosen = choiceWeighted(bucket.map(d => [d, d.pool])) as CardDef;
    chosen.pool -= 1;
    return chosen.id;
}

// Free: 1/hour. Extra in same hour use your multiplier.
function drawCostCredits(s: Sim, isExtraThisHour: boolean): number {
    if (!isExtraThisHour) return 0; // the 1st draw of the hour is free
    const base = SIM_CONFIG.baseDrawCredits;
    const m = 1 + 1 / (24 + s.hour); // your formula
    return Math.ceil(base * m);
}

// naive choose a target cell: first valid empty cell scanning
function findPlacementTarget(s: Sim, card: CardDef): Coord | null {
    for (let y = 0; y < SIM_CONFIG.gridH; y++) {
        for (let x = 0; x < SIM_CONFIG.gridW; x++) {
            const c = { x, y };
            if (card.canPlace(s, c)) return c;
        }
    }
    return null;
}

// Try to play a card (if resources are affordable through market)
function tryPlayCard(s: Sim, cardId: CardId): boolean {
    const def = s.deck.find(d => d.id === cardId);
    if (!def) return false;
    const target = findPlacementTarget(s, def);
    if (!target) return false;

    // Market source for required inputs (excluding credits in playCost)
    const resReq: Partial<Record<ResourceId, number>> = {};
    let creditReq = 0;
    for (const [rid, qty] of Object.entries(def.playCost) as [ResourceId, number][]) {
        if (rid === "CREDITS") creditReq += qty;
        else resReq[rid] = qty;
    }
    if (s.player.credits < creditReq) return false; // insufficient credits before resource shopping

    // pay credits part
    s.player.credits -= creditReq;

    // source resources (inv → suppliers → bank)
    const src = sourceResources(s, target, resReq);
    if (!src.ok) return false; // in this sim src always ok

    def.onPlace(s, target);
    return true;
}

// ---------- H. Simulation ----------
function initSim(): Sim {
    // grid
    const grid: Cell[] = [];
    for (let y = 0; y < SIM_CONFIG.gridH; y++) {
        for (let x = 0; x < SIM_CONFIG.gridW; x++) {
            // sprinkle base resources for fun
            const roll = rand();
            let baseResource: Cell["baseResource"] = undefined;
            if (roll < 0.12) baseResource = "ORE";
            else if (roll < 0.14) baseResource = "FUEL";
            grid.push({ zone: "EMPTY", level: 0, baseResource });
        }
    }

    const s: Sim = {
        hour: 0,
        grid,
        structs: [],
        deck: buildDeck(),
        player: {
            id: "P1",
            credits: SIM_CONFIG.initial.CREDITS,
            inv: { ORE: SIM_CONFIG.initial.ORE, FUEL: SIM_CONFIG.initial.FUEL, HR: SIM_CONFIG.initial.HR },
            hand: [],
            acceleratedPaidDrawsThisHour: 0
        }
    };
    return s;
}

function simulate(hours = SIM_CONFIG.hoursToSimulate) {
    const s = initSim();

    let kpi = {
        cardsDrawn: 0,
        cardsPaid: 0,
        creditsSpentOnPaidDraws: 0,
        cardsPlayed: 0,
        zonesBuilt: 0,
        minersBuilt: 0
    };

    for (let h = 0; h < hours; h++) {
        s.hour = h;

        // 0) hourly production ticks
        hourlyProduction(s);

        // 1) free draw
        const freeCardId = drawFromDeck(s);
        if (freeCardId) {
            s.player.hand.push(freeCardId);
            kpi.cardsDrawn++;
        }
        s.player.acceleratedPaidDrawsThisHour = 0;

        // 2) decide whether to accelerate (simple heuristic: if credits > threshold)
        if (s.player.credits > 200) {
            const cost = drawCostCredits(s, true);
            if (s.player.credits >= cost) {
                s.player.credits -= cost;
                kpi.creditsSpentOnPaidDraws += cost;
                const extraCardId = drawFromDeck(s);
                if (extraCardId) {
                    s.player.hand.push(extraCardId);
                    kpi.cardsDrawn++;
                    kpi.cardsPaid++;
                    s.player.acceleratedPaidDrawsThisHour++;
                }
            }
        }

        // 3) Try to play as many cards as possible this hour (greedy)
        //    Prioritize miners → IND → COM → RES → packs
        const priority: CardId[] = ["CARD_MINER_ORE", "CARD_ZONE_IND", "CARD_ZONE_COM", "CARD_ZONE_RES", "CARD_FUEL_PACK", "CARD_CRYSTAL_FIND"];
        for (const pid of priority) {
            // try each card in hand of this type once
            const at = s.player.hand.indexOf(pid);
            if (at >= 0) {
                const ok = tryPlayCard(s, pid);
                if (ok) {
                    s.player.hand.splice(at, 1);
                    kpi.cardsPlayed++;
                    if (pid === "CARD_MINER_ORE") kpi.minersBuilt++;
                    if (pid === "CARD_ZONE_IND" || pid === "CARD_ZONE_COM" || pid === "CARD_ZONE_RES") kpi.zonesBuilt++;
                }
            }
        }
    }

    // Aggregate state snapshot
    const inv = s.player.inv;
    const stocks = s.structs.reduce(
        (acc, st) => {
            acc.ORE += st.stock.ORE ?? 0;
            return acc;
        },
        { ORE: 0 }
    );

    return {
        finalHour: s.hour,
        credits: s.player.credits,
        inv,
        minerCount: s.structs.filter(x => x.kind === "MINER_ORE_L1").length,
        zoneCounts: {
            RES: s.grid.filter(c => c.zone === "RES").length,
            COM: s.grid.filter(c => c.zone === "COM").length,
            IND: s.grid.filter(c => c.zone === "IND").length
        },
        stocks,
        kpi
    };
}

// ---- Run if executed directly (node src/sim.ts) ----
if (require.main === module) {
    const out = simulate();
    console.log(JSON.stringify(out, null, 2));
}
