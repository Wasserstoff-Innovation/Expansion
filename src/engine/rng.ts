// Deterministic RNG using mulberry32 algorithm
export class DeterministicRNG {
    private seed: number;

    constructor(seed: number) {
        this.seed = seed;
    }

    // Generate a random number [0, 1) from a string seed
    static fromString(seedStr: string): number {
        let hash = 0;
        for (let i = 0; i < seedStr.length; i++) {
            const char = seedStr.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return new DeterministicRNG(Math.abs(hash)).next();
    }

    // Mulberry32 algorithm
    next(): number {
        let t = (this.seed += 0x6D2B79F5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    // Generate random integer in range [min, max)
    nextInt(min: number, max: number): number {
        return Math.floor(this.next() * (max - min)) + min;
    }

    // Weighted random selection
    weightedChoice<T>(items: [T, number][]): T | null {
        if (items.length === 0) return null;

        const total = items.reduce((sum, [, weight]) => sum + weight, 0);
        if (total <= 0) return items[0][0];

        let r = this.next() * total;
        for (const [item, weight] of items) {
            r -= weight;
            if (r <= 0) return item;
        }
        return items[items.length - 1][0];
    }
}
