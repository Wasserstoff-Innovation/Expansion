import { GameState, StructureInstance } from '../models/types';
import { SIM_CONFIG } from './Simulation';

export interface District {
    id: string;
    x: number; // District coordinates (0-3)
    y: number;
    name: string;
    ownerId?: string; // Monopoly owner (Zones)
    transportOwnerId?: string; // Monopoly owner (Roads)
    stats: {
        totalStructures: number;
        ownerCounts: Record<string, number>; // playerId -> count
        zoneCounts: Record<string, number>; // zoneType -> count
    };
}

export class DistrictManager {
    private districts: District[] = [];
    private districtSize = 5; // 5x5 cells per district (for 20x20 grid)

    constructor() {
        this.initDistricts();
    }

    private initDistricts() {
        const districtsX = Math.ceil(SIM_CONFIG.gridW / this.districtSize);
        const districtsY = Math.ceil(SIM_CONFIG.gridH / this.districtSize);

        for (let y = 0; y < districtsY; y++) {
            for (let x = 0; x < districtsX; x++) {
                this.districts.push({
                    id: `DIST_${x}_${y}`,
                    x,
                    y,
                    name: `District ${String.fromCharCode(65 + x)}${y + 1}`,
                    stats: {
                        totalStructures: 0,
                        ownerCounts: {},
                        zoneCounts: {}
                    }
                });
            }
        }
    }

    /**
     * Update district stats based on current game state
     */
    updateStats(state: GameState) {
        // Reset stats
        for (const d of this.districts) {
            d.stats.totalStructures = 0;
            d.stats.ownerCounts = {};
            d.stats.zoneCounts = {};
            d.ownerId = undefined;
            // Reset transport stats (we'll add them to stats or just track locally)
            // For now, let's assume we add roadCounts to stats if we want to persist it, 
            // but for simplicity, I'll just calculate it here.
        }

        const districtRoads: Record<string, { total: number, owners: Record<string, number> }> = {};

        // Iterate structures
        for (const s of state.structures) {
            const dx = Math.floor(s.gridCell.x / this.districtSize);
            const dy = Math.floor(s.gridCell.y / this.districtSize);
            const district = this.getDistrict(dx, dy);

            if (district) {
                // Roads
                if (s.catalogType === 'ROAD_L1') {
                    if (!districtRoads[district.id]) districtRoads[district.id] = { total: 0, owners: {} };
                    districtRoads[district.id].total++;
                    districtRoads[district.id].owners[s.ownerId] = (districtRoads[district.id].owners[s.ownerId] || 0) + 1;
                } else {
                    // Normal structures
                    district.stats.totalStructures++;
                    district.stats.ownerCounts[s.ownerId] = (district.stats.ownerCounts[s.ownerId] || 0) + 1;

                    if (s.catalogType.includes('ZONE')) {
                        const zoneType = s.catalogType.split('_')[1];
                        district.stats.zoneCounts[zoneType] = (district.stats.zoneCounts[zoneType] || 0) + 1;
                    }
                }
            }
        }

        // Check Monopolies
        this.checkMonopolies(districtRoads);
    }

    private checkMonopolies(districtRoads: Record<string, { total: number, owners: Record<string, number> }>) {
        for (const d of this.districts) {
            // 1. Structure Monopoly (Zone Majority)
            if (d.stats.totalStructures > 0) {
                for (const [playerId, count] of Object.entries(d.stats.ownerCounts)) {
                    if (count > d.stats.totalStructures * 0.5) {
                        d.ownerId = playerId;
                        break;
                    }
                }
            }

            // 2. Transport Monopoly (Roads)
            const roads = districtRoads[d.id];
            d.transportOwnerId = undefined;
            if (roads && roads.total > 0) {
                for (const [playerId, count] of Object.entries(roads.owners)) {
                    if (count > roads.total * 0.5) {
                        d.transportOwnerId = playerId;
                        break;
                    }
                }
            }
        }
    }

    getDistrict(x: number, y: number): District | undefined {
        return this.districts.find(d => d.x === x && d.y === y);
    }

    getAllDistricts(): District[] {
        return this.districts;
    }
}
