import { GridCell } from '../models/types';
import { NaturalFeature, NaturalFeatureType } from './NaturalFeatures';

/**
 * World Generator
 * 
 * Procedurally generates natural features using seed-based algorithms.
 */

// ============================================================================
// SEEDED RANDOM NUMBER GENERATOR
// ============================================================================

class SeededRandom {
    private seed: number;

    constructor(seed: number) {
        this.seed = seed;
    }

    // Linear congruential generator
    next(): number {
        this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
        return this.seed / 4294967296;
    }

    nextInt(min: number, max: number): number {
        return Math.floor(this.next() * (max - min + 1)) + min;
    }

    nextFloat(min: number, max: number): number {
        return this.next() * (max - min) + min;
    }
}

// ============================================================================
// WORLD GENERATOR CONFIGURATION
// ============================================================================

export interface WorldGeneratorConfig {
    seed: number;

    highways: {
        count: number;
        minLength: number;
        maxLength: number;
    };

    rivers: {
        count: number;
        minLength: number;
        maxLength: number;
    };

    lakes: {
        count: number;
        minSize: number;
        maxSize: number;
    };

    mountains: {
        ranges: number;
        minLength: number;
        maxLength: number;
    };

    forests: {
        clusters: number;
        minSize: number;
        maxSize: number;
    };

    resources: {
        oreDeposits: number;
        oilFields: number;
        crystalVeins: number;
    };
}

/**
 * Default world generation configuration
 * Features now spawn much closer to player start (0,0)
 */
export const DEFAULT_WORLD_CONFIG: WorldGeneratorConfig = {
    seed: 12345,
    highways: {
        count: 8,  // More highways
        minLength: 40,  // Shorter but more visible
        maxLength: 120,
    },
    rivers: {
        count: 10,  // More rivers
        minLength: 30,
        maxLength: 100,
    },
    lakes: {
        count: 20,  // More lakes
        minSize: 3,
        maxSize: 12,
    },
    mountains: {
        ranges: 6,  // More mountain ranges
        minLength: 20,
        maxLength: 50,
    },
    forests: {
        clusters: 15,  // More forests
        minSize: 8,
        maxSize: 20,
    },
    resources: {
        oreDeposits: 30,  // More resources
        oilFields: 20,
        crystalVeins: 10,
    },
};

// ============================================================================
// WORLD GENERATOR
// ============================================================================

export class WorldGenerator {
    private rng: SeededRandom;
    private config: WorldGeneratorConfig;
    private features: Map<string, NaturalFeature>;

    constructor(config: WorldGeneratorConfig = DEFAULT_WORLD_CONFIG) {
        this.config = config;
        this.rng = new SeededRandom(config.seed);
        this.features = new Map();
    }

    /**
     * Generate all natural features
     */
    generateWorld(): NaturalFeature[] {
        this.features.clear();

        // Generate in order of importance
        this.generateHighways();
        this.generateRivers();
        this.generateLakes();
        this.generateMountains();
        this.generateForests();
        this.generateResources();

        return Array.from(this.features.values());
    }

    /**
     * Generate highways
     */
    private generateHighways(): void {
        for (let i = 0; i < this.config.highways.count; i++) {
            const start: GridCell = {
                x: this.rng.nextInt(-80, 80),
                y: this.rng.nextInt(-80, 80),
            };

            const direction = this.rng.nextFloat(0, Math.PI * 2);
            const length = this.rng.nextInt(
                this.config.highways.minLength,
                this.config.highways.maxLength
            );

            const path = this.generateHighwayPath(start, direction, length);

            // Create feature for each cell in path
            path.forEach((cell, index) => {
                const feature: NaturalFeature = {
                    featureId: `highway_${i}_${index}`,
                    type: 'HIGHWAY',
                    gridCell: cell,
                    metadata: {
                        highwayId: `HW_${i}`,
                        lanes: this.rng.nextInt(2, 4),
                    },
                    replaceable: true,
                    destructionCost: { CREDITS: 10000, CONCRETE: 20 },
                    destructionPenalty: {
                        environmentalImpact: -10,
                        publicOpinion: -20,
                    },
                };

                this.addFeature(feature);
            });
        }
    }

    /**
     * Generate highway path with continuous connection
     */
    private generateHighwayPath(
        start: GridCell,
        direction: number,
        length: number
    ): GridCell[] {
        const path: GridCell[] = [];
        let current = { ...start };
        let currentDirection = direction;

        for (let i = 0; i < length; i++) {
            path.push({ ...current });

            // Calculate next position
            const prevX = current.x;
            const prevY = current.y;

            // Slight random variation (±10 degrees)
            const variation = (this.rng.next() - 0.5) * 0.35; // ±10° in radians
            currentDirection += variation;

            // Move in direction by 1 grid at a time for continuity
            const nextX = Math.round(current.x + Math.cos(currentDirection));
            const nextY = Math.round(current.y + Math.sin(currentDirection));

            // Fill in diagonal gaps to ensure continuity
            if (Math.abs(nextX - prevX) > 0 && Math.abs(nextY - prevY) > 0) {
                // Moving diagonally - add intermediate cell
                path.push({ x: prevX, y: nextY }); // or { x: nextX, y: prevY }
            }

            current = { x: nextX, y: nextY };
        }

        return path;
    }

    /**
     * Generate rivers
     */
    private generateRivers(): void {
        for (let i = 0; i < this.config.rivers.count; i++) {
            const source: GridCell = {
                x: this.rng.nextInt(-60, 60),
                y: this.rng.nextInt(-60, 60),
            };

            const length = this.rng.nextInt(
                this.config.rivers.minLength,
                this.config.rivers.maxLength
            );

            const path = this.generateRiverPath(source, length);

            path.forEach((cell, index) => {
                // Determine flow direction
                let flowDirection: NaturalFeature['metadata']['flowDirection'] = 'S';
                if (index < path.length - 1) {
                    const next = path[index + 1];
                    const dx = next.x - cell.x;
                    const dy = next.y - cell.y;

                    if (Math.abs(dx) > Math.abs(dy)) {
                        flowDirection = dx > 0 ? 'E' : 'W';
                    } else {
                        flowDirection = dy > 0 ? 'S' : 'N';
                    }
                }

                const feature: NaturalFeature = {
                    featureId: `river_${i}_${index}`,
                    type: 'RIVER',
                    gridCell: cell,
                    metadata: {
                        flowDirection,
                        flowRate: this.rng.nextInt(10, 50),
                    },
                    replaceable: true,
                    destructionCost: { CREDITS: 50000, CONCRETE: 100, STEEL: 50 },
                    destructionPenalty: {
                        environmentalImpact: -80,
                        publicOpinion: -60,
                    },
                };

                this.addFeature(feature);
            });
        }
    }

    /**
     * Generate river path (flows downhill)
     */
    private generateRiverPath(source: GridCell, maxLength: number): GridCell[] {
        const path: GridCell[] = [{ ...source }];
        let current = { ...source };

        // Simple downward flow with some randomness
        for (let i = 0; i < maxLength; i++) {
            // Prefer moving down and to the right (arbitrary flow direction)
            const dx = this.rng.nextInt(-1, 2);
            const dy = this.rng.nextInt(0, 2);

            current = {
                x: current.x + dx,
                y: current.y + dy,
            };

            // Don't overlap with existing features too much
            if (!this.hasFeature(current, 'RIVER')) {
                path.push({ ...current });
            }
        }

        return path;
    }

    /**
     * Generate lakes
     */
    private generateLakes(): void {
        for (let i = 0; i < this.config.lakes.count; i++) {
            const center: GridCell = {
                x: this.rng.nextInt(-70, 70),
                y: this.rng.nextInt(-70, 70),
            };

            const size = this.rng.nextInt(
                this.config.lakes.minSize,
                this.config.lakes.maxSize
            );

            const cells = this.generateLakeCells(center, size);

            cells.forEach((cell, index) => {
                const feature: NaturalFeature = {
                    featureId: `lake_${i}_${index}`,
                    type: 'LAKE',
                    gridCell: cell,
                    metadata: {
                        lakeId: `LAKE_${i}`,
                        depth: this.rng.nextInt(5, 30),
                    },
                    replaceable: true,
                    destructionCost: { CREDITS: 100000, CONCRETE: 200, STEEL: 100 },
                    destructionPenalty: {
                        environmentalImpact: -90,
                        publicOpinion: -70,
                    },
                };

                this.addFeature(feature);
            });
        }
    }

    /**
     * Generate lake cells (irregular shape)
     */
    private generateLakeCells(center: GridCell, size: number): GridCell[] {
        const cells: GridCell[] = [];
        const radius = Math.sqrt(size);

        for (let dx = -radius; dx <= radius; dx++) {
            for (let dy = -radius; dy <= radius; dy++) {
                const distance = Math.sqrt(dx * dx + dy * dy);
                // Irregular shape with some randomness
                const threshold = radius * (0.8 + this.rng.next() * 0.4);

                if (distance <= threshold) {
                    cells.push({
                        x: center.x + Math.round(dx),
                        y: center.y + Math.round(dy),
                    });
                }
            }
        }

        return cells;
    }

    /**
     * Generate mountain ranges
     */
    private generateMountains(): void {
        for (let i = 0; i < this.config.mountains.ranges; i++) {
            const start: GridCell = {
                x: this.rng.nextInt(-60, 60),
                y: this.rng.nextInt(-60, 60),
            };

            const direction = this.rng.nextFloat(0, Math.PI * 2);
            const length = this.rng.nextInt(
                this.config.mountains.minLength,
                this.config.mountains.maxLength
            );

            const path = this.generateMountainRange(start, direction, length);

            path.forEach((cell, index) => {
                const feature: NaturalFeature = {
                    featureId: `mountain_${i}_${index}`,
                    type: 'MOUNTAIN',
                    gridCell: cell,
                    metadata: {
                        elevation: this.rng.nextInt(50, 100),
                    },
                    replaceable: true,
                    destructionCost: { CREDITS: 150000, CONCRETE: 300, STEEL: 150 },
                    destructionPenalty: {
                        environmentalImpact: -70,
                        publicOpinion: -50,
                    },
                };

                this.addFeature(feature);
            });
        }
    }

    /**
     * Generate mountain range path
     */
    private generateMountainRange(
        start: GridCell,
        direction: number,
        length: number
    ): GridCell[] {
        const cells: GridCell[] = [];
        let current = { ...start };
        let currentDirection = direction;

        for (let i = 0; i < length; i++) {
            // Add some width to the range
            const width = this.rng.nextInt(1, 3);
            for (let w = -width; w <= width; w++) {
                const perpendicular = currentDirection + Math.PI / 2;
                cells.push({
                    x: Math.round(current.x + Math.cos(perpendicular) * w),
                    y: Math.round(current.y + Math.sin(perpendicular) * w),
                });
            }

            // Vary direction slightly
            const variation = (this.rng.next() - 0.5) * 0.5;
            currentDirection += variation;

            current = {
                x: Math.round(current.x + Math.cos(currentDirection)),
                y: Math.round(current.y + Math.sin(currentDirection)),
            };
        }

        return cells;
    }

    /**
     * Generate forests
     */
    private generateForests(): void {
        for (let i = 0; i < this.config.forests.clusters; i++) {
            const center: GridCell = {
                x: this.rng.nextInt(-60, 60),
                y: this.rng.nextInt(-60, 60),
            };

            const size = this.rng.nextInt(
                this.config.forests.minSize,
                this.config.forests.maxSize
            );

            const cells = this.generateForestCells(center, size);

            cells.forEach((cell, index) => {
                const feature: NaturalFeature = {
                    featureId: `forest_${i}_${index}`,
                    type: 'FOREST',
                    gridCell: cell,
                    metadata: {},
                    replaceable: true,
                    destructionCost: { CREDITS: 20000, CONCRETE: 30 },
                    destructionPenalty: {
                        environmentalImpact: -60,
                        publicOpinion: -40,
                    },
                };

                this.addFeature(feature);
            });
        }
    }

    /**
     * Generate forest cells (clustered)
     */
    private generateForestCells(center: GridCell, size: number): GridCell[] {
        const cells: GridCell[] = [];
        const radius = Math.sqrt(size) * 1.5;

        for (let dx = -radius; dx <= radius; dx++) {
            for (let dy = -radius; dy <= radius; dy++) {
                // Random sparse distribution
                if (this.rng.next() > 0.6) {
                    const distance = Math.sqrt(dx * dx + dy * dy);
                    if (distance <= radius) {
                        cells.push({
                            x: center.x + Math.round(dx),
                            y: center.y + Math.round(dy),
                        });
                    }
                }
            }
        }

        return cells;
    }

    /**
     * Generate resource deposits
     */
    private generateResources(): void {
        // Ore deposits
        for (let i = 0; i < this.config.resources.oreDeposits; i++) {
            this.addResourceDeposit('ORE_DEPOSIT', 'ORE', i);
        }

        // Oil fields
        for (let i = 0; i < this.config.resources.oilFields; i++) {
            this.addResourceDeposit('OIL_FIELD', 'FUEL', i);
        }

        // Crystal veins
        for (let i = 0; i < this.config.resources.crystalVeins; i++) {
            this.addResourceDeposit('CRYSTAL_VEIN', 'CRYSTAL', i);
        }
    }

    /**
     * Add a resource deposit
     */
    private addResourceDeposit(
        type: NaturalFeatureType,
        resourceType: string,
        index: number
    ): void {
        const cell: GridCell = {
            x: this.rng.nextInt(-70, 70),
            y: this.rng.nextInt(-70, 70),
        };

        const feature: NaturalFeature = {
            featureId: `${type.toLowerCase()}_${index}`,
            type,
            gridCell: cell,
            metadata: {
                resourceType: resourceType as any,
                remainingAmount: this.rng.nextInt(1000, 5000),
            },
            replaceable: true,
            destructionCost: { CREDITS: 5000 },
            destructionPenalty: {
                environmentalImpact: -20,
                publicOpinion: -10,
            },
        };

        this.addFeature(feature);
    }

    /**
     * Add feature to map
     */
    private addFeature(feature: NaturalFeature): void {
        const key = `${feature.gridCell.x},${feature.gridCell.y}`;
        this.features.set(key, feature);
    }

    /**
     * Check if a feature exists at a cell
     */
    private hasFeature(cell: GridCell, type?: NaturalFeatureType): boolean {
        const key = `${cell.x},${cell.y}`;
        const feature = this.features.get(key);
        if (!feature) return false;
        if (type) return feature.type === type;
        return true;
    }

    /**
     * Get features in a region
     */
    getFeaturesInRegion(minX: number, minY: number, maxX: number, maxY: number): NaturalFeature[] {
        const features: NaturalFeature[] = [];

        for (const feature of this.features.values()) {
            const { x, y } = feature.gridCell;
            if (x >= minX && x <= maxX && y >= minY && y <= maxY) {
                features.push(feature);
            }
        }

        return features;
    }
}
