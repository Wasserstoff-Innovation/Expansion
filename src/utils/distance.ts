import { GridCell } from '../models/types';

export function getDistance(a: GridCell, b: GridCell): number {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); // Manhattan distance
}
