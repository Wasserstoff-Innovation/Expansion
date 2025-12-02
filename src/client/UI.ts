import { GameState, StructureInstance } from '../models/types';
import { STRUCTURES_CATALOG } from '../data/catalogs';
import { CARDS_CATALOG } from '../data/cards';

export class UIManager {
  private container: HTMLElement;
  private resourcesPanel: HTMLElement;
  private selectionPanel: HTMLElement;
  private handPanel: HTMLElement;
  private statePanel: HTMLElement;

  public onCardSelect?: ((instanceId: string | null, cardId: string | null) => void) | null = null;
  public onDrawClick: (() => void) | null = null;
  public onStateSave: (() => void) | null = null;
  public onStateLoad: (() => void) | null = null;
  public onStateReset: (() => void) | null = null;
  public onStateExport: (() => void) | null = null;
  public onStateImport: (() => void) | null = null;
  public selectedCardId: string | null = null;

  constructor() {
    this.container = document.getElementById('ui-layer')!;
    this.resourcesPanel = this.createPanel('resources-panel', 'top-left');
    this.selectionPanel = this.createPanel('selection-panel', 'bottom-right');
    this.handPanel = this.createPanel('hand-panel', 'bottom-center');
    this.statePanel = this.createPanel('state-panel', 'top-right');

    this.selectionPanel.style.display = 'none';

    // Style Hand Panel specifically
    this.handPanel.style.bottom = '20px';
    this.handPanel.style.left = '50%';
    this.handPanel.style.transform = 'translateX(-50%)';
    this.handPanel.style.display = 'flex';
    this.handPanel.style.flexWrap = 'wrap'; // Allow wrapping
    this.handPanel.style.justifyContent = 'center'; // Center items
    this.handPanel.style.maxWidth = '850px'; // Force ~5 cards per row (140px + gap)
    this.handPanel.style.gap = '15px';
    this.handPanel.style.padding = '10px';
    this.handPanel.style.alignItems = 'flex-end';

    // Initialize state panel
    this.setupStatePanel();
  }

  private createPanel(id: string, position: string): HTMLElement {
    const panel = document.createElement('div');
    panel.id = id;
    panel.className = 'hud-panel';

    panel.style.position = 'absolute';
    panel.style.background = 'rgba(0, 0, 0, 0.8)';
    panel.style.border = '1px solid rgba(255, 255, 255, 0.2)';
    panel.style.borderRadius = '8px';
    panel.style.padding = '10px';
    panel.style.color = 'white';
    panel.style.fontFamily = 'Arial, sans-serif';
    panel.style.fontSize = '14px';

    if (position === 'top-left') {
      panel.style.top = '20px';
      panel.style.left = '20px';
    }
    if (position === 'bottom-right') {
      panel.style.bottom = '20px';
      panel.style.right = '20px';
    }
    if (position === 'top-right') {
      panel.style.top = '20px';
      panel.style.right = '20px';
    }

    this.container.appendChild(panel);
    return panel;
  }

  private setupStatePanel(): void {
    this.statePanel.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 8px; min-width: 180px;">
        <div style="font-weight: bold; text-align: center; color: #00ff00; border-bottom: 1px solid rgba(255,255,255,0.2); padding-bottom: 5px;">
          💾 Game State
        </div>

        <button id="save-state-btn" style="
          background: linear-gradient(135deg, #0066cc, #004499);
          color: white;
          border: none;
          padding: 8px;
          border-radius: 5px;
          cursor: pointer;
          font-size: 12px;
          transition: all 0.3s ease;
        ">📁 Save State</button>

        <button id="load-state-btn" style="
          background: linear-gradient(135deg, #cc6600, #994400);
          color: white;
          border: none;
          padding: 8px;
          border-radius: 5px;
          cursor: pointer;
          font-size: 12px;
          transition: all 0.3s ease;
        ">📂 Load State</button>

        <div style="border-top: 1px solid rgba(255,255,255,0.2); padding-top: 8px;">
          <button id="export-state-btn" style="
            background: linear-gradient(135deg, #009966, #006644);
            color: white;
            border: none;
            padding: 6px;
            border-radius: 5px;
            cursor: pointer;
            font-size: 11px;
            width: 100%;
            margin-bottom: 4px;
          ">📤 Export</button>

          <button id="import-state-btn" style="
            background: linear-gradient(135deg, #996600, #664400);
            color: white;
            border: none;
            padding: 6px;
            border-radius: 5px;
            cursor: pointer;
            font-size: 11px;
            width: 100%;
            margin-bottom: 8px;
          ">📥 Import</button>
        </div>

        <button id="reset-state-btn" style="
          background: linear-gradient(135deg, #cc3300, #992200);
          color: white;
          border: none;
          padding: 8px;
          border-radius: 5px;
          cursor: pointer;
          font-size: 12px;
          transition: all 0.3s ease;
        ">🔄 Reset Game</button>

        <div style="margin-top: 8px; font-size: 10px; opacity: 0.7; text-align: center; line-height: 1.3;">
          <div>💾 Save: F5</div>
          <div>📂 Load: F6</div>
          <div>🔄 Reset: Ctrl+R</div>
        </div>
      </div>
    `;

    // Add event listeners
    this.setupStateButtonEvents();
  }

  private setupStateButtonEvents(): void {
    const saveBtn = document.getElementById('save-state-btn');
    const loadBtn = document.getElementById('load-state-btn');
    const resetBtn = document.getElementById('reset-state-btn');
    const exportBtn = document.getElementById('export-state-btn');
    const importBtn = document.getElementById('import-state-btn');

    // Hover effects
    const addHoverEffect = (btn: HTMLElement, hoverColor: string) => {
      btn.addEventListener('mouseenter', () => {
        btn.style.transform = 'scale(1.05)';
        btn.style.boxShadow = `0 4px 12px ${hoverColor}40`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = 'scale(1)';
        btn.style.boxShadow = 'none';
      });
    };

    if (saveBtn) {
      addHoverEffect(saveBtn, '#0066cc');
      saveBtn.addEventListener('click', () => {
        if (this.onStateSave) {
          this.onStateSave();
          this.showNotification('💾 Game state saved!', '#0066cc');
        }
      });
    }

    if (loadBtn) {
      addHoverEffect(loadBtn, '#cc6600');
      loadBtn.addEventListener('click', () => {
        if (this.onStateLoad) {
          this.onStateLoad();
          this.showNotification('📂 Game state loaded!', '#cc6600');
        }
      });
    }

    if (exportBtn) {
      addHoverEffect(exportBtn, '#009966');
      exportBtn.addEventListener('click', () => {
        if (this.onStateExport) {
          this.onStateExport();
          this.showNotification('📤 State exported to clipboard!', '#009966');
        }
      });
    }

    if (importBtn) {
      addHoverEffect(importBtn, '#996600');
      importBtn.addEventListener('click', () => {
        if (this.onStateImport) {
          this.onStateImport();
          this.showNotification('📥 State imported!', '#996600');
        }
      });
    }

    if (resetBtn) {
      addHoverEffect(resetBtn, '#cc3300');
      resetBtn.addEventListener('click', () => {
        if (confirm('⚠️ Reset the entire game? This cannot be undone!')) {
          if (this.onStateReset) {
            this.onStateReset();
            this.showNotification('🔄 Game reset!', '#cc3300');
          }
        }
      });
    }
  }

  private showNotification(message: string, color: string): void {
    // Create notification element
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
      position: fixed;
      top: 50px;
      right: 50%;
      transform: translateX(50%);
      background: linear-gradient(135deg, ${color}, ${color}88);
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      font-weight: bold;
      font-size: 14px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 10000;
      animation: slideInDown 0.3s ease-out;
    `;

    // Add to DOM
    document.body.appendChild(notification);

    // Remove after 3 seconds
    setTimeout(() => {
      notification.style.animation = 'slideOutUp 0.3s ease-in';
      setTimeout(() => {
        if (document.body.contains(notification)) {
          document.body.removeChild(notification);
        }
      }, 300);
    }, 3000);
  }

  private lastHandState: string = '';
  private lastDrawCost: number = -1;

  updateHUD(gameState: GameState, drawCost: number = 0, secondsInHour: number = 0) {
    const player = gameState.players['P_A'];
    if (!player) return;

    const minutes = Math.floor(gameState.epoch);
    const seconds = Math.floor(secondsInHour);
    const timeDisplay = `${minutes}:${seconds.toString().padStart(2, '0')}`;

    // Import resource catalog (we'll need to add this import at the top)
    const RESOURCE_CATALOG = {
      CREDITS: { icon: '🪙', name: 'Credits', color: '#FFC107', priority: 1 },
      POWER: { icon: '⚡', name: 'Power', color: '#FFD700', priority: 2 },
      WATER: { icon: '💧', name: 'Water', color: '#4A90E2', priority: 3 },
      ORE: { icon: '⛏️', name: 'Ore', color: '#8B7355', priority: 4 },
      FUEL: { icon: '⛽', name: 'Fuel', color: '#FF6B35', priority: 5 },
      STEEL: { icon: '🔩', name: 'Steel', color: '#A8A8A8', priority: 6 },
      CONCRETE: { icon: '🧱', name: 'Concrete', color: '#9E9E9E', priority: 7 },
      FOOD: { icon: '🍎', name: 'Food', color: '#7CB342', priority: 8 },
      HUMAN_RESOURCE: { icon: '👥', name: 'Population', color: '#E91E63', priority: 9 },
      INFLUENCE: { icon: '⭐', name: 'Influence', color: '#673AB7', priority: 10 },
      PROPAGANDA: { icon: '📢', name: 'Propaganda', color: '#9C27B0', priority: 11 },
      CRYSTAL: { icon: '💎', name: 'Crystal', color: '#00BCD4', priority: 12 },
      RESEARCH: { icon: '🔬', name: 'Research', color: '#3F51B5', priority: 13 },
      LUXURY: { icon: '💍', name: 'Luxury', color: '#FF9800', priority: 14 },
    };

    // Get all resources sorted by priority
    const allResources = Object.keys(RESOURCE_CATALOG).sort((a, b) =>
      RESOURCE_CATALOG[a as keyof typeof RESOURCE_CATALOG].priority -
      RESOURCE_CATALOG[b as keyof typeof RESOURCE_CATALOG].priority
    );

    // Build resource rows (show top 8 critical resources)
    const criticalResources = allResources.slice(0, 8);
    const resourceRows = criticalResources.map(resId => {
      const def = RESOURCE_CATALOG[resId as keyof typeof RESOURCE_CATALOG];
      const amount = resId === 'CREDITS' ? player.credits : (player.inv[resId] || 0);
      const production = player.productionRates?.[resId] || 0;
      const consumption = player.consumptionRates?.[resId] || 0;
      const netFlow = production - consumption;

      // Color coding based on net flow
      let statusColor = '#888';
      let statusIcon = '●';
      if (netFlow > 0) {
        statusColor = '#4ade80'; // Green
        statusIcon = '▲';
      } else if (netFlow < 0) {
        statusColor = '#f87171'; // Red
        statusIcon = '▼';
      }

      return `
        <div style="display: grid; grid-template-columns: 30px 1fr 80px 60px; gap: 8px; align-items: center; padding: 4px 8px; background: rgba(255,255,255,0.03); border-radius: 4px; margin-bottom: 2px;">
          <div style="font-size: 1.2em;">${def.icon}</div>
          <div style="font-size: 0.85em; font-weight: 500; color: ${def.color};">${def.name}</div>
          <div style="font-size: 0.9em; font-weight: 600; text-align: right;">${Math.floor(amount)}</div>
          <div style="font-size: 0.75em; color: ${statusColor}; text-align: right; font-weight: 600;">
            ${statusIcon} ${netFlow > 0 ? '+' : ''}${Math.floor(netFlow)}/h
          </div>
        </div>
      `;
    }).join('');

    this.resourcesPanel.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 8px; min-width: 320px; max-width: 380px;">
        <!-- Header -->
        <div style="display: flex; align-items: center; justify-content: space-between; padding-bottom: 8px; border-bottom: 2px solid rgba(0, 217, 255, 0.3);">
          <div style="font-size: 1.1em; font-weight: 700; background: linear-gradient(135deg, #00d9ff, #ff6b9d); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
            Player A
          </div>
          <div style="background: rgba(255, 255, 255, 0.05); padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(255, 255, 255, 0.1); font-size: 0.9em; font-weight: 600;">
            ⏱️ ${timeDisplay}
          </div>
        </div>
        
        <!-- Resource Table -->
        <div style="display: flex; flex-direction: column; gap: 1px;">
          <div style="display: grid; grid-template-columns: 30px 1fr 80px 60px; gap: 8px; padding: 4px 8px; font-size: 0.75em; font-weight: 600; color: rgba(255,255,255,0.5); text-transform: uppercase; letter-spacing: 0.5px;">
            <div></div>
            <div>Resource</div>
            <div style="text-align: right;">Amount</div>
            <div style="text-align: right;">Flow</div>
          </div>
          ${resourceRows}
        </div>
        
        <!-- Expand button for all resources -->
        <button id="expand-resources-btn" style="
          background: linear-gradient(135deg, rgba(0, 217, 255, 0.2), rgba(0, 217, 255, 0.1));
          border: 1px solid rgba(0, 217, 255, 0.3);
          color: rgba(0, 217, 255, 1);
          padding: 6px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 0.8em;
          font-weight: 600;
          transition: all 0.2s ease;
        ">
          📊 View All Resources (${allResources.length})
        </button>
      </div>
    `;

    // Add expand button functionality
    const expandBtn = document.getElementById('expand-resources-btn');
    if (expandBtn) {
      expandBtn.addEventListener('mouseenter', () => {
        expandBtn.style.background = 'linear-gradient(135deg, rgba(0, 217, 255, 0.3), rgba(0, 217, 255, 0.15))';
        expandBtn.style.transform = 'scale(1.02)';
      });
      expandBtn.addEventListener('mouseleave', () => {
        expandBtn.style.background = 'linear-gradient(135deg, rgba(0, 217, 255, 0.2), rgba(0, 217, 255, 0.1))';
        expandBtn.style.transform = 'scale(1)';
      });
      expandBtn.addEventListener('click', () => {
        this.showAllResourcesModal(player, RESOURCE_CATALOG, allResources);
      });
    }

    // Re-render hand if hand changed OR draw cost changed
    const handState = JSON.stringify(player.hand);
    if (handState !== this.lastHandState || drawCost !== this.lastDrawCost) {
      this.renderHand(player.hand, drawCost);
      this.lastHandState = handState;
      this.lastDrawCost = drawCost;
    }
  }

  private showAllResourcesModal(player: any, RESOURCE_CATALOG: any, allResources: string[]): void {
    // Create modal overlay
    const modal = document.createElement('div');
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100%';
    modal.style.height = '100%';
    modal.style.background = 'rgba(0, 0, 0, 0.8)';
    modal.style.display = 'flex';
    modal.style.alignItems = 'center';
    modal.style.justifyContent = 'center';
    modal.style.zIndex = '10000';

    // Build all resource rows
    const allResourceRows = allResources.map(resId => {
      const def = RESOURCE_CATALOG[resId as keyof typeof RESOURCE_CATALOG];
      const amount = resId === 'CREDITS' ? player.credits : (player.inv[resId] || 0);
      const production = player.productionRates?.[resId] || 0;
      const consumption = player.consumptionRates?.[resId] || 0;
      const netFlow = production - consumption;

      let statusColor = '#888';
      let statusIcon = '●';
      if (netFlow > 0) {
        statusColor = '#4ade80';
        statusIcon = '▲';
      } else if (netFlow < 0) {
        statusColor = '#f87171';
        statusIcon = '▼';
      }

      return `
        <div style="display: grid; grid-template-columns: 40px 140px 100px 80px 80px; gap: 12px; align-items: center; padding: 8px 12px; background: rgba(255,255,255,0.03); border-radius: 6px; margin-bottom: 4px;">
          <div style="font-size: 1.5em;">${def.icon}</div>
          <div style="font-size: 0.95em; font-weight: 600; color: ${def.color};">${def.name}</div>
          <div style="font-size: 1em; font-weight: 700; text-align: right;">${Math.floor(amount)}</div>
          <div style="font-size: 0.85em; color: #4ade80; text-align: right;">+${Math.floor(production)}/h</div>
          <div style="font-size: 0.85em; color: #f87171; text-align: right;">-${Math.floor(consumption)}/h</div>
        </div>
      `;
    }).join('');

    modal.innerHTML = `
      <div style="
        background: linear-gradient(135deg, rgba(20, 20, 30, 0.98), rgba(10, 10, 20, 0.98));
        border: 2px solid rgba(0, 217, 255, 0.4);
        border-radius: 12px;
        padding: 24px;
        max-width: 600px;
        max-height: 80vh;
        overflow-y: auto;
        box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
      ">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 12px; border-bottom: 2px solid rgba(0, 217, 255, 0.3);">
          <h2 style="margin: 0; font-size: 1.5em; background: linear-gradient(135deg, #00d9ff, #ff6b9d); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;">
            📊 All Resources
          </h2>
          <button id="close-modal-btn" style="
            background: rgba(255, 255, 255, 0.1);
            border: 1px solid rgba(255, 255, 255, 0.2);
            color: white;
            padding: 8px 16px;
            border-radius: 6px;
            cursor: pointer;
            font-weight: 600;
          ">✕ Close</button>
        </div>
        
        <div style="display: grid; grid-template-columns: 40px 140px 100px 80px 80px; gap: 12px; padding: 8px 12px; font-size: 0.8em; font-weight: 700; color: rgba(255,255,255,0.5); text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
          <div></div>
          <div>Resource</div>
          <div style="text-align: right;">Stock</div>
          <div style="text-align: right;">Production</div>
          <div style="text-align: right;">Consumption</div>
        </div>
        
        ${allResourceRows}
      </div>
    `;

    document.body.appendChild(modal);

    // Close modal on click
    modal.addEventListener('click', (e) => {
      if (e.target === modal || (e.target as HTMLElement).id === 'close-modal-btn') {
        document.body.removeChild(modal);
      }
    });


    // Re-render hand if hand changed OR draw cost changed
    const handState = JSON.stringify(player.hand);
    if (handState !== this.lastHandState || drawCost !== this.lastDrawCost) {
      this.renderHand(player.hand, drawCost);
      this.lastHandState = handState;
      this.lastDrawCost = drawCost;
    }
  }

  private renderHand(hand: { instanceId: string, cardId: string }[], drawCost: number) {
    this.handPanel.innerHTML = '';

    // Create minimal container - NO BACKGROUND
    const container = document.createElement('div');
    container.style.position = 'relative';
    container.style.width = '100%';
    container.style.height = '100px'; // Just enough for the draw button
    container.style.pointerEvents = 'none';
    container.style.background = 'transparent'; // Ensure no background

    // Draw button in center (semi-circle style) - LESS TRANSPARENT
    const drawBtn = document.createElement('div');
    drawBtn.style.position = 'absolute';
    drawBtn.style.bottom = '0';
    drawBtn.style.left = '50%';
    drawBtn.style.transform = 'translateX(-50%)';
    drawBtn.style.width = '160px';
    drawBtn.style.height = '80px';
    drawBtn.style.background = 'linear-gradient(180deg, rgba(0, 217, 255, 0.5) 0%, rgba(0, 150, 200, 0.4) 100%)'; // More opaque
    drawBtn.style.borderRadius = '160px 160px 0 0';
    drawBtn.style.border = '3px solid rgba(0, 217, 255, 0.8)'; // More visible border
    drawBtn.style.borderBottom = 'none';
    drawBtn.style.display = 'flex';
    drawBtn.style.flexDirection = 'column';
    drawBtn.style.alignItems = 'center';
    drawBtn.style.justifyContent = 'center';
    drawBtn.style.cursor = 'pointer';
    drawBtn.style.transition = 'all 0.3s ease';
    drawBtn.style.boxShadow = '0 -5px 20px rgba(0, 217, 255, 0.3)';
    drawBtn.style.zIndex = '100';
    drawBtn.style.pointerEvents = 'auto';
    drawBtn.style.overflow = 'hidden';

    drawBtn.innerHTML = `
      <div style="font-size: 1.8em; margin-bottom: 2px; filter: drop-shadow(0 2px 8px rgba(0, 217, 255, 0.8));">🃏</div>
      <div style="font-size: 0.75em; font-weight: 700; text-shadow: 0 2px 8px rgba(0, 217, 255, 0.8); letter-spacing: 0.5px;">DRAW CARD</div>
      <div style="font-size: 1em; font-weight: 700; margin-top: 2px; color: ${drawCost === 0 ? '#4ade80' : '#fbbf24'};">
        ${drawCost === 0 ? '✨ FREE' : '🪙 ' + drawCost}
      </div>
    `;

    drawBtn.onmouseenter = () => {
      drawBtn.style.transform = 'translateX(-50%) scale(1.05)';
      drawBtn.style.boxShadow = '0 -8px 30px rgba(0, 217, 255, 0.5)';
    };

    drawBtn.onmouseleave = () => {
      drawBtn.style.transform = 'translateX(-50%) scale(1)';
      drawBtn.style.boxShadow = '0 -5px 20px rgba(0, 217, 255, 0.3)';
    };

    drawBtn.onclick = (e) => {
      e.stopPropagation();
      if (this.onDrawClick) {
        drawBtn.style.transform = 'translateX(-50%) scale(0.95)';
        setTimeout(() => {
          drawBtn.style.transform = 'translateX(-50%) scale(1)';
        }, 100);
        this.onDrawClick();
      }
    };

    container.appendChild(drawBtn);

    // Arrange cards fanning from a single pivot point
    const cardCount = hand.length;
    if (cardCount > 0) {
      const maxAngle = 80; // Total spread angle (wider)
      const angleStep = cardCount > 1 ? maxAngle / (cardCount - 1) : 0;
      const startAngle = -maxAngle / 2; // Start from left

      hand.forEach((cardInstance, index) => {
        const card = CARDS_CATALOG[cardInstance.cardId];
        if (!card) return;

        // Calculate rotation angle for this card
        const rotationAngle = startAngle + (angleStep * index);

        const cardEl = this.createCardElement(card, cardInstance.instanceId);

        // Position all cards at the same pivot point (bottom center)
        // Then rotate each one around that point
        cardEl.style.position = 'absolute';
        cardEl.style.left = '50%';
        cardEl.style.bottom = '40px'; // Raised higher
        cardEl.style.transform = `translateX(-50%) rotate(${rotationAngle}deg)`;
        cardEl.style.transformOrigin = 'center bottom'; // Rotate around bottom center
        cardEl.style.pointerEvents = 'auto';

        // Z-index: left-to-right stacking, selected on top
        const isSelected = this.selectedCardId === cardInstance.instanceId;
        cardEl.style.zIndex = String(isSelected ? 200 : 50 + index);

        container.appendChild(cardEl);
      });
    }

    this.handPanel.appendChild(container);
  }

  private createCardElement(card: any, instanceId: string): HTMLElement {
    const cardEl = document.createElement('div');
    const isSelected = this.selectedCardId === instanceId;

    // Base styles
    cardEl.style.position = 'relative';
    cardEl.style.width = '140px';
    cardEl.style.height = '200px';
    cardEl.style.borderRadius = '12px';
    cardEl.style.cursor = 'pointer';
    cardEl.style.transition = 'all 0.2s ease';
    cardEl.style.margin = '0'; // Remove margin to prevent stacking
    cardEl.style.flexShrink = '0';
    cardEl.style.userSelect = 'none';

    // Selection styles
    if (isSelected) {
      cardEl.style.boxShadow = `0 0 20px rgba(0, 217, 255, 0.8), 0 10px 20px rgba(0,0,0,0.5)`;
      cardEl.style.border = `2px solid rgba(0, 217, 255, 1)`;
      cardEl.style.filter = 'brightness(1.2)';
    } else {
      cardEl.style.boxShadow = '0 4px 8px rgba(0,0,0,0.3)';
      cardEl.style.border = '1px solid rgba(255,255,255,0.1)';
      cardEl.style.filter = 'brightness(1)';
    }

    cardEl.innerHTML = `
      <div style="height: 100%; width: 100%; background: linear-gradient(180deg, rgba(20, 20, 30, 0.95) 0%, rgba(10, 10, 20, 0.98) 100%); border-radius: 10px; overflow: hidden; display: flex; flex-direction: column;">
        <!-- Header -->
        <div style="padding: 8px; background: rgba(0, 217, 255, 0.2); border-bottom: 1px solid rgba(0, 217, 255, 0.3); display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 0.7em; font-weight: 700; color: rgba(0, 217, 255, 1); text-transform: uppercase; letter-spacing: 1px;">${card.type}</span>
            ${card.rarity === 'LEGENDARY' ? '✨' : ''}
        </div>
        
        <!-- Image/Icon Placeholder -->
        <div style="height: 80px; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.2); margin: 4px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.05);">
             <div style="font-size: 3em; filter: drop-shadow(0 0 10px rgba(0, 217, 255, 0.5));">
                ${this.getCardIcon(card.cardId)}
             </div>
        </div>

        <!-- Content -->
        <div style="padding: 8px; flex: 1; display: flex; flex-direction: column;">
            <div style="font-weight: 700; font-size: 0.9em; margin-bottom: 4px; color: #fff;">${card.name}</div>
            <div style="font-size: 0.7em; color: #aaa; line-height: 1.3; flex: 1;">
                ${this.getCardDescription(card)}
            </div>
        </div>

        <!-- Footer / Cost -->
        <div style="padding: 8px; background: rgba(0,0,0,0.3); border-top: 1px solid rgba(255,255,255,0.05); display: flex; justify-content: center; gap: 8px; flex-wrap: wrap;">
            ${this.renderCost(card.placement?.requiresResources)}
        </div>
      </div>
    `;

    // Remove hover animations - just change cursor
    cardEl.onmouseenter = () => {
      if (!isSelected) {
        cardEl.style.filter = 'brightness(1.1)';
      }
    };

    cardEl.onmouseleave = () => {
      if (!isSelected) {
        cardEl.style.filter = 'brightness(1)';
      }
    };

    cardEl.onclick = (e) => {
      e.stopPropagation();
      if (this.selectedCardId === instanceId) {
        this.selectedCardId = null;
        this.onCardSelect?.(null, null);
      } else {
        this.selectedCardId = instanceId;
        this.onCardSelect?.(instanceId, card.cardId);
      }
      this.lastHandState = ''; // Force hand re-render
    };

    return cardEl;
  }

  private getResourceEmoji(resource: string): string {
    const emojis: Record<string, string> = {
      'ORE': '⛏️',
      'FUEL': '⛽',
      'WATER': '💧',
      'POWER': '⚡',
      'HR': '👷',
      'CRYSTAL': '💎',
      'CREDITS': '🪙'
    };
    return emojis[resource] || '📦';
  }

  private getCardEffect(card: any): string {
    if (card.effects && card.effects.length > 0) {
      const effect = card.effects[0];
      if (effect.op === 'PLACE_STRUCTURE') {
        return `Place ${effect.type}`;
      } else if (effect.op === 'ADD_RESOURCE') {
        return `+${effect.amount} ${effect.type}`;
      } else if (effect.op === 'DESTROY_STRUCTURE') {
        return `Destroy structure`;
      } else if (effect.op === 'ADD_EFFECT') {
        return `Add ${effect.type} for ${effect.duration}h`;
      }
    }
    return 'No effect';
  }

  private getCardIcon(cardId: string): string {
    const icons: Record<string, string> = {
      'CARD_MINER_ORE': '⛏️',
      'CARD_MINER_WATER': '💧',
      'CARD_POWER_PLANT': '⚡',
      'CARD_ENERGY_DAM': '🏞️',
      'CARD_ENERGY_WIND': '🌬️',
      'CARD_ENERGY_SOLAR': '☀️',
      'CARD_WATER_PLANT': '💦',
      'CARD_PARK': '🌳',
      'CARD_SCHOOL': '🎓',
      'CARD_HOSPITAL': '🏥',
      'CARD_REFINERY': '🏭',
      'CARD_WAREHOUSE': '📦',
      'CARD_ZONE_RES': '🏘️',
      'CARD_ZONE_COM': '🏢',
      'CARD_ZONE_IND': '🏭',
      'CARD_FUEL_PACK': '⛽',
      'CARD_CRYSTAL_FIND': '💎',
      'CARD_EMP_BLAST': '💥',
      'CARD_WEATHER_SHIELD': '🛡️',
      'CARD_ROAD_SEG': '🛣️'
    };
    return icons[cardId] || '🃏';
  }

  private getCardDescription(card: any): string {
    // Generate a simple description based on card effects
    if (card.effects && card.effects.length > 0) {
      const effect = card.effects[0];
      if (effect.type === 'INCOME') {
        return `Generates resources over time`;
      } else if (effect.type === 'INSTANT') {
        return `Immediate effect`;
      }
    }
    if (card.placement) {
      return `Place on grid`;
    }
    return card.name || 'Card';
  }

  private renderCost(resources?: Record<string, number>): string {
    if (!resources || Object.keys(resources).length === 0) {
      return '<span style="color: #4ade80;">✨ Free</span>';
    }
    return Object.entries(resources)
      .map(([res, amt]) => `<span style="font-size: 0.9em;">${this.getResourceEmoji(res)} ${amt}</span>`)
      .join(' ');
  }

  showSelection(structure: StructureInstance | null) {
    if (!structure) {
      this.selectionPanel.style.display = 'none';
      return;
    }

    this.selectionPanel.style.display = 'block';
    const catalog = STRUCTURES_CATALOG[structure.catalogType];

    this.selectionPanel.innerHTML = `
      <div style="padding: 10px;">
        <div style="font-weight: bold; margin-bottom: 5px;">${structure.catalogType}</div>
        <div style="font-size: 0.9em; opacity: 0.8;">Owner: ${structure.ownerId}</div>
        <div style="font-size: 0.9em; opacity: 0.8;">Level: ${structure.level}</div>
        ${Object.entries(structure.stock).map(([res, amt]) =>
      `<div style="font-size: 0.85em;">${res}: ${Math.floor(amt as number)}</div>`
    ).join('')}
      </div>
    `;
  }
}
