/**
 * Prim's Algorithm Implementation
 * For finding Minimum Spanning Tree (MST) in undirected weighted graphs
 * 
 * Process:
 * 1. Start from a selected node
 * 2. Always add the minimum weight edge that connects MST to a new node
 * 3. Repeat until all nodes are in MST
 * 
 * Complexity: O(n²) with simple implementation
 */

async function primAlgorithm(visualizer, startNode) {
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
        'Prim\'s Algorithm',
        'Finding Minimum Spanning Tree (MST) by growing from a starting node.',
        'At each step, add the minimum weight edge connecting MST to a new node.',
        `Starting from node: ${startNode.label}`
    );

    await visualizer.sleep();

    // Initialize
    const inMST = new Set();
    const mstEdges = [];
    let totalWeight = 0;

    graph.nodes.forEach(node => {
        node.distance = Infinity; // Used as key/priority
        node.predecessor = null;
        node.state = 'default';
    });

    startNode.distance = 0;
    startNode.state = 'start';

    visualizer.addStep(
        'Initialization',
        'Set all node keys to infinity, except starting node which is 0.',
        'key[v] = ∞ for all v, key[start] = 0',
        `key[${startNode.label}] = 0, all others = ∞`
    );

    visualizer.updateDistanceTable();
    visualizer.render();
    await visualizer.sleep();

    // Main loop
    while (inMST.size < graph.nodes.length) {
        // Find node with minimum key not yet in MST
        let minNode = null;
        let minKey = Infinity;

        graph.nodes.forEach(node => {
            if (!inMST.has(node) && node.distance < minKey) {
                minKey = node.distance;
                minNode = node;
            }
        });

        if (!minNode) {
            visualizer.addStep(
                '⚠️ Graph Not Connected',
                'No more nodes reachable - graph is disconnected.',
                '',
                '',
                true
            );
            break;
        }

        // Add node to MST
        inMST.add(minNode);
        minNode.state = 'path';

        visualizer.addStep(
            `Select Node: ${minNode.label}`,
            `Add node with minimum key to MST.`,
            'u = argmin{key[v]} for v not in MST',
            `Selected ${minNode.label} with key = ${minKey}. MST now has ${inMST.size} nodes.`
        );

        // Add the edge that connected this node (if not start)
        if (minNode.predecessor) {
            const edge = graph.getEdge(minNode.predecessor, minNode) ||
                graph.getEdge(minNode, minNode.predecessor);
            if (edge) {
                edge.state = 'path';
                mstEdges.push({
                    source: minNode.predecessor,
                    target: minNode,
                    weight: minKey
                });
                totalWeight += minKey;
            }
        }

        visualizer.render();
        await visualizer.sleep();

        // Update keys of adjacent nodes
        const neighbors = [...graph.getSuccessors(minNode), ...graph.getPredecessors(minNode)];

        for (const { node: neighbor, edge } of neighbors) {
            if (inMST.has(neighbor)) continue;

            edge.state = 'highlight';
            neighbor.state = neighbor.state === 'default' ? 'current' : neighbor.state;
            visualizer.render();

            const weight = edge.weight;
            const oldKey = neighbor.distance;

            visualizer.addStep(
                `  ↳ Check neighbor ${neighbor.label}`,
                `Compare edge weight with current key.`,
                `if w(${minNode.label}, ${neighbor.label}) < key[${neighbor.label}]`,
                `${weight} < ${oldKey === Infinity ? '∞' : oldKey} ? ${weight < oldKey ? 'Yes - Update!' : 'No - Keep current'}`
            );

            if (weight < neighbor.distance) {
                neighbor.distance = weight;
                neighbor.predecessor = minNode;

                visualizer.addStep(
                    `  Update key[${neighbor.label}] = ${weight}`,
                    `Found shorter edge to ${neighbor.label}.`,
                    '',
                    `predecessor[${neighbor.label}] = ${minNode.label}`
                );
            }

            edge.state = edge.state === 'path' ? 'path' : 'default';
            if (neighbor.state === 'current') neighbor.state = 'default';

            await visualizer.sleep(visualizer.animationSpeed / 3);
        }

        visualizer.updateDistanceTable();
        visualizer.render();
        await visualizer.sleep();
    }

    // Final result
    if (inMST.size === graph.nodes.length) {
        visualizer.addStep(
            'Algorithm Complete',
            'Minimum Spanning Tree found!',
            '',
            createPrimResult(mstEdges, totalWeight, graph.nodes.length)
        );
    }

    visualizer.updateDistanceTable();
    visualizer.render();
}

function createPrimResult(mstEdges, totalWeight, nodeCount) {
    let result = `<strong>Minimum Spanning Tree Found!</strong><br><br>`;
    result += `<strong>Total Weight: ${totalWeight}</strong><br>`;
    result += `<strong>Edges: ${mstEdges.length}</strong> (n-1 = ${nodeCount - 1})<br><br>`;
    result += '<table class="distance-table" style="width: 100%;">';
    result += '<tr><th>Order</th><th>Edge</th><th>Weight</th></tr>';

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
