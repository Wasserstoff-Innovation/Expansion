export type ResourceId = 'ORE' | 'FUEL' | 'CREDITS' | 'CRYSTAL';

// Import grid valuation types
import type { GridValuation } from '../engine/GridValuation';

export interface GridCell {
  x: number;
  y: number;
  valuation?: GridValuation; // Cached valuation data
}

export interface ResourceAmount {
  [key: string]: number; // ResourceId -> amount
}

export interface StructureCatalogEntry {
  type: 'ZONE' | 'MINER';
  zoneKind?: 'RESIDENTIAL' | 'COMMERCIAL' | 'INDUSTRIAL';
  level: number;
  resourceOutput?: {
    perHour: ResourceAmount;
    storageCap: ResourceAmount;
  };
  sellConfig?: {
    resourceId: ResourceId;
    pricePerUnit: ResourceAmount; // Usually CREDITS
    maxSellPerHour: number;
    supplyRadius: number;
  };
  resourceInputPerBuild?: ResourceAmount;
  upkeepPerHour?: ResourceAmount;
  outputPerHour?: ResourceAmount; // For zones generating credits directly
}

export interface ActiveEffect {
  id: string;
  type: 'SHIELD' | 'BOOST' | 'FREEZE';
  duration: number; // Hours remaining
  value?: number;
}

export interface StructureInstance {
  structureId: string;
  catalogType: string;
  ownerId: string;
  gridCell: GridCell;
  level: number;
  persistent: boolean;
  stock: ResourceAmount;
  lastUpdateEpoch: number;
  activeEffects?: ActiveEffect[];
  isConnected?: boolean; // True if connected to road network
}

export type CardType = "MINER" | "ZONE" | "REWARD" | "DISASTER" | "RESOURCE" | "ENERGY" | "UTILITY" | "SERVICE" | "PROCESSING" | "STORAGE";

export interface Card {
  cardId: string;
  name: string;
  type: CardType;
  placement?: {
    requiresOwnership: boolean;
    requiresResources: ResourceAmount;
    coverage: {
      shape: 'CELL';
      maxCells: number;
    };
  };
  effects: any[]; // Simplified for now
}

export interface CardInstance {
  instanceId: string;
  cardId: string;
}

export interface Player {
  id: string;
  credits: number;
  hand: CardInstance[]; // List of Card Instances
  inv: Record<string, number>; // Resource Inventory
  acceleratedPaidDrawsThisHour: number;
  hasUsedFreeDraw?: boolean;

  // Advanced draw system
  pityCounters: Record<string, number>; // Rarity -> rolls without hit
  recentPlays: Array<{ cardId: string; hour: number }>; // For deck heat
  activeEffects?: ActiveEffect[];
  portfolio?: {
    netWorth: number;
    incomePerHour: number;
    expensesPerHour: number;
    monopolies: number;
  };
}

export type ZoneType = "EMPTY" | "RES" | "COM" | "IND";

export interface GridCellData {
  x: number;
  y: number;
  zone: ZoneType;
  level: number;
  ownerId?: string;
  structureId?: string;
  baseResource?: "ORE" | "FUEL" | "CRYSTAL";
}

export interface CardDef {
  id: string;
  name: string;
  rarity: "COMMON" | "UNCOMMON" | "RARE" | "EPIC" | "LEGENDARY";
  pool: number;
  playCost: Record<string, number>;
  description?: string;
}

// Enhanced GameState for infinite grid and comprehensive tracking
export interface GameAction {
  actionId: string;
  timestamp: number;
  epoch: number;
  playerId: string;
  actionType: 'CARD_PLAY' | 'CARD_DRAW' | 'RESOURCE_TRANSFER' | 'STRUCTURE_DESTROY' | 'HOURLY_PRODUCTION';
  data: any; // Action-specific data
  result?: 'SUCCESS' | 'FAILED';
  error?: string;
}

export interface GameMetadata {
  version: string;
  createdAt: number;
  lastSavedAt: number;
  sessionId: string;
  totalActions: number;
  worldSeed?: string;
}

export interface ChunkReference {
  chunkX: number;
  chunkY: number;
  cellCount: number;
  structureCount: number;
  lastModified: number;
}

export interface GameState {
  // Core game state
  epoch: number; // Current simulation time in hours
  players: Record<string, Player>;
  structures: StructureInstance[];
  deck: CardDef[];

  // Infinite grid system - chunks are loaded separately
  loadedChunks: Record<string, ChunkReference>; // chunkKey -> ChunkReference

  // Game history and tracking
  actions: GameAction[]; // Complete action history
  metadata: GameMetadata;

  // Advanced systems
  roadNetwork?: any; // RoadNetwork instance
  districts?: any; // DistrictManager instance
  pendingReactions?: any[];

  // Performance and debugging
  stats?: {
    totalCellsModified: number;
    totalStructuresPlaced: number;
    totalResourcesGenerated: Record<string, number>;
    peakChunksLoaded: number;
  };
}

export interface MarketConfig {
  supplierPriority: 'NEAREST';
  fallbackSupplier: 'BANK';
  maxSearchRadius: number;
  bankPrices: Record<string, ResourceAmount>;
}
