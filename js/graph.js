/**
 * Graph Data Structure and Canvas Editor
 * Handles node/edge creation, drawing, and interaction
 */

class Node {
    constructor(id, x, y) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.label = `x${id}`;
        this.radius = 25;
        this.state = 'default'; // default, start, current, visited, path
        this.distance = Infinity;
        this.predecessor = null;
        this.level = -1; // For Bellman algorithm
    }
}

class Edge {
    constructor(source, target, weight = 1, directed = true) {
        this.source = source;
        this.target = target;
        this.weight = weight;
        this.directed = directed;
        this.state = 'default'; // default, highlight, path, relaxed
    }

    getKey() {
        return `${this.source.id}-${this.target.id}`;
    }
}

class Graph {
    constructor() {
        this.nodes = [];
        this.edges = [];
        this.nodeIdCounter = 0;
        this.directed = true;
    }

    addNode(x, y) {
        const node = new Node(this.nodeIdCounter++, x, y);
        this.nodes.push(node);
        return node;
    }

    removeNode(node) {
        // Remove all edges connected to this node
        this.edges = this.edges.filter(e => e.source !== node && e.target !== node);
        this.nodes = this.nodes.filter(n => n !== node);
    }

    addEdge(source, target, weight = 1) {
        // Check if edge already exists
        const existing = this.edges.find(e =>
            e.source === source && e.target === target
        );
        if (existing) {
            existing.weight = weight;
            return existing;
        }

        const edge = new Edge(source, target, weight, this.directed);
        this.edges.push(edge);
        return edge;
    }

    removeEdge(edge) {
        this.edges = this.edges.filter(e => e !== edge);
    }

    getEdge(source, target) {
        return this.edges.find(e => e.source === source && e.target === target);
    }

    // Get predecessors (incoming edges)
    getPredecessors(node) {
        return this.edges
            .filter(e => e.target === node)
            .map(e => ({ node: e.source, edge: e }));
    }

    // Get successors (outgoing edges)
    getSuccessors(node) {
        return this.edges
            .filter(e => e.source === node)
            .map(e => ({ node: e.target, edge: e }));
    }

    // Check if graph is a DAG using DFS
    isDAG() {
        const WHITE = 0, GRAY = 1, BLACK = 2;
        const color = new Map();
        this.nodes.forEach(n => color.set(n, WHITE));

        const dfs = (node) => {
            color.set(node, GRAY);
            for (const { node: successor } of this.getSuccessors(node)) {
                if (color.get(successor) === GRAY) return false; // Back edge found
                if (color.get(successor) === WHITE && !dfs(successor)) return false;
            }
            color.set(node, BLACK);
            return true;
        };

        for (const node of this.nodes) {
            if (color.get(node) === WHITE && !dfs(node)) return false;
        }
        return true;
    }

    // Get topological order for DAG
    getTopologicalOrder() {
        const inDegree = new Map();
        const order = [];
        const queue = [];

        this.nodes.forEach(n => inDegree.set(n, 0));
        this.edges.forEach(e => inDegree.set(e.target, inDegree.get(e.target) + 1));

        this.nodes.forEach(n => {
            if (inDegree.get(n) === 0) queue.push(n);
        });

        while (queue.length > 0) {
            const node = queue.shift();
            order.push(node);
            for (const { node: successor } of this.getSuccessors(node)) {
                inDegree.set(successor, inDegree.get(successor) - 1);
                if (inDegree.get(successor) === 0) queue.push(successor);
            }
        }

        return order.length === this.nodes.length ? order : null;
    }

    // Compute level partitioning for Bellman algorithm
    computeLevels() {
        const order = this.getTopologicalOrder();
        if (!order) return false;

        const levels = new Map();

        order.forEach(node => {
            const predecessors = this.getPredecessors(node);
            if (predecessors.length === 0) {
                node.level = 0;
            } else {
                node.level = Math.max(...predecessors.map(p => p.node.level)) + 1;
            }

            if (!levels.has(node.level)) levels.set(node.level, []);
            levels.get(node.level).push(node);
        });

        return levels;
    }

    clear() {
        this.nodes = [];
        this.edges = [];
        this.nodeIdCounter = 0;
    }

    reset() {
        this.nodes.forEach(n => {
            n.state = 'default';
            n.distance = Infinity;
            n.predecessor = null;
        });
        this.edges.forEach(e => {
            e.state = 'default';
        });
    }
}

class GraphVisualizer {
    constructor(canvasId, algorithm = 'bellman') {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.graph = new Graph();
        this.algorithm = algorithm;

        // Interaction state
        this.selectedNode = null;
        this.dragNode = null;
        this.edgeStart = null;
        this.hoveredNode = null;
        this.hoveredEdge = null;

        // Animation state
        this.isRunning = false;
        this.isPaused = false;
        this.animationSpeed = 1000;
        this.steps = [];
        this.currentStep = 0;

        // Bind methods
        this.init();
    }

    init() {
        this.resizeCanvas();
        this.setupEventListeners();
        this.setupControls();
        this.updateAlgorithmInfo();
        this.render();

        window.addEventListener('resize', () => this.resizeCanvas());
    }

    resizeCanvas() {
        // Don't resize during algorithm execution to prevent graph jumping
        if (this.isRunning) return;

        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();

        // Set canvas to container size
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;

        // Store dimensions for reference
        this.canvasWidth = rect.width;
        this.canvasHeight = rect.height;

        this.render();
    }

    setupEventListeners() {
        this.canvas.addEventListener('click', (e) => this.handleClick(e));
        this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
        this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
        this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
        this.canvas.addEventListener('contextmenu', (e) => this.handleRightClick(e));
        this.canvas.addEventListener('dblclick', (e) => this.handleDoubleClick(e));
    }

    setupControls() {
        // Run button
        document.getElementById('btn-run')?.addEventListener('click', () => this.run());

        // Step button
        document.getElementById('btn-step')?.addEventListener('click', () => this.step());

        // Pause button
        document.getElementById('btn-pause')?.addEventListener('click', () => this.togglePause());

        // Reset button
        document.getElementById('btn-reset')?.addEventListener('click', () => this.reset());

        // Clear button
        document.getElementById('btn-clear')?.addEventListener('click', () => this.clearGraph());

        // Sample graph button
        document.getElementById('btn-sample')?.addEventListener('click', () => this.loadSampleGraph());

        // Directed toggle
        document.getElementById('btn-directed')?.addEventListener('click', () => this.toggleDirected());

        // Speed slider
        document.getElementById('speed-slider')?.addEventListener('input', (e) => {
            this.animationSpeed = parseInt(e.target.value);
        });

        // Modal controls
        document.getElementById('modal-cancel')?.addEventListener('click', () => this.closeModal());
        document.getElementById('modal-confirm')?.addEventListener('click', () => this.confirmWeight());
        document.getElementById('edge-weight')?.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.confirmWeight();
        });
    }

    updateAlgorithmInfo() {
        const info = {
            'bellman': {
                name: 'Bellman Algorithm',
                description: 'For Directed Acyclic Graphs (DAGs) with positive weights. Uses topological ordering to process nodes level by level.',
                formula: 'π(y) = min(π(y), π(x) + p(xy)) for all x ∈ Γ⁻(y)'
            },
            'dijkstra': {
                name: "Dijkstra's Algorithm",
                description: 'For graphs with non-negative weights. Uses greedy approach, always selecting the unvisited node with minimum distance.',
                formula: 'π(y) = min(π(y), π(x) + p(xy)) for all y ∈ Γ⁺(x)'
            },
            'bellman-ford': {
                name: 'Bellman-Ford Algorithm',
                description: 'Handles negative weights and detects negative cycles. Iterates n-1 times over all edges.',
                formula: 'dₓᵏ = min{dₓᵏ⁻¹, min(dᵧᵏ⁻¹ + p(yx))}'
            },
            'pert': {
                name: 'PERT/CPM',
                description: 'Critical Path Method for project scheduling. Finds earliest/latest start times and critical tasks.',
                formula: 'ES(i) = max{ES(j) + d(j)}, LS(i) = min{LS(k) - d(i)}'
            },
            'kruskal': {
                name: "Kruskal's Algorithm",
                description: 'Minimum Spanning Tree by selecting edges in order of weight, avoiding cycles.',
                formula: 'Select minimum weight edge that doesn\'t create a cycle'
            },
            'prim': {
                name: "Prim's Algorithm",
                description: 'Minimum Spanning Tree by growing from a starting node, always adding the minimum edge.',
                formula: 'key[v] = min{key[v], w(u,v)} for v adjacent to MST'
            },
            'ford-fulkerson': {
                name: 'Ford-Fulkerson',
                description: 'Maximum flow from source to sink. Finds augmenting paths and pushes flow.',
                formula: 'Find path s→t in residual graph, augment by min capacity'
            }
        };

        const algo = info[this.algorithm] || info['bellman'];

        document.getElementById('algorithm-title').textContent = algo.name;
        document.getElementById('algo-name').textContent = algo.name;
        document.getElementById('algo-description').textContent = algo.description;
        document.getElementById('algo-formula').textContent = algo.formula;
    }

    getMousePos(e) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    }

    getNodeAt(x, y) {
        return this.graph.nodes.find(node => {
            const dx = node.x - x;
            const dy = node.y - y;
            return Math.sqrt(dx * dx + dy * dy) <= node.radius;
        });
    }

    getEdgeAt(x, y) {
        for (const edge of this.graph.edges) {
            const dist = this.pointToLineDistance(
                x, y,
                edge.source.x, edge.source.y,
                edge.target.x, edge.target.y
            );
            if (dist < 10) return edge;
        }
        return null;
    }

    pointToLineDistance(px, py, x1, y1, x2, y2) {
        const A = px - x1;
        const B = py - y1;
        const C = x2 - x1;
        const D = y2 - y1;

        const dot = A * C + B * D;
        const lenSq = C * C + D * D;
        let param = -1;

        if (lenSq !== 0) param = dot / lenSq;

        let xx, yy;

        if (param < 0) {
            xx = x1;
            yy = y1;
        } else if (param > 1) {
            xx = x2;
            yy = y2;
        } else {
            xx = x1 + param * C;
            yy = y1 + param * D;
        }

        const dx = px - xx;
        const dy = py - yy;
        return Math.sqrt(dx * dx + dy * dy);
    }

    handleClick(e) {
        if (this.isRunning) return;

        const pos = this.getMousePos(e);
        const node = this.getNodeAt(pos.x, pos.y);

        if (!node && !this.edgeStart) {
            // Add new node
            this.graph.addNode(pos.x, pos.y);
            this.updateNodeSelectors();
            this.updateDistanceTable();
            this.render();
        }
    }

    handleMouseDown(e) {
        if (this.isRunning || e.button !== 0) return;

        const pos = this.getMousePos(e);
        const node = this.getNodeAt(pos.x, pos.y);

        if (node) {
            this.edgeStart = node;
            this.dragNode = node;
        }
    }

    handleMouseMove(e) {
        const pos = this.getMousePos(e);

        // Update hover state
        this.hoveredNode = this.getNodeAt(pos.x, pos.y);
        this.hoveredEdge = this.hoveredNode ? null : this.getEdgeAt(pos.x, pos.y);

        // Handle node dragging
        if (this.dragNode && !this.edgeStart) {
            this.dragNode.x = pos.x;
            this.dragNode.y = pos.y;
        }

        this.render();

        // Draw edge preview
        if (this.edgeStart) {
            this.ctx.beginPath();
            this.ctx.moveTo(this.edgeStart.x, this.edgeStart.y);
            this.ctx.lineTo(pos.x, pos.y);
            this.ctx.strokeStyle = 'rgba(99, 102, 241, 0.5)';
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([5, 5]);
            this.ctx.stroke();
            this.ctx.setLineDash([]);
        }
    }

    handleMouseUp(e) {
        const pos = this.getMousePos(e);
        const node = this.getNodeAt(pos.x, pos.y);

        if (this.edgeStart && node && node !== this.edgeStart) {
            // Create edge - show weight modal
            this.pendingEdge = { source: this.edgeStart, target: node };
            this.showWeightModal();
        }

        this.edgeStart = null;
        this.dragNode = null;
        this.render();
    }

    handleRightClick(e) {
        e.preventDefault();
        if (this.isRunning) return;

        const pos = this.getMousePos(e);
        const node = this.getNodeAt(pos.x, pos.y);
        const edge = this.getEdgeAt(pos.x, pos.y);

        if (node) {
            this.graph.removeNode(node);
            this.updateNodeSelectors();
            this.updateDistanceTable();
        } else if (edge) {
            this.graph.removeEdge(edge);
        }

        this.render();
    }

    handleDoubleClick(e) {
        if (this.isRunning) return;

        const pos = this.getMousePos(e);
        const edge = this.getEdgeAt(pos.x, pos.y);

        if (edge) {
            this.pendingEdge = { source: edge.source, target: edge.target, existing: edge };
            document.getElementById('edge-weight').value = edge.weight;
            this.showWeightModal();
        }
    }

    showWeightModal() {
        const modal = document.getElementById('weight-modal');
        modal.classList.add('active');
        document.getElementById('edge-weight').focus();
        document.getElementById('edge-weight').select();
    }

    closeModal() {
        document.getElementById('weight-modal').classList.remove('active');
        this.pendingEdge = null;
    }

    confirmWeight() {
        const weight = parseFloat(document.getElementById('edge-weight').value) || 1;

        if (this.pendingEdge) {
            if (this.pendingEdge.existing) {
                this.pendingEdge.existing.weight = weight;
            } else {
                this.graph.addEdge(this.pendingEdge.source, this.pendingEdge.target, weight);
            }
        }

        this.closeModal();
        this.render();
    }

    updateNodeSelectors() {
        const startSelect = document.getElementById('start-node');
        const targetSelect = document.getElementById('target-node');

        if (startSelect) {
            const currentStart = startSelect.value;
            startSelect.innerHTML = '<option value="">Select source node...</option>';
            this.graph.nodes.forEach(node => {
                startSelect.innerHTML += `<option value="${node.id}">${node.label}</option>`;
            });
            if (currentStart) startSelect.value = currentStart;
        }

        if (targetSelect) {
            const currentTarget = targetSelect.value;
            targetSelect.innerHTML = '<option value="">All nodes</option>';
            this.graph.nodes.forEach(node => {
                targetSelect.innerHTML += `<option value="${node.id}">${node.label}</option>`;
            });
            if (currentTarget) targetSelect.value = currentTarget;
        }
    }

    updateDistanceTable() {
        const container = document.getElementById('distance-table-container');
        if (!container || this.graph.nodes.length === 0) {
            if (container) container.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem;">Add nodes to see the distance table</p>';
            return;
        }

        let html = '<table class="distance-table"><thead><tr><th>Node</th><th>π (Distance)</th><th>Pred</th></tr></thead><tbody>';

        this.graph.nodes.forEach(node => {
            const dist = node.distance === Infinity ? '∞' : node.distance;
            const pred = node.predecessor ? node.predecessor.label : '-';
            const distClass = node.distance === Infinity ? 'infinity' : '';
            const updatedClass = node.state === 'current' ? 'updated' : '';

            html += `<tr>
                <td><strong>${node.label}</strong></td>
                <td class="${distClass} ${updatedClass}">${dist}</td>
                <td>${pred}</td>
            </tr>`;
        });

        html += '</tbody></table>';
        container.innerHTML = html;
    }

    render() {
        const ctx = this.ctx;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw edges
        this.graph.edges.forEach(edge => this.drawEdge(edge));

        // Draw nodes
        this.graph.nodes.forEach(node => this.drawNode(node));
    }

    drawNode(node) {
        const ctx = this.ctx;
        const colors = {
            'default': { fill: '#374151', stroke: '#4b5563', text: '#ffffff' },
            'start': { fill: '#059669', stroke: '#10b981', text: '#ffffff' },
            'current': { fill: '#d97706', stroke: '#f59e0b', text: '#ffffff' },
            'visited': { fill: '#4f46e5', stroke: '#6366f1', text: '#ffffff' },
            'path': { fill: '#059669', stroke: '#10b981', text: '#ffffff' }
        };

        const color = colors[node.state] || colors.default;
        const isHovered = node === this.hoveredNode;

        // Glow effect for current/path nodes
        if (node.state === 'current' || node.state === 'path') {
            ctx.beginPath();
            ctx.arc(node.x, node.y, node.radius + 8, 0, Math.PI * 2);
            const gradient = ctx.createRadialGradient(node.x, node.y, node.radius, node.x, node.y, node.radius + 15);
            gradient.addColorStop(0, node.state === 'current' ? 'rgba(245, 158, 11, 0.4)' : 'rgba(16, 185, 129, 0.4)');
            gradient.addColorStop(1, 'transparent');
            ctx.fillStyle = gradient;
            ctx.fill();
        }

        // Node circle
        ctx.beginPath();
        ctx.arc(node.x, node.y, isHovered ? node.radius + 3 : node.radius, 0, Math.PI * 2);
        ctx.fillStyle = color.fill;
        ctx.fill();
        ctx.strokeStyle = color.stroke;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Node label
        ctx.fillStyle = color.text;
        ctx.font = 'bold 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(node.label, node.x, node.y);

        // Distance label above node
        if (node.distance !== undefined) {
            const distText = node.distance === Infinity ? '∞' : node.distance.toString();
            ctx.fillStyle = '#a0a0b0';
            ctx.font = '12px JetBrains Mono, monospace';
            ctx.fillText(`[${distText}]`, node.x, node.y - node.radius - 12);
        }
    }

    drawEdge(edge) {
        const ctx = this.ctx;
        const colors = {
            'default': '#4b5563',
            'highlight': '#f59e0b',
            'path': '#10b981',
            'relaxed': '#6366f1'
        };

        const color = colors[edge.state] || colors.default;
        const isHovered = edge === this.hoveredEdge;

        const dx = edge.target.x - edge.source.x;
        const dy = edge.target.y - edge.source.y;
        const angle = Math.atan2(dy, dx);
        const length = Math.sqrt(dx * dx + dy * dy);

        // Adjust for node radius
        const startX = edge.source.x + Math.cos(angle) * edge.source.radius;
        const startY = edge.source.y + Math.sin(angle) * edge.source.radius;
        const endX = edge.target.x - Math.cos(angle) * edge.target.radius;
        const endY = edge.target.y - Math.sin(angle) * edge.target.radius;

        // Draw line
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.strokeStyle = isHovered ? '#8b5cf6' : color;
        ctx.lineWidth = edge.state === 'path' || edge.state === 'highlight' ? 4 : (isHovered ? 3 : 2);
        ctx.stroke();

        // Draw arrow for directed graphs
        if (this.graph.directed) {
            const arrowSize = 12;
            ctx.beginPath();
            ctx.moveTo(endX, endY);
            ctx.lineTo(
                endX - arrowSize * Math.cos(angle - Math.PI / 6),
                endY - arrowSize * Math.sin(angle - Math.PI / 6)
            );
            ctx.lineTo(
                endX - arrowSize * Math.cos(angle + Math.PI / 6),
                endY - arrowSize * Math.sin(angle + Math.PI / 6)
            );
            ctx.closePath();
            ctx.fillStyle = isHovered ? '#8b5cf6' : color;
            ctx.fill();
        }

        // Draw weight label
        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2;
        const offsetX = -dy / length * 15;
        const offsetY = dx / length * 15;

        ctx.fillStyle = edge.state === 'path' ? '#10b981' : (edge.state === 'highlight' ? '#f59e0b' : '#a0a0b0');
        ctx.font = 'bold 14px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Background for weight
        const text = edge.weight.toString();
        const textWidth = ctx.measureText(text).width;
        ctx.fillStyle = '#0a0a0f';
        ctx.fillRect(midX + offsetX - textWidth / 2 - 4, midY + offsetY - 10, textWidth + 8, 20);

        ctx.fillStyle = edge.state === 'path' ? '#10b981' : (edge.state === 'highlight' ? '#f59e0b' : '#e0e0e0');
        ctx.fillText(text, midX + offsetX, midY + offsetY);
    }

    clearGraph() {
        this.graph.clear();
        this.reset();
        this.updateNodeSelectors();
        this.updateDistanceTable();
        this.render();
    }

    loadSampleGraph() {
        this.graph.clear();

        // Get canvas dimensions for proportional placement
        const w = this.canvasWidth || this.canvas.width || 800;
        const h = this.canvasHeight || this.canvas.height || 500;

        // Create the sample graph from the PDF with proportional positions
        const nodes = [
            { x: w * 0.08, y: h * 0.45 },   // x0 - left side
            { x: w * 0.22, y: h * 0.15 },   // x1 - top left
            { x: w * 0.22, y: h * 0.75 },   // x2 - bottom left
            { x: w * 0.42, y: h * 0.25 },   // x3 - middle top
            { x: w * 0.42, y: h * 0.55 },   // x4 - middle center
            { x: w * 0.42, y: h * 0.85 },   // x5 - middle bottom
            { x: w * 0.65, y: h * 0.65 },   // x6 - right center
            { x: w * 0.85, y: h * 0.50 }    // x7 - far right
        ];

        nodes.forEach(pos => this.graph.addNode(pos.x, pos.y));

        // Add edges based on PDF example
        const edges = [
            [0, 1, 5], [0, 2, 1],
            [2, 3, 3], [2, 4, 6], [2, 5, 5],
            [1, 3, 4],
            [3, 4, 4],
            [4, 6, 3],
            [5, 6, 8],
            [6, 7, 3],
            [5, 7, 2]
        ];

        edges.forEach(([from, to, weight]) => {
            this.graph.addEdge(this.graph.nodes[from], this.graph.nodes[to], weight);
        });

        this.updateNodeSelectors();
        this.updateDistanceTable();
        this.render();
    }

    toggleDirected() {
        this.graph.directed = !this.graph.directed;
        this.graph.edges.forEach(e => e.directed = this.graph.directed);

        const btn = document.getElementById('btn-directed');
        if (btn) {
            btn.style.background = this.graph.directed ? '' : 'var(--accent-primary)';
        }

        this.render();
    }

    // Algorithm execution methods
    async run() {
        if (this.isRunning) return;

        const startNodeId = document.getElementById('start-node')?.value;
        if (!startNodeId && startNodeId !== '0') {
            alert('Please select a source node');
            return;
        }

        const startNode = this.graph.nodes.find(n => n.id === parseInt(startNodeId));
        if (!startNode) return;

        this.isRunning = true;
        this.isPaused = false;
        this.updateStatus('Running...');

        this.graph.reset();
        this.steps = [];
        this.currentStep = 0;

        // Run the selected algorithm
        try {
            switch (this.algorithm) {
                case 'bellman':
                    await this.runBellman(startNode);
                    break;
                case 'dijkstra':
                    await this.runDijkstra(startNode);
                    break;
                case 'bellman-ford':
                    await this.runBellmanFord(startNode);
                    break;
                case 'pert':
                    await this.runPert(startNode);
                    break;
                case 'kruskal':
                    await this.runKruskal(startNode);
                    break;
                case 'prim':
                    await this.runPrim(startNode);
                    break;
                case 'ford-fulkerson':
                    await this.runFordFulkerson(startNode);
                    break;
            }
        } catch (error) {
            console.error('Algorithm error:', error);
            this.addStep('Error', error.message, '', '', true);
        }

        this.isRunning = false;
        this.updateStatus('Complete');
        this.showResult();
    }

    async step() {
        if (this.currentStep < this.steps.length) {
            await this.executeStep(this.steps[this.currentStep]);
            this.currentStep++;
            this.updateStepCounter();
        }
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        this.updateStatus(this.isPaused ? 'Paused' : 'Running...');
    }

    reset() {
        this.isRunning = false;
        this.isPaused = false;
        this.currentStep = 0;
        this.steps = [];
        this.graph.reset();
        this.updateDistanceTable();
        this.render();
        this.updateStatus('Ready');
        this.clearStepsPanel();
        document.getElementById('result-panel').style.display = 'none';
    }

    updateStatus(status) {
        const badge = document.getElementById('status-badge');
        if (badge) {
            badge.textContent = status;
            badge.style.color = status === 'Running...' ? 'var(--success)' :
                status === 'Paused' ? 'var(--warning)' : 'var(--text-muted)';
        }
    }

    updateStepCounter() {
        const counter = document.getElementById('step-counter');
        if (counter) {
            counter.textContent = `Step ${this.currentStep}/${this.steps.length}`;
        }
    }

    clearStepsPanel() {
        const container = document.getElementById('steps-container');
        if (container) {
            container.innerHTML = `
                <div class="step-item">
                    <p style="color: var(--text-muted); font-style: italic;">
                        Run the algorithm to see step-by-step calculations with formulas.
                    </p>
                </div>
            `;
        }
    }

    addStep(title, description, formula, calculation, isError = false) {
        const step = { title, description, formula, calculation, isError };
        this.steps.push(step);

        const container = document.getElementById('steps-container');
        if (container) {
            if (this.steps.length === 1) {
                container.innerHTML = '';
            }

            const stepHtml = `
                <div class="step-item ${isError ? 'error' : 'active'}" id="step-${this.steps.length}">
                    <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                        <span class="step-number">${this.steps.length}</span>
                        <strong>${title}</strong>
                    </div>
                    <div class="step-description">${description}</div>
                    ${formula ? `<div class="step-formula">${formula}</div>` : ''}
                    ${calculation ? `<div class="step-calculation">${calculation}</div>` : ''}
                </div>
            `;
            container.innerHTML += stepHtml;

            // Scroll to bottom
            container.scrollTop = container.scrollHeight;
        }

        this.updateStepCounter();
    }

    showResult() {
        const panel = document.getElementById('result-panel');
        const content = document.getElementById('result-content');

        if (panel && content) {
            const targetNodeId = document.getElementById('target-node')?.value;
            let html = '<div style="font-family: var(--font-mono); font-size: 0.85rem;">';

            if (targetNodeId) {
                const target = this.graph.nodes.find(n => n.id === parseInt(targetNodeId));
                if (target) {
                    const path = this.reconstructPath(target);
                    html += `<p><strong>Target:</strong> ${target.label}</p>`;
                    html += `<p><strong>Distance:</strong> ${target.distance === Infinity ? '∞ (unreachable)' : target.distance}</p>`;
                    html += `<p><strong>Path:</strong> ${path.map(n => n.label).join(' → ')}</p>`;
                }
            } else {
                html += '<table class="distance-table"><thead><tr><th>Node</th><th>Distance</th><th>Path</th></tr></thead><tbody>';
                this.graph.nodes.forEach(node => {
                    const path = this.reconstructPath(node);
                    html += `<tr>
                        <td>${node.label}</td>
                        <td>${node.distance === Infinity ? '∞' : node.distance}</td>
                        <td>${path.map(n => n.label).join(' → ')}</td>
                    </tr>`;
                });
                html += '</tbody></table>';
            }

            html += '</div>';
            content.innerHTML = html;
            panel.style.display = 'block';
        }
    }

    reconstructPath(node) {
        const path = [];
        let current = node;
        while (current) {
            path.unshift(current);
            current = current.predecessor;
        }
        return path;
    }

    highlightPath(node) {
        const path = this.reconstructPath(node);
        path.forEach(n => n.state = 'path');

        for (let i = 0; i < path.length - 1; i++) {
            const edge = this.graph.getEdge(path[i], path[i + 1]);
            if (edge) edge.state = 'path';
        }

        this.render();
    }

    async sleep(ms) {
        if (this.animationSpeed === 0) return;
        return new Promise(resolve => {
            const checkPause = () => {
                if (!this.isPaused) {
                    resolve();
                } else {
                    setTimeout(checkPause, 100);
                }
            };
            setTimeout(checkPause, ms || this.animationSpeed);
        });
    }

    // Algorithm implementations are in separate files
    async runBellman(startNode) {
        await bellmanAlgorithm(this, startNode);
    }

    async runDijkstra(startNode) {
        await dijkstraAlgorithm(this, startNode);
    }

    async runBellmanFord(startNode) {
        await bellmanFordAlgorithm(this, startNode);
    }

    async runPert(startNode) {
        await pertAlgorithm(this, startNode);
    }

    async runKruskal(startNode) {
        await kruskalAlgorithm(this, startNode);
    }

    async runPrim(startNode) {
        await primAlgorithm(this, startNode);
    }

    async runFordFulkerson(startNode) {
        await fordFulkersonAlgorithm(this, startNode);
    }
}
