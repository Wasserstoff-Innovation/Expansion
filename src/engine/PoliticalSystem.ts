import { GameState } from '../models/types';
import { Constituency, Leader, Ideology, IDEOLOGY_PROFILES } from './GridValuation';
import { ResourceAmount, hasEnoughResources, subtractResources } from './ResourceSystem';

/**
 * Political System
 * 
 * Handles political competition, leader challenges, ideology shifts,
 * and constituency management.
 */

// ============================================================================
// LEADER CHALLENGE SYSTEM
// ============================================================================

/**
 * Leader challenge status
 */
export type ChallengeStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

/**
 * Leader challenge
 */
export interface LeaderChallenge {
    challengeId: string;
    challengerId: string;        // Player initiating challenge
    targetLeaderId: string;      // Leader to replace
    constituencyId: string;

    // Resources committed
    votersCommitted: number;     // HUMAN_RESOURCE
    propagandaSpent: number;
    influenceSpent: number;

    // Challenge metrics
    supportLevel: number;        // 0-100, needs >50 to win

    // Status
    status: ChallengeStatus;
    initiatedAt: number;
    resolveAt: number;           // When challenge resolves
}

/**
 * Calculate support level for a leader challenge
 */
export function calculateChallengeSupport(
    challenge: LeaderChallenge,
    constituency: Constituency,
    targetLeader: Leader,
    challengerInfluence: number
): number {
    const population = constituency.population;

    // Base support from voters (0-40 points)
    const voterSupport = Math.min(40, (challenge.votersCommitted / population) * 100);

    // Propaganda bonus (0-20 points)
    const propagandaBonus = Math.min(20, challenge.propagandaSpent / 5);

    // Challenger influence bonus (0-10 points)
    const influenceBonus = Math.min(10, challengerInfluence / 10);

    // Target leader corruption penalty (0-20 points)
    const corruptionPenalty = targetLeader.corruption / 5;

    // Target leader influence defense (0-20 points reduction)
    const influenceDefense = targetLeader.influence / 5;

    const support =
        voterSupport +
        propagandaBonus +
        influenceBonus +
        corruptionPenalty -
        influenceDefense;

    return Math.max(0, Math.min(100, support));
}

/**
 * Initiate a leader challenge
 */
export function initiateLeaderChallenge(
    state: GameState,
    challengerId: string,
    targetLeaderId: string,
    constituencyId: string,
    resources: {
        voters: number;
        propaganda: number;
        influence: number;
    }
): { success: boolean; challenge?: LeaderChallenge; reason?: string } {
    const constituency = state.constituencies?.[constituencyId];
    if (!constituency) {
        return { success: false, reason: 'Constituency not found' };
    }

    const targetLeader = constituency.occupiedSeats?.find(l => l.leaderId === targetLeaderId);
    if (!targetLeader) {
        return { success: false, reason: 'Target leader not found' };
    }

    // Check if player has resources
    const player = state.players[challengerId];
    if (!player) {
        return { success: false, reason: 'Player not found' };
    }

    const requiredResources: ResourceAmount = {
        HUMAN_RESOURCE: resources.voters,
        PROPAGANDA: resources.propaganda,
        INFLUENCE: resources.influence,
    };

    if (!hasEnoughResources(player.resources, requiredResources)) {
        return { success: false, reason: 'Insufficient resources' };
    }

    // Deduct resources
    player.resources = subtractResources(player.resources, requiredResources);

    // Create challenge
    const challenge: LeaderChallenge = {
        challengeId: `challenge_${Date.now()}_${Math.random()}`,
        challengerId,
        targetLeaderId,
        constituencyId,
        votersCommitted: resources.voters,
        propagandaSpent: resources.propaganda,
        influenceSpent: resources.influence,
        supportLevel: 0, // Will be calculated
        status: 'PENDING',
        initiatedAt: state.epoch,
        resolveAt: state.epoch + 3600, // Resolves in 1 hour
    };

    // Calculate support
    challenge.supportLevel = calculateChallengeSupport(
        challenge,
        constituency,
        targetLeader,
        player.totalInfluence || 0
    );

    // Add to active challenges
    if (!constituency.activeChallenges) {
        constituency.activeChallenges = [];
    }
    constituency.activeChallenges.push(challenge);

    return { success: true, challenge };
}

/**
 * Resolve a leader challenge
 */
export function resolveLeaderChallenge(
    state: GameState,
    challenge: LeaderChallenge
): { success: boolean; replaced: boolean; reason?: string } {
    const constituency = state.constituencies?.[challenge.constituencyId];
    if (!constituency) {
        return { success: false, replaced: false, reason: 'Constituency not found' };
    }

    const targetLeaderIndex = constituency.occupiedSeats?.findIndex(
        l => l.leaderId === challenge.targetLeaderId
    );

    if (targetLeaderIndex === undefined || targetLeaderIndex === -1) {
        return { success: false, replaced: false, reason: 'Target leader not found' };
    }

    const challenger = state.players[challenge.challengerId];
    if (!challenger) {
        return { success: false, replaced: false, reason: 'Challenger not found' };
    }

    // Check if challenge succeeded
    if (challenge.supportLevel > 50) {
        // Success! Replace leader
        challenge.status = 'SUCCESS';

        // Remove old leader
        const oldLeader = constituency.occupiedSeats![targetLeaderIndex];
        constituency.occupiedSeats!.splice(targetLeaderIndex, 1);

        // Return 50% of voters to challenger
        const votersReturned = Math.floor(challenge.votersCommitted * 0.5);
        challenger.resources.HUMAN_RESOURCE =
            (challenger.resources.HUMAN_RESOURCE || 0) + votersReturned;

        return { success: true, replaced: true };
    } else {
        // Failed
        challenge.status = 'FAILED';

        // Return 25% of voters
        const votersReturned = Math.floor(challenge.votersCommitted * 0.25);
        challenger.resources.HUMAN_RESOURCE =
            (challenger.resources.HUMAN_RESOURCE || 0) + votersReturned;

        return { success: true, replaced: false };
    }
}

// ============================================================================
// IDEOLOGY SHIFT SYSTEM
// ============================================================================

/**
 * Ideology shift progress
 */
export interface IdeologyShift {
    shiftId: string;
    constituencyId: string;
    fromIdeology: Ideology;
    toIdeology: Ideology;

    // Resources spent
    creditsSpent: number;
    propagandaSpent: number;
    influenceSpent: number;

    // Progress
    currentProgress: number;     // 0-100
    requiredProgress: number;    // Usually 100

    // Timing
    startedAt: number;
    completesAt?: number;
}

/**
 * Ideology shift costs
 */
export const IDEOLOGY_SHIFT_COSTS: Record<string, ResourceAmount> = {
    // Adjacent ideologies (easier shifts)
    'CAPITALIST_LIBERTARIAN': { CREDITS: 20000, PROPAGANDA: 50, INFLUENCE: 30 },
    'CAPITALIST_TECHNOCRATIC': { CREDITS: 25000, PROPAGANDA: 60, INFLUENCE: 35 },
    'SOCIALIST_GREEN': { CREDITS: 25000, PROPAGANDA: 60, INFLUENCE: 35 },
    'SOCIALIST_AUTHORITARIAN': { CREDITS: 30000, PROPAGANDA: 70, INFLUENCE: 40 },

    // Opposite ideologies (harder shifts)
    'CAPITALIST_SOCIALIST': { CREDITS: 50000, PROPAGANDA: 100, INFLUENCE: 60 },
    'CAPITALIST_GREEN': { CREDITS: 45000, PROPAGANDA: 90, INFLUENCE: 55 },
    'LIBERTARIAN_AUTHORITARIAN': { CREDITS: 60000, PROPAGANDA: 120, INFLUENCE: 70 },

    // Default cost for unlisted pairs
    'DEFAULT': { CREDITS: 35000, PROPAGANDA: 80, INFLUENCE: 45 },
};

/**
 * Get ideology shift cost
 */
export function getIdeologyShiftCost(from: Ideology, to: Ideology): ResourceAmount {
    const key = `${from}_${to}`;
    return IDEOLOGY_SHIFT_COSTS[key] || IDEOLOGY_SHIFT_COSTS['DEFAULT'];
}

/**
 * Initiate ideology shift
 */
export function initiateIdeologyShift(
    state: GameState,
    playerId: string,
    constituencyId: string,
    toIdeology: Ideology
): { success: boolean; shift?: IdeologyShift; reason?: string } {
    const constituency = state.constituencies?.[constituencyId];
    if (!constituency) {
        return { success: false, reason: 'Constituency not found' };
    }

    if (constituency.currentIdeology === toIdeology) {
        return { success: false, reason: 'Already this ideology' };
    }

    if (constituency.ideologyShift) {
        return { success: false, reason: 'Shift already in progress' };
    }

    const player = state.players[playerId];
    if (!player) {
        return { success: false, reason: 'Player not found' };
    }

    // Get cost
    const cost = getIdeologyShiftCost(constituency.currentIdeology, toIdeology);

    if (!hasEnoughResources(player.resources, cost)) {
        return { success: false, reason: 'Insufficient resources' };
    }

    // Deduct resources
    player.resources = subtractResources(player.resources, cost);

    // Create shift
    const shift: IdeologyShift = {
        shiftId: `shift_${Date.now()}_${Math.random()}`,
        constituencyId,
        fromIdeology: constituency.currentIdeology,
        toIdeology,
        creditsSpent: cost.CREDITS || 0,
        propagandaSpent: cost.PROPAGANDA || 0,
        influenceSpent: cost.INFLUENCE || 0,
        currentProgress: 0,
        requiredProgress: 100,
        startedAt: state.epoch,
    };

    constituency.ideologyShift = shift;

    return { success: true, shift };
}

/**
 * Update ideology shift progress
 */
export function updateIdeologyShift(
    state: GameState,
    constituencyId: string,
    progressIncrement: number
): { success: boolean; completed: boolean } {
    const constituency = state.constituencies?.[constituencyId];
    if (!constituency?.ideologyShift) {
        return { success: false, completed: false };
    }

    const shift = constituency.ideologyShift;
    shift.currentProgress += progressIncrement;

    if (shift.currentProgress >= shift.requiredProgress) {
        // Shift complete!
        constituency.currentIdeology = shift.toIdeology;
        shift.completesAt = state.epoch;

        // Clear shift
        delete constituency.ideologyShift;

        return { success: true, completed: true };
    }

    return { success: true, completed: false };
}

// ============================================================================
// CONSTITUENCY MANAGEMENT
// ============================================================================

/**
 * Calculate total seats for a constituency based on population
 */
export function calculateConstituencySeats(population: number): number {
    return Math.floor(population / 1000);
}

/**
 * Check if a player can add a leader to a constituency
 */
export function canAddLeader(
    constituency: Constituency,
    playerId: string
): { canAdd: boolean; reason?: string } {
    const totalSeats = constituency.totalSeats;
    const occupiedSeats = constituency.occupiedSeats?.length || 0;

    if (occupiedSeats >= totalSeats) {
        return { canAdd: false, reason: 'All seats occupied' };
    }

    // Check max seats per player (50% limit)
    const maxPerPlayer = Math.ceil(totalSeats * 0.5);
    const playerSeats = constituency.occupiedSeats?.filter(
        l => l.ownerId === playerId
    ).length || 0;

    if (playerSeats >= maxPerPlayer) {
        return { canAdd: false, reason: 'Maximum seats reached for this player' };
    }

    return { canAdd: true };
}

/**
 * Add a leader to a constituency
 */
export function addLeaderToConstituency(
    constituency: Constituency,
    leader: Leader
): { success: boolean; reason?: string } {
    const check = canAddLeader(constituency, leader.ownerId);
    if (!check.canAdd) {
        return { success: false, reason: check.reason };
    }

    if (!constituency.occupiedSeats) {
        constituency.occupiedSeats = [];
    }

    constituency.occupiedSeats.push(leader);

    return { success: true };
}
