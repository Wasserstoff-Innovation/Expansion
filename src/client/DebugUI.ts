/**
 * DebugUI - Comprehensive debug panel and testing shortcuts for game development
 * Provides state inspection, resource manipulation, and testing utilities
 */

import { GameState, Player } from '../models/types.js';
import { ChunkSystem } from '../engine/ChunkSystem.js';
import { StateManager } from '../engine/StateManager.js';

export interface DebugUIEvents {
  onResourcesAdded?: (playerId: string, resources: Record<string, number>) => void;
  onStructureSpawned?: (x: number, y: number, type: string) => void;
  onTimeSkipped?: (hours: number) => void;
  onStateReset?: () => void;
  onAreaCleared?: (x: number, y: number, radius: number) => void;
}

export interface DebugUIState {
  isVisible: boolean;
  activeTab: 'overview' | 'state' | 'cheats' | 'history' | 'performance';
  inspectedPlayer: string | null;
  selectedPosition: { x: number, y: number } | null;
}

export class DebugUI {
  private container: HTMLElement;
  private state: DebugUIState;
  private chunkSystem: ChunkSystem;
  private stateManager: StateManager;
  private events: DebugUIEvents;
  private updateInterval?: number;

  constructor(
    parentElement: HTMLElement,
    chunkSystem: ChunkSystem,
    stateManager: StateManager,
    events?: DebugUIEvents
  ) {
    this.chunkSystem = chunkSystem;
    this.stateManager = stateManager;
    this.events = events || {};
    this.state = {
      isVisible: true,
      activeTab: 'overview',
      inspectedPlayer: null,
      selectedPosition: null
    };

    this.container = this.createContainer();
    parentElement.appendChild(this.container);
    this.render();
    this.startAutoUpdate();
  }

  private createContainer(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'debug-ui';
    container.style.cssText = `
      position: fixed;
      bottom: 10px;
      left: 10px;
      width: 350px;
      max-height: 80vh;
      background: rgba(0, 0, 0, 0.9);
      color: #ffffff;
      font-family: 'Courier New', monospace;
      font-size: 12px;
      border: 1px solid #333;
      border-radius: 5px;
      overflow: hidden;
      z-index: 1000;
      box-shadow: 0 4px 8px rgba(0, 0, 0, 0.5);
    `;
    return container;
  }

  public toggle(): void {
    this.state.isVisible = !this.state.isVisible;
    this.container.style.display = this.state.isVisible ? 'block' : 'none';
  }

  public show(): void {
    this.state.isVisible = true;
    this.container.style.display = 'block';
  }

  public hide(): void {
    this.state.isVisible = false;
    this.container.style.display = 'none';
  }

  public setSelectedPosition(x: number, y: number): void {
    this.state.selectedPosition = { x, y };
    this.render();
  }

  public updateGameState(gameState: GameState): void {
    // Update will be called from the render cycle
  }

  private render(): void {
    if (!this.state.isVisible) return;

    this.container.innerHTML = `
      <div class="debug-header" style="padding: 8px; background: #222; border-bottom: 1px solid #444;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span style="font-weight: bold; color: #00ff00;">🐛 Debug Panel</span>
          <button onclick="this.closest('.debug-ui').debugUI.toggle()"
                  style="background: #444; color: white; border: none; padding: 2px 6px; cursor: pointer;">×</button>
        </div>
      </div>

      <div class="debug-tabs" style="display: flex; background: #333;">
        ${this.renderTabs()}
      </div>

      <div class="debug-content" style="padding: 10px; max-height: 50vh; overflow-y: auto;">
        ${this.renderActiveTab()}
      </div>
    `;

    // Store reference for the close button
    (this.container as any).debugUI = this;
  }

  private renderTabs(): string {
    const tabs = [
      { id: 'overview', label: 'Overview', icon: '📊' },
      { id: 'state', label: 'State', icon: '🔍' },
      { id: 'cheats', label: 'Cheats', icon: '⚡' },
      { id: 'history', label: 'History', icon: '📜' },
      { id: 'performance', label: 'Perf', icon: '⚙️' }
    ];

    return tabs.map(tab => `
      <button onclick="this.closest('.debug-ui').debugUI.setActiveTab('${tab.id}')"
              style="flex: 1; padding: 6px; background: ${this.state.activeTab === tab.id ? '#555' : '#333'};
                     color: white; border: none; cursor: pointer; font-size: 10px;">
        ${tab.icon} ${tab.label}
      </button>
    `).join('');
  }

  private renderActiveTab(): string {
    switch (this.state.activeTab) {
      case 'overview':
        return this.renderOverviewTab();
      case 'state':
        return this.renderStateTab();
      case 'cheats':
        return this.renderCheatsTab();
      case 'history':
        return this.renderHistoryTab();
      case 'performance':
        return this.renderPerformanceTab();
      default:
        return '<div>Tab not found</div>';
    }
  }

  private renderOverviewTab(): string {
    const stats = this.chunkSystem.getStats();

    return `
      <div class="overview-section">
        <h3 style="margin: 0 0 10px 0; color: #00ff00;">🌍 World Status</h3>
        <div style="margin-bottom: 15px;">
          <div>Loaded Chunks: <span style="color: #ffaa00;">${stats.loadedChunks}</span></div>
          <div>Total Cells: <span style="color: #ffaa00;">${stats.totalCells}</span></div>
          <div>Total Structures: <span style="color: #ffaa00;">${stats.totalStructures}</span></div>
          <div>Memory Usage: <span style="color: #ffaa00;">${(stats.memoryEstimate / 1024).toFixed(1)} KB</span></div>
        </div>

        ${this.state.selectedPosition ? `
        <h3 style="margin: 15px 0 10px 0; color: #00ff00;">🎯 Selected Cell</h3>
        <div style="margin-bottom: 15px;">
          <div>Position: <span style="color: #ffaa00;">(${this.state.selectedPosition.x}, ${this.state.selectedPosition.y})</span></div>
          ${this.renderCellInfo(this.state.selectedPosition.x, this.state.selectedPosition.y)}
        </div>
        ` : ''}

        <h3 style="margin: 15px 0 10px 0; color: #00ff00;">⌨️ Hotkeys</h3>
        <div style="font-size: 10px; line-height: 1.4;">
          <div><kbd>F1</kbd> - Toggle Debug Panel</div>
          <div><kbd>F2</kbd> - Add Resources</div>
          <div><kbd>F3</kbd> - Fast Forward Time</div>
          <div><kbd>F4</kbd> - Clear Selected Area</div>
          <div><kbd>F5</kbd> - Save State</div>
          <div><kbd>F6</kbd> - Load State</div>
        </div>
      </div>
    `;
  }

  private renderStateTab(): string {
    return `
      <div class="state-section">
        <h3 style="margin: 0 0 10px 0; color: #00ff00;">📋 Game State</h3>

        <div class="state-controls" style="margin-bottom: 15px;">
          <button onclick="this.closest('.debug-ui').debugUI.exportState()"
                  style="background: #0066cc; color: white; border: none; padding: 5px 10px; margin: 2px; cursor: pointer;">
            📤 Export State
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.importState()"
                  style="background: #cc6600; color: white; border: none; padding: 5px 10px; margin: 2px; cursor: pointer;">
            📥 Import State
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.resetState()"
                  style="background: #cc0000; color: white; border: none; padding: 5px 10px; margin: 2px; cursor: pointer;">
            🔄 Reset Game
          </button>
        </div>

        <h4 style="margin: 10px 0 5px 0; color: #ffaa00;">📊 State Size</h4>
        <div style="font-size: 10px; margin-bottom: 10px;">
          <div>Actions: <span style="color: #ffaa00;">${this.getActionCount()}</span></div>
          <div>Chunks: <span style="color: #ffaa00;">${this.getChunkCount()}</span></div>
          <div>Structures: <span style="color: #ffaa00;">${this.getStructureCount()}</span></div>
        </div>

        <h4 style="margin: 10px 0 5px 0; color: #ffaa00;">🎮 Players</h4>
        <div style="font-size: 10px;">
          ${this.renderPlayerList()}
        </div>
      </div>
    `;
  }

  private renderCheatsTab(): string {
    return `
      <div class="cheats-section">
        <h3 style="margin: 0 0 10px 0; color: #00ff00;">⚡ Testing Cheats</h3>

        <h4 style="margin: 10px 0 5px 0; color: #ffaa00;">💰 Resources</h4>
        <div style="margin-bottom: 15px;">
          <button onclick="this.closest('.debug-ui').debugUI.addResources('credits')"
                  style="background: #006600; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            +1000 Credits
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.addResources('ore')"
                  style="background: #664400; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            +50 Ore
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.addResources('fuel')"
                  style="background: #660066; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            +20 Fuel
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.addResources('power')"
                  style="background: #ffcc00; color: black; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            +100 Power
          </button>
        </div>

        <h4 style="margin: 10px 0 5px 0; color: #ffaa00;">⏱️ Time Control</h4>
        <div style="margin-bottom: 15px;">
          <button onclick="this.closest('.debug-ui').debugUI.skipTime(1)"
                  style="background: #0066cc; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            +1 Hour
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.skipTime(6)"
                  style="background: #0066cc; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            +6 Hours
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.skipTime(24)"
                  style="background: #0066cc; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            +1 Day
          </button>
        </div>

        <h4 style="margin: 10px 0 5px 0; color: #ffaa00;">🏗️ Quick Build</h4>
        <div style="margin-bottom: 15px;">
          ${this.state.selectedPosition ? `
          <div style="font-size: 10px; margin-bottom: 5px;">
            Target: (${this.state.selectedPosition.x}, ${this.state.selectedPosition.y})
          </div>
          <button onclick="this.closest('.debug-ui').debugUI.spawnStructure('MINER_ORE')"
                  style="background: #8B4513; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            Ore Miner
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.spawnStructure('POWER_PLANT')"
                  style="background: #FF4500; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            Power Plant
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.spawnStructure('ZONE_RES')"
                  style="background: #228B22; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            Residential
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.clearArea()"
                  style="background: #cc0000; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            Clear 3x3
          </button>
          ` : '<div style="font-size: 10px; color: #888;">Click on grid to select target</div>'}
        </div>

        <h4 style="margin: 10px 0 5px 0; color: #ffaa00;">🎲 Random Generation</h4>
        <div>
          <button onclick="this.closest('.debug-ui').debugUI.generateRandomCity()"
                  style="background: #663399; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            Generate Random City
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.generateTestScenario()"
                  style="background: #996633; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            Test Scenario
          </button>
        </div>
      </div>
    `;
  }

  private renderHistoryTab(): string {
    return `
      <div class="history-section">
        <h3 style="margin: 0 0 10px 0; color: #00ff00;">📜 Action History</h3>

        <div style="margin-bottom: 10px;">
          <button onclick="this.closest('.debug-ui').debugUI.clearHistory()"
                  style="background: #cc6600; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            Clear History
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.exportHistory()"
                  style="background: #0066cc; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            Export History
          </button>
        </div>

        <div style="font-size: 10px; max-height: 300px; overflow-y: auto;">
          ${this.renderActionHistory()}
        </div>
      </div>
    `;
  }

  private renderPerformanceTab(): string {
    const stats = this.chunkSystem.getStats();

    return `
      <div class="performance-section">
        <h3 style="margin: 0 0 10px 0; color: #00ff00;">⚙️ Performance</h3>

        <h4 style="margin: 10px 0 5px 0; color: #ffaa00;">🧠 Memory</h4>
        <div style="font-size: 10px; margin-bottom: 10px;">
          <div>Chunks: ${stats.loadedChunks} (${(stats.memoryEstimate / 1024).toFixed(1)} KB)</div>
          <div>Cells: ${stats.totalCells}</div>
          <div>Structures: ${stats.totalStructures}</div>
        </div>

        <h4 style="margin: 10px 0 5px 0; color: #ffaa00;">🎯 Optimization</h4>
        <div style="margin-bottom: 10px;">
          <button onclick="this.closest('.debug-ui').debugUI.unloadStaleChunks()"
                  style="background: #cc6600; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            Unload Stale Chunks
          </button>
          <button onclick="this.closest('.debug-ui').debugUI.forceGarbageCollection()"
                  style="background: #666600; color: white; border: none; padding: 4px 8px; margin: 2px; cursor: pointer; font-size: 10px;">
            Force GC
          </button>
        </div>

        <h4 style="margin: 10px 0 5px 0; color: #ffaa00;">📊 Stats</h4>
        <div style="font-size: 10px;">
          <div>Update Frequency: ${this.updateInterval ? '1s' : 'Manual'}</div>
          <div>Auto-update: <button onclick="this.closest('.debug-ui').debugUI.toggleAutoUpdate()"
                                 style="background: #333; color: white; border: none; padding: 2px 4px; cursor: pointer; font-size: 9px;">
            ${this.updateInterval ? 'ON' : 'OFF'}
          </button></div>
        </div>
      </div>
    `;
  }

  // Tab Management
  public setActiveTab(tabId: string): void {
    this.state.activeTab = tabId as any;
    this.render();
  }

  // State Management Actions
  public exportState(): void {
    // This will be implemented with actual state export
    console.log('🔄 Exporting game state...');
    alert('State export functionality will be implemented in main.ts integration');
  }

  public importState(): void {
    console.log('🔄 Importing game state...');
    alert('State import functionality will be implemented in main.ts integration');
  }

  public resetState(): void {
    if (confirm('Reset the entire game state? This cannot be undone.')) {
      console.log('🔄 Resetting game state...');
      this.events.onStateReset?.();
    }
  }

  // Cheat Functions
  public addResources(type: string): void {
    const playerId = 'P_A'; // Default player
    const resources: Record<string, number> = {};

    switch (type) {
      case 'credits':
        resources.CREDITS = 1000;
        break;
      case 'ore':
        resources.ORE = 50;
        break;
      case 'fuel':
        resources.FUEL = 20;
        break;
      case 'power':
        resources.POWER = 100;
        break;
    }

    console.log(`💰 Adding resources to ${playerId}:`, resources);
    this.events.onResourcesAdded?.(playerId, resources);
  }

  public skipTime(hours: number): void {
    console.log(`⏱️ Skipping ${hours} hours...`);
    this.events.onTimeSkipped?.(hours);
  }

  public spawnStructure(type: string): void {
    if (!this.state.selectedPosition) return;

    const { x, y } = this.state.selectedPosition;
    console.log(`🏗️ Spawning ${type} at (${x}, ${y})`);
    this.events.onStructureSpawned?.(x, y, type);
  }

  public clearArea(): void {
    if (!this.state.selectedPosition) return;

    const { x, y } = this.state.selectedPosition;
    console.log(`🧹 Clearing 3x3 area around (${x}, ${y})`);
    this.events.onAreaCleared?.(x, y, 1);
  }

  public generateRandomCity(): void {
    console.log('🎲 Generating random city...');
    // This would generate a random city layout
    alert('Random city generation will be implemented');
  }

  public generateTestScenario(): void {
    console.log('🧪 Generating test scenario...');
    // This would create a specific test scenario
    alert('Test scenario generation will be implemented');
  }

  // Performance Actions
  public unloadStaleChunks(): void {
    console.log('🧹 Unloading stale chunks...');
    this.chunkSystem.unloadStaleChunks(30000); // 30 seconds
    this.render();
  }

  public forceGarbageCollection(): void {
    console.log('🗑️ Forcing garbage collection...');
    if (window.gc) {
      window.gc();
    } else {
      console.warn('Garbage collection not available');
    }
  }

  public toggleAutoUpdate(): void {
    if (this.updateInterval) {
      this.stopAutoUpdate();
    } else {
      this.startAutoUpdate();
    }
    this.render();
  }

  // History Actions
  public clearHistory(): void {
    console.log('📜 Clearing action history...');
    // This will be implemented with actual history clearing
  }

  public exportHistory(): void {
    console.log('📤 Exporting action history...');
    // This will be implemented with actual history export
  }

  // Helper Methods
  private renderCellInfo(x: number, y: number): string {
    const cell = this.chunkSystem.getCell(x, y);
    return `
      <div style="font-size: 10px;">
        <div>Zone: <span style="color: #ffaa00;">${cell.zone}</span></div>
        <div>Level: <span style="color: #ffaa00;">${cell.level}</span></div>
        <div>Owner: <span style="color: #ffaa00;">${cell.ownerId || 'None'}</span></div>
        <div>Base Resource: <span style="color: #ffaa00;">${cell.baseResource || 'None'}</span></div>
      </div>
    `;
  }

  private renderPlayerList(): string {
    // This will be implemented when connected to actual game state
    return `<div>Player list will be shown here</div>`;
  }

  private renderActionHistory(): string {
    // This will be implemented when connected to actual game state
    return `<div>Recent actions will be shown here</div>`;
  }

  private getActionCount(): number {
    // This will be implemented when connected to actual game state
    return 0;
  }

  private getChunkCount(): number {
    return this.chunkSystem.getStats().loadedChunks;
  }

  private getStructureCount(): number {
    return this.chunkSystem.getStats().totalStructures;
  }

  // Lifecycle
  private startAutoUpdate(): void {
    this.updateInterval = window.setInterval(() => {
      this.render();
    }, 1000);
  }

  private stopAutoUpdate(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = undefined;
    }
  }

  public destroy(): void {
    this.stopAutoUpdate();
    if (this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }
}

// Add global keyboard shortcuts
document.addEventListener('DOMContentLoaded', () => {
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey) return; // Don't interfere with system shortcuts

    switch (e.code) {
      case 'F1':
        e.preventDefault();
        // Toggle debug panel - will be implemented in main.ts
        console.log('F1 - Toggle Debug Panel');
        break;
      case 'F2':
        e.preventDefault();
        // Add resources
        console.log('F2 - Add Resources');
        break;
      case 'F3':
        e.preventDefault();
        // Fast forward
        console.log('F3 - Fast Forward Time');
        break;
      case 'F4':
        e.preventDefault();
        // Clear area
        console.log('F4 - Clear Selected Area');
        break;
      case 'F5':
        e.preventDefault();
        // Save state
        console.log('F5 - Save State');
        break;
      case 'F6':
        e.preventDefault();
        // Load state
        console.log('F6 - Load State');
        break;
    }
  });
});