# 🔗 Chain Strategy: Game Documentation
**Last Updated:** December 2, 2025
**Version:** Alpha 0.1.0

## 🎮 Game Overview
Chain Strategy is a complex grid-based simulation game that combines city-building, resource management, and political strategy. Players build structures, manage resource chains, and navigate a dynamic political landscape where ideologies and leader personalities affect the development of their territory.

The game features a procedural infinite world with natural features like highways, rivers, and mountains, and a sophisticated grid valuation system where every cell's value is influenced by its surroundings.

---

## 🕹️ How to Play

### Controls
| Action | Key/Control |
|--------|-------------|
| **Camera Pan** | Right-click + Drag OR Arrow Keys |
| **Camera Zoom** | Mouse Wheel |
| **Select Card** | Left-click on card in hand |
| **Place Structure** | Left-click on grid (with card selected) |
| **Select Unit/Structure** | Left-click on grid entity |
| **Deselect** | Right-click or Esc |
| **Save Game** | `F5` |
| **Load Game** | `F6` |
| **Reset Game** | `Ctrl + R` |

### Objective
Build a thriving civilization by:
1.  **Establishing Resource Chains**: Extract raw materials (Ore, Water, Fuel) and refine them into building materials (Steel, Concrete).
2.  **Developing Zones**: Place Residential, Commercial, and Industrial zones to grow your population and economy.
3.  **Managing Politics**: Appoint leaders, manage ideologies, and maintain public satisfaction.
4.  **Expanding**: Use the infinite grid to expand your territory, connecting districts with roads and highways.

---

## 📜 Game Rules & Mechanics

### 1. Resource System
The game features 14 distinct resources categorized by their function.

| Resource | Icon | Category | Description |
|----------|------|----------|-------------|
| **Credits** | 🪙 | Currency | Universal currency for trade and construction. |
| **Power** | ⚡ | Utility | Essential electricity for all advanced structures. |
| **Water** | 💧 | Basic | Required for life support and industry. |
| **Ore** | ⛏️ | Basic | Raw mineral used for steel production. |
| **Fuel** | ⛽ | Basic | Energy source for power plants and machinery. |
| **Steel** | 🔩 | Refined | Primary construction material. |
| **Concrete** | 🧱 | Refined | Basic building material. |
| **Food** | 🍎 | Utility | Sustenance for population growth. |
| **Population** | 👥 | Political | Human resources for labor and voting. |
| **Influence** | ⭐ | Political | Political power for challenges and decrees. |
| **Propaganda** | 📢 | Political | Media influence for swaying ideologies. |
| **Crystal** | 💎 | Advanced | Rare resource for high-tech applications. |
| **Research** | 🔬 | Advanced | Scientific knowledge for unlocking tech. |
| **Luxury** | 💍 | Advanced | High-end goods for premium happiness. |

### 2. Structures & Zoning
Structures are placed using cards drawn from a deck.

*   **Residential Zones (RES)**: House population. Require Food, Water, Power. Provide Labor.
*   **Commercial Zones (COM)**: Generate Credits. Require Goods, Labor.
*   **Industrial Zones (IND)**: Refine resources. Cause Pollution.
*   **Miners**: Extract raw resources (Ore, Water) from the ground.
*   **Infrastructure**: Power Plants, Roads, Water Plants.
*   **Services**: Schools (Research), Parks (Happiness), Hospitals (Health).

### 3. Grid Valuation System
Every tile on the grid has a dynamic **Land Value** determined by 10 impact factors:
*   🌱 **Environment**: Nature boosts value; pollution lowers it.
*   👥 **Population**: Density attracts commerce but can lower environment.
*   🏭 **Pollution**: Negative impact from industry and traffic.
*   🎓 **Education**: Proximity to schools boosts residential value.
*   🎡 **Recreation**: Parks and entertainment boost happiness.
*   🚌 **Transportation**: Access to roads and highways is crucial for commerce.
*   💼 **Commerce**: Shopping access.
*   👷 **Employment**: Job availability.
*   🏥 **Healthcare**: Hospital access.
*   🛡️ **Safety**: Crime and hazard protection.

**Impact Ranges**:
*   **Immediate**: 1-5 tiles (Strongest impact)
*   **Local**: 6-20 tiles
*   **District**: 21-50 tiles
*   **Regional**: 51-100 tiles

### 4. Political System
The world is divided into **Constituencies**, each governed by a Leader and an Ideology.

#### Ideologies
Ideologies affect how land value is calculated and provide global modifiers.

| Ideology | Focus | Bonuses | Penalties |
|----------|-------|---------|-----------|
| **Capitalist** | Commerce, Jobs | +Growth, +Commerce Value | -Pollution Penalty (Lenient) |
| **Socialist** | Welfare, Equality | +Education/Health Value | +Tax Rate, -Commerce Value |
| **Green** | Environment | +Environment Value | ++Pollution Penalty (Strict) |
| **Libertarian** | Freedom | +Growth (Volatile) | -Stability |
| **Authoritarian** | Order | +Safety Value, +Stability | -Freedom |
| **Technocratic** | Efficiency | +Education/Tech Value | Neutral |

#### Leader Challenges
Players can challenge existing leaders for control of a constituency.
*   **Cost**: Requires Population (Voters), Propaganda, and Influence.
*   **Success**: Depends on committed resources vs. the incumbent's influence and corruption.
*   **Result**: Winning installs your leader, granting bonuses to the region.

### 5. Natural Features
The world is procedurally generated with natural features that impact gameplay.

*   **🛣️ Highway**: Major transportation artery. High transport value, noise/pollution.
*   **🌊 River**: Fresh water source. High environment/recreation value.
*   **🏞️ Lake**: Large water body. Very high environment value.
*   **⛰️ Mountain**: Scenic but obstructs building. High environment value.
*   **🌲 Forest**: Absorbs pollution, boosts environment.
*   **⛏️ Ore Deposit**: Rich mining ground.
*   **🛢️ Oil Field**: Fuel source.
*   **💎 Crystal Vein**: Rare resource deposit.
*   **🌾 Fertile Land**: Ideal for agriculture.

---

## 🛠️ Development Status
*   **Current Focus**: Refining natural feature generation and rendering.
*   **Recent Updates**:
    *   Fixed highway generation to ensure continuous paths.
    *   Implemented comprehensive resource system with 14 types.
    *   Added political ideologies and leader mechanics.
    *   Overhauled UI with glassmorphism design.

---

*Reference for developers and players. Maintained by the Core Engineering Team.*
