import { GameState, GridCell } from '../models/types';

export interface RoadNode {
    x: number;
    y: number;
    connections: RoadNode[];
}

export class RoadNetwork {
    private nodes: Map<string, RoadNode> = new Map();

    constructor() { }

    /**
     * Add a road segment to the network
     */
    addRoad(x: number, y: number, state: GameState) {
        const key = `${x},${y}`;
        if (this.nodes.has(key)) return;

        const node: RoadNode = { x, y, connections: [] };
        this.nodes.set(key, node);

        // Connect to neighbors
        const neighbors = [
            { dx: 0, dy: -1 },
            { dx: 0, dy: 1 },
            { dx: -1, dy: 0 },
            { dx: 1, dy: 0 }
        ];

        for (const n of neighbors) {
            const nx = x + n.dx;
            const ny = y + n.dy;
            const nKey = `${nx},${ny}`;

            if (this.nodes.has(nKey)) {
                const neighbor = this.nodes.get(nKey)!;
                node.connections.push(neighbor);
                neighbor.connections.push(node);
            }
        }
    }

    /**
     * Find path using A* algorithm
     */
    findPath(startX: number, startY: number, endX: number, endY: number): { path: { x: number, y: number }[], cost: number } | null {
        const startKey = `${startX},${startY}`;
        const endKey = `${endX},${endY}`;

        if (!this.nodes.has(startKey) || !this.nodes.has(endKey)) return null;

        const startNode = this.nodes.get(startKey)!;
        const endNode = this.nodes.get(endKey)!;

        const openSet: RoadNode[] = [startNode];
        const cameFrom = new Map<RoadNode, RoadNode>();

        const gScore = new Map<RoadNode, number>();
        gScore.set(startNode, 0);

        const fScore = new Map<RoadNode, number>();
        fScore.set(startNode, this.heuristic(startNode, endNode));

        while (openSet.length > 0) {
            // Get node with lowest fScore
            let current = openSet[0];
            let lowestF = fScore.get(current) ?? Infinity;

            for (const node of openSet) {
                const f = fScore.get(node) ?? Infinity;
                if (f < lowestF) {
                    current = node;
                    lowestF = f;
                }
            }

            if (current === endNode) {
                return this.reconstructPath(cameFrom, current);
            }

            // Remove current from openSet
            const idx = openSet.indexOf(current);
            openSet.splice(idx, 1);

            for (const neighbor of current.connections) {
                const tentativeG = (gScore.get(current) ?? Infinity) + 1; // Cost is 1 per tile for now

                if (tentativeG < (gScore.get(neighbor) ?? Infinity)) {
                    cameFrom.set(neighbor, current);
                    gScore.set(neighbor, tentativeG);
                    fScore.set(neighbor, tentativeG + this.heuristic(neighbor, endNode));

                    if (!openSet.includes(neighbor)) {
                        openSet.push(neighbor);
                    }
                }
            }
        }

        return null;
    }

    private heuristic(a: RoadNode, b: RoadNode): number {
        return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    }

    private reconstructPath(cameFrom: Map<RoadNode, RoadNode>, current: RoadNode) {
        const path = [current];
        let cost = 0;

        while (cameFrom.has(current)) {
            current = cameFrom.get(current)!;
            path.unshift(current);
            cost++;
        }

        return { path, cost };
    }
    calculateTransportCost(from: { x: number, y: number }, to: { x: number, y: number }): number {
        const result = this.findPath(from.x, from.y, to.x, to.y);
        if (!result) return Infinity; // No path

        // Base cost: 1 credit per tile
        // Future: multiplier based on road owner (toll)
        return result.cost * 1;
    }
}
