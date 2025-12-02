import { Renderer } from './Renderer';
import { GameState } from '../models/types';
import { UIManager } from './UI';
import { Simulation } from '../engine/Simulation';
import { ChunkSystem } from '../engine/ChunkSystem';
import { StateManager } from '../engine/StateManager';
import { DebugUI } from './DebugUI';
import { CARDS_CATALOG } from '../data/cards';
import { screenToGrid } from '../utils/coordinates';
import { WorldGenerator, DEFAULT_WORLD_CONFIG } from '../engine/WorldGenerator';
import { NaturalFeature } from '../engine/NaturalFeatures';

console.log("🚀 Enhanced main.ts loaded with infinite grid support!");

// Initialize new systems
const chunkSystem = new ChunkSystem();
const stateManager = new StateManager(chunkSystem, {
    onStateSaved: (filename, state) => console.log(`💾 State saved to ${filename}`),
    onStateLoaded: (filename, state) => console.log(`📂 State loaded from ${filename}`),
    onStateReset: () => console.log(`🔄 State reset`),
    onError: (error) => console.error(`❌ State management error: ${error}`)
});

// Initialize game state with new systems
const gameState = Simulation.init(chunkSystem, stateManager);
console.log("✅ Game state initialized with infinite grid:", gameState);

// Generate natural world
const worldGenerator = new WorldGenerator(DEFAULT_WORLD_CONFIG);
const naturalFeatures = worldGenerator.generateWorld();
console.log(`🌍 Generated ${naturalFeatures.length} natural features`);

// Store natural features in game state (we'll need to add this to types)
(gameState as any).naturalFeatures = naturalFeatures;

async function main() {
    console.log("🎮 Starting enhanced main function...");
    const canvasElement = document.getElementById('game-canvas') as HTMLCanvasElement;
    if (!canvasElement) throw new Error('Canvas element not found');

    // Initialize renderer with ChunkSystem
    const renderer = new Renderer(canvasElement, chunkSystem);

    // Fix: Handle resizing immediately and on window change to ensure 1:1 coordinate mapping
    renderer.resize();
    window.addEventListener('resize', () => renderer.resize());

    console.log("✅ Enhanced Renderer created with infinite grid support");

    // Initialize UI Manager
    const ui = new UIManager();
    console.log("✅ UI Manager created");

    // Initialize Debug UI
    const uiLayer = document.getElementById('ui-layer')!;
    const debugUI = new DebugUI(uiLayer, chunkSystem, stateManager, {
        onResourcesAdded: (playerId, resources) => {
            const player = gameState.players[playerId];
            if (player) {
                for (const [resource, amount] of Object.entries(resources)) {
                    player.inv[resource] = (player.inv[resource] || 0) + amount;
                    if (resource === 'CREDITS') {
                        player.credits += amount;
                    }
                }
                console.log(`💰 Added resources to ${playerId}:`, resources);
            }
        },
        onStructureSpawned: (x, y, type) => {
            // Spawn structure directly using ChunkSystem (cheat mode)
            console.log(`🏗️ Spawning ${type} at (${x}, ${y}) via cheat`);
            // This would bypass normal card play logic for testing
        },
        onTimeSkipped: (hours) => {
            gameState.epoch += hours;
            for (let i = 0; i < hours; i++) {
                Simulation.hourlyProduction(gameState);
            }
            console.log(`⏱️ Skipped ${hours} hours, now at epoch ${gameState.epoch}`);
        },
        onStateReset: () => {
            // Reset will be handled by state management callbacks
        },
        onAreaCleared: (x, y, radius) => {
            // Remove all structures in area (cheat mode)
            const toRemove = gameState.structures.filter(s => {
                const distance = Math.abs(s.gridCell.x - x) + Math.abs(s.gridCell.y - y);
                return distance <= radius;
            });

            for (const structure of toRemove) {
                const index = gameState.structures.indexOf(structure);
                if (index > -1) {
                    gameState.structures.splice(index, 1);
                }
                chunkSystem.removeStructureFromChunk(structure.gridCell.x, structure.gridCell.y, structure.structureId);
            }
            console.log(`🧹 Cleared ${toRemove.length} structures in area`);
        }
    });
    console.log("✅ Debug UI created");

    await renderer.loadAssets();
    console.log("✅ Assets loaded");

    let selectedCardId: string | null = null;

    // === UI EVENT HANDLERS ===

    let selectedInstanceId: string | null = null;

    ui.onCardSelect = (instanceId, cardId) => {
        selectedInstanceId = instanceId;
        selectedCardId = cardId;
        if (!cardId) {
            renderer.ghostStructure = null;
        }
    };

    ui.onDrawClick = () => {
        console.log("=== DRAW BUTTON CLICKED ===");
        const player = gameState.players['P_A'];

        if (!player) {
            console.error("❌ Player 'P_A' not found in game state!");
            return;
        }

        console.log("Player credits:", player.credits);
        console.log("Draws this hour:", player.acceleratedPaidDrawsThisHour);

        const result = Simulation.drawCard(gameState, 'P_A', stateManager);
        console.log("Draw result:", result);

        if (result.success) {
            console.log("✅ Successfully drawn card:", result.cardId);
            console.log("Updated hand:", player.hand);
            console.log("Credits remaining:", player.credits);
            console.log("Cost was:", result.cost);

            // Update HUD immediately with new state and NEXT draw cost
            const nextCost = Simulation.getDrawCost(gameState, 'P_A');
            ui.updateHUD(gameState, nextCost);
        } else {
            console.log("❌ Failed to draw:", result.message);
            // Even on failure, update HUD to ensure consistency
            const nextCost = Simulation.getDrawCost(gameState, 'P_A');
            ui.updateHUD(gameState, nextCost);
        }
    };

    // === STATE MANAGEMENT HANDLERS ===

    ui.onStateSave = async () => {
        try {
            await stateManager.saveState(gameState);
            console.log("✅ Game state saved successfully");
        } catch (error) {
            console.error("❌ Failed to save state:", error);
        }
    };

    ui.onStateLoad = async () => {
        try {
            const loadedState = await stateManager.loadState();

            // Clear all properties from gameState
            Object.keys(gameState).forEach(key => delete (gameState as any)[key]);

            // Assign loaded state properties
            Object.assign(gameState, loadedState);

            console.log("✅ Game state loaded successfully");
            console.log("Players in state:", Object.keys(gameState.players));

            // Update UI with loaded state
            const player = gameState.players['P_A'];
            if (player) {
                const nextCost = Simulation.getDrawCost(gameState, 'P_A');
                ui.updateHUD(gameState, nextCost);
            }
        } catch (error) {
            console.error("❌ Failed to load state:", error);
            alert("Failed to load state. Make sure a saved state exists.");
        }
    };

    ui.onStateReset = () => {
        const resetState = stateManager.resetState();

        // Clear all properties from gameState
        Object.keys(gameState).forEach(key => delete (gameState as any)[key]);

        // Assign reset state properties
        Object.assign(gameState, resetState);

        console.log("✅ Game state reset");

        // Update UI with reset state
        const player = gameState.players['P_A'];
        if (player) {
            const nextCost = Simulation.getDrawCost(gameState, 'P_A');
            ui.updateHUD(gameState, nextCost);
        }
    };

    ui.onStateExport = async () => {
        try {
            const exportString = await stateManager.exportStateString(gameState);
            navigator.clipboard.writeText(exportString);
            console.log("✅ State exported to clipboard");
        } catch (error) {
            console.error("❌ Failed to export state:", error);
        }
    };

    ui.onStateImport = async () => {
        try {
            const exportString = prompt("Paste the exported state string:");
            if (exportString) {
                const importedState = await stateManager.importStateString(exportString);
                Object.assign(gameState, importedState);
                console.log("✅ State imported successfully");
            }
        } catch (error) {
            console.error("❌ Failed to import state:", error);
            alert("Failed to import state. Make sure the string is valid.");
        }
    };

    // === RENDERER EVENT HANDLERS ===

    renderer.onHover = (x, y) => {
        // Update debug UI with hovered position
        debugUI.setSelectedPosition(x, y);

        if (selectedCardId) {
            // Look up card definition
            const cardDef = gameState.deck.find(d => d.id === selectedCardId);

            // Map card to structure type for ghost
            let type = "";
            if (selectedCardId === "CARD_MINER_ORE") type = "MINER_ORE_L1";
            else if (selectedCardId === "CARD_ZONE_IND") type = "ZONE_IND_L1";
            else if (selectedCardId === "CARD_ZONE_RES") type = "ZONE_RES_L1";
            else if (selectedCardId === "CARD_ZONE_COM") type = "ZONE_COM_L1";

            if (type) {
                renderer.ghostStructure = { x, y, type };
            } else {
                renderer.ghostStructure = null;
            }
        } else {
            renderer.ghostStructure = null;
            const structure = gameState.structures.find(s => s.gridCell.x === x && s.gridCell.y === y);
            ui.showSelection(structure || null);
        }
    };

    // === CLICK HANDLERS (Using new coordinate system) ===

    canvasElement.addEventListener('click', (e) => {
        const rect = canvasElement.getBoundingClientRect();
        const canvasX = e.clientX - rect.left;
        const canvasY = e.clientY - rect.top;

        // Use the renderer's grid conversion for consistency
        const gridPos = renderer.getGridCell(canvasX, canvasY);

        if (selectedCardId && selectedInstanceId) {
            const card = CARDS_CATALOG[selectedCardId];

            // Check if this is an instant-use card (resource cards)
            if (card && card.type === 'RESOURCE') {
                // Play instantly without needing grid placement
                const result = Simulation.tryPlayCard(gameState, 'P_A', selectedInstanceId, { x: 0, y: 0 }, chunkSystem, stateManager);

                if (result.success) {
                    console.log("Resource card used successfully");
                    // Clear selection after successful play
                    selectedCardId = null;
                    selectedInstanceId = null;
                    ui.onCardSelect?.(null, null); // Clear UI selection
                    renderer.ghostStructure = null;

                    // Update HUD
                    const nextCost = Simulation.getDrawCost(gameState, 'P_A');
                    ui.updateHUD(gameState, nextCost);
                } else {
                    console.log("Failed to use resource card:", result.message);
                }
            } else if (gridPos) {
                // Regular placement cards - use actual clicked position
                const result = Simulation.tryPlayCard(gameState, 'P_A', selectedInstanceId, gridPos, chunkSystem, stateManager);

                if (result.success) {
                    console.log(`Card played successfully at (${gridPos.x}, ${gridPos.y})`);
                    // Clear selection after successful play
                    selectedCardId = null;
                    selectedInstanceId = null;
                    ui.selectedCardId = null;
                    renderer.ghostStructure = null;

                    // Update HUD
                    const nextCost = Simulation.getDrawCost(gameState, 'P_A');
                    ui.updateHUD(gameState, nextCost);
                } else {
                    console.log("Failed to play card:", result.message);
                }
            }
        }
    });

    // === KEYBOARD SHORTCUTS ===
    document.addEventListener('keydown', (e) => {
        switch (e.code) {
            case 'F1':
                e.preventDefault();
                debugUI.toggle();
                break;
            case 'F2':
                e.preventDefault();
                debugUI.addResources('credits');
                break;
            case 'F3':
                e.preventDefault();
                debugUI.skipTime(1);
                break;
            case 'F5':
                e.preventDefault();
                ui.onStateSave?.();
                break;
            case 'F6':
                e.preventDefault();
                ui.onStateLoad?.();
                break;
        }
    });

    // === ENHANCED GAME LOOP ===
    let lastTime = 0;
    let hourProgress = 0;

    function loop(timestamp: number) {
        const deltaTime = timestamp - lastTime;

        // Accumulate time
        hourProgress += deltaTime;

        // Simulate 1 hour every 60 seconds (60000ms)
        const HOUR_DURATION = 60000;
        if (hourProgress >= HOUR_DURATION) {
            gameState.epoch += 1;
            hourProgress = 0;

            // Reset draw counter for new hour
            const player = gameState.players['P_A'];
            if (player) {
                player.acceleratedPaidDrawsThisHour = 0;
            }

            // Record hourly production action
            stateManager.recordAction(gameState, {
                epoch: gameState.epoch,
                playerId: 'SYSTEM',
                actionType: 'HOURLY_PRODUCTION',
                data: { epoch: gameState.epoch },
                result: 'SUCCESS'
            });

            Simulation.hourlyProduction(gameState);

            // Unload stale chunks every hour to manage memory
            chunkSystem.unloadStaleChunks();
        }

        lastTime = timestamp;

        // Calculate seconds within current hour for display
        const secondsInHour = (hourProgress / 1000);

        const drawCost = Simulation.getDrawCost(gameState, 'P_A');
        ui.updateHUD(gameState, drawCost, secondsInHour);
        renderer.draw(gameState);

        requestAnimationFrame(loop);
    }

    // Enable auto-save every 2 minutes
    stateManager.enableAutoSave(gameState, 120);

    console.log("✅ All systems integrated and running!");
    console.log("🎮 Controls: F1=Debug, F2=Add Resources, F3=Skip Time, F5=Save, F6=Load");
    requestAnimationFrame(loop);
}

main();
