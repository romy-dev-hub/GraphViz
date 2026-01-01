/**
 * Kruskal's Algorithm Implementation
 * For finding Minimum Spanning Tree (MST) in undirected weighted graphs
 * 
 * Process:
 * 1. Sort all edges by weight (ascending)
 * 2. Pick smallest edge that doesn't form a cycle
 * 3. Repeat until n-1 edges are selected
 * 
 * Uses Union-Find (Disjoint Set) for cycle detection
 * Complexity: O(E log E)
 */

async function kruskalAlgorithm(visualizer, startNode) {
    const graph = visualizer.graph;

    if (graph.nodes.length < 2) {
        visualizer.addStep(
            'Error: Not Enough Nodes',
            'Need at least 2 nodes to build a spanning tree.',
            '',
            '',
            true
        );
        return;
    }

    visualizer.addStep(
        'Kruskal\'s Algorithm',
        'Finding Minimum Spanning Tree (MST) using greedy edge selection.',
        'Select edges in order of increasing weight, avoiding cycles.',
        `Graph has ${graph.nodes.length} nodes, MST will have ${graph.nodes.length - 1} edges.`
    );

    await visualizer.sleep();

    // Initialize Union-Find data structure
    const parent = new Map();
    const rank = new Map();

    graph.nodes.forEach(node => {
        parent.set(node, node);
        rank.set(node, 0);
        node.state = 'default';
        node.distance = 0;
    });

    function find(node) {
        if (parent.get(node) !== node) {
            parent.set(node, find(parent.get(node))); // Path compression
        }
        return parent.get(node);
    }

    function union(node1, node2) {
        const root1 = find(node1);
        const root2 = find(node2);

        if (root1 === root2) return false; // Already in same set (would create cycle)

        // Union by rank
        if (rank.get(root1) < rank.get(root2)) {
            parent.set(root1, root2);
        } else if (rank.get(root1) > rank.get(root2)) {
            parent.set(root2, root1);
        } else {
            parent.set(root2, root1);
            rank.set(root1, rank.get(root1) + 1);
        }
        return true;
    }

    // Get all edges and sort by weight
    // For undirected graph, we only need each edge once
    const edges = [];
    const seenEdges = new Set();

    graph.edges.forEach(edge => {
        const key1 = `${edge.source.id}-${edge.target.id}`;
        const key2 = `${edge.target.id}-${edge.source.id}`;

        if (!seenEdges.has(key1) && !seenEdges.has(key2)) {
            edges.push(edge);
            seenEdges.add(key1);
            seenEdges.add(key2);
        }
    });

    // Sort edges by weight
    edges.sort((a, b) => a.weight - b.weight);

    visualizer.addStep(
        'Step 1: Sort Edges by Weight',
        'All edges sorted in ascending order of weight.',
        '',
        `Sorted edges: ${edges.map(e => `(${e.source.label},${e.target.label}):${e.weight}`).join(', ')}`
    );

    await visualizer.sleep();

    // Kruskal's main loop
    const mstEdges = [];
    let totalWeight = 0;
    let edgeIndex = 0;

    while (mstEdges.length < graph.nodes.length - 1 && edgeIndex < edges.length) {
        const edge = edges[edgeIndex];
        edgeIndex++;

        edge.state = 'highlight';
        edge.source.state = 'current';
        edge.target.state = 'current';
        visualizer.render();

        const sourceRoot = find(edge.source);
        const targetRoot = find(edge.target);
        const wouldCreateCycle = sourceRoot === targetRoot;

        visualizer.addStep(
            `Check Edge (${edge.source.label}, ${edge.target.label}), weight = ${edge.weight}`,
            `Does adding this edge create a cycle?`,
            'Using Union-Find: check if both endpoints are in same component',
            `Find(${edge.source.label}) = ${sourceRoot.label}, Find(${edge.target.label}) = ${targetRoot.label} → ${wouldCreateCycle ? 'Same component - REJECT (would create cycle)' : 'Different components - ACCEPT'}`
        );

        await visualizer.sleep();

        if (!wouldCreateCycle) {
            // Add edge to MST
            union(edge.source, edge.target);
            mstEdges.push(edge);
            totalWeight += edge.weight;

            edge.state = 'path';
            edge.source.state = 'path';
            edge.target.state = 'path';

            visualizer.addStep(
                `✓ Added edge (${edge.source.label}, ${edge.target.label})`,
                `Edge added to MST. Total edges: ${mstEdges.length}/${graph.nodes.length - 1}`,
                '',
                `Running total weight: ${totalWeight}`
            );
        } else {
            edge.state = 'default';
            edge.source.state = mstEdges.some(e => e.source === edge.source || e.target === edge.source) ? 'path' : 'default';
            edge.target.state = mstEdges.some(e => e.source === edge.target || e.target === edge.target) ? 'path' : 'default';

            visualizer.addStep(
                `✗ Rejected edge (${edge.source.label}, ${edge.target.label})`,
                'This edge would create a cycle.',
                '',
                ''
            );
        }

        visualizer.render();
        await visualizer.sleep();
    }

    // Check if MST is complete
    if (mstEdges.length < graph.nodes.length - 1) {
        visualizer.addStep(
            '⚠️ Graph Not Connected',
            'Could not build complete MST - graph is disconnected.',
            '',
            `Found ${mstEdges.length} edges, needed ${graph.nodes.length - 1}`,
            true
        );
    } else {
        visualizer.addStep(
            'Algorithm Complete',
            'Minimum Spanning Tree found!',
            '',
            createKruskalResult(mstEdges, totalWeight, graph.nodes.length)
        );
    }

    // Mark all MST nodes
    graph.nodes.forEach(node => {
        const inMST = mstEdges.some(e => e.source === node || e.target === node);
        node.distance = inMST ? totalWeight : 0;
    });

    visualizer.updateDistanceTable();
    visualizer.render();
}

function createKruskalResult(mstEdges, totalWeight, nodeCount) {
    let result = `<strong>Minimum Spanning Tree Found!</strong><br><br>`;
    result += `<strong>Total Weight: ${totalWeight}</strong><br>`;
    result += `<strong>Edges: ${mstEdges.length}</strong> (n-1 = ${nodeCount - 1})<br><br>`;
    result += '<table class="distance-table" style="width: 100%;">';
    result += '<tr><th>#</th><th>Edge</th><th>Weight</th></tr>';

    mstEdges.forEach((edge, index) => {
        result += `<tr>
            <td>${index + 1}</td>
            <td>(${edge.source.label}, ${edge.target.label})</td>
            <td>${edge.weight}</td>
        </tr>`;
    });

    result += `<tr style="font-weight: bold; background: var(--bg-tertiary);">
        <td colspan="2">Total</td>
        <td>${totalWeight}</td>
    </tr>`;
    result += '</table>';
    return result;
}
