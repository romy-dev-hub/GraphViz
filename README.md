# Graph Algorithm Visualizer

A modern, interactive web application designed to help students visualize and understand complex graph algorithms. Built with vanilla JavaScript, HTML5, and CSS3, focusing on step-by-step learning and intuitive design.

![Banner](images/banner.gif)

## 🚀 Features

-   **Interactive Graph Editor**:
    -   Click to add nodes.
    -   Drag between nodes to create edges.
    -   Edit edge weights and toggle direction.
    -   Import/Export graph data (JSON).
-   **Step-by-Step Visualization**:
    -   Watch algorithms execute in real-time.
    -   See detailed formula breakdowns and calculations.
    -   Visual highlighting of current nodes, edges, and paths.
-   **Seven Core Algorithms**:
    -   **Shortest Path**:
        -   **Bellman (DAG)**: Optimized for Directed Acyclic Graphs.
        -   **Dijkstra**: The standard for non-negative weights.
        -   **Bellman-Ford**: Handles negative weights and detects cycles.
    -   **Minimum Spanning Tree (MST)**:
        -   **Kruskal's**: Union-Find implementation.
        -   **Prim's**: Greedy node-based approach.
    -   **Scheduling**:
        -   **PERT/CPM**: Critical Path Method for project scheduling.
    -   **Network Flow**:
        -   **Ford-Fulkerson**: Max flow min-cut using augmenting paths (Edmonds-Karp).
-   **Responsive Design**:
    -   Fully optimized for desktop and mobile devices.
    -   Touch-friendly controls and custom mobile navigation.
-   **Educational Tools**:
    -   Distance tables updated dynamically.
    -   Formula reference for each algorithm step.

## 🛠️ Tech Stack

-   **Frontend**: HTML5, CSS3 (Custom Design System)
-   **Logic**: JavaScript (ES6+)
-   **Graphics**: HTML5 Canvas API
-   **Styling**: Glassmorphism, CSS Variables, Flexbox/Grid
-   **No external frameworks or libraries** - Pure Vanilla JS.

## 📦 Getting Started

Since this is a static web application, no build process or server installation is required.

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/romy-dev-hub/algorithm-visualizer.git
    ```
2.  **Open the application**:
    -   Simply double-click `index.html` to open it in your web browser.
    -   Or use a local development server (e.g., Live Server) for the best experience.

## 📂 Project Structure

```
algorithm-visualizer/
├── index.html              # Landing page
├── algorithms.html         # Algorithm selection hub
├── visualizer.html         # Main editor and visualization interface
├── about.html              # Creator profile and credits
├── css/
│   └── styles.css          # Global styles and responsive design
├── js/
│   ├── main.js             # Navigation and UI logic
│   ├── graph.js            # Graph data structure & canvas logic
│   ├── dijkstra.js         # Algorithm implementation
│   ├── bellman.js          # Algorithm implementation
│   ├── bellman-ford.js     # Algorithm implementation
│   ├── kruskal.js          # Algorithm implementation
│   ├── prim.js             # Algorithm implementation
│   ├── pert.js             # Algorithm implementation
│   └── ford-fulkerson.js   # Algorithm implementation
└── images/                 # Assets (favicon, banner, profile)
```

## 🎮 How to Use

1.  **Select an Algorithm**: Choose from the list on the Algorithms page.
2.  **Draw Your Graph**:
    -   **Add Node**: Click anywhere on the canvas.
    -   **Add Edge**: Drag from one node to another.
    -   **Edit Weight**: Enter weight in the popup modal.
    -   **Move Node**: Drag existing nodes to rearrange.
    -   **Delete**: Right-click a node or edge.
3.  **Run**: Press the **Play** button or Spacebar.
4.  **Control**:
    -   Use **Step Forward** to proceed one step at a time.
    -   Adjust **Speed** using the slider.
    -   **Reset** to clear the execution state.

## 👤 Credits

**Creator**: [Xiao](https://github.com/romy-dev-hub)  
**Based on Course Material by**: Mohand Cherif BOUKALA (USTHB)

Built with ❤️ for students.
