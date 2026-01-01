/**
 * Bellman Algorithm Implementation
 * For Directed Acyclic Graphs (DAGs) with positive weights
 * 
 * Formula: π(y) = min(π(y), π(x) + p(xy)) for all x ∈ Γ⁻(y)
 * Complexity: O(n²)
 */

async function bellmanAlgorithm(visualizer, startNode) {
    const graph = visualizer.graph;

    // Step 1: Check if graph is a DAG
    if (!graph.isDAG()) {
        visualizer.addStep(
            'Error: Not a DAG',
            'Bellman algorithm requires a Directed Acyclic Graph (graph without circuits).',
            '',
            'The graph contains a cycle. Please use Dijkstra or Bellman-Ford algorithm instead.',
            true
        );
        return;
    }

    visualizer.addStep(
        'Initialization',
        'Checking graph structure and computing topological order.',
        'The graph is a valid DAG (Directed Acyclic Graph)',
        'Bellman algorithm can be applied.'
    );

    // Step 2: Get topological order
    const topOrder = graph.getTopologicalOrder();
    if (!topOrder) {
        visualizer.addStep('Error', 'Could not compute topological order.', '', '', true);
        return;
    }

    // Reorder so startNode comes first
    const startIndex = topOrder.indexOf(startNode);
    const orderedNodes = topOrder.slice(startIndex);

    visualizer.addStep(
        'Topological Order',
        'Nodes are processed in topological order starting from the source.',
        'Order: ' + orderedNodes.map(n => n.label).join(' → '),
        `Starting from ${startNode.label} (source node)`
    );

    await visualizer.sleep();

    // Step 3: Initialize distances
    graph.nodes.forEach(node => {
        node.distance = Infinity;
        node.predecessor = null;
        node.state = 'default';
    });

    startNode.distance = 0;
    startNode.state = 'start';

    visualizer.addStep(
        'Initialize Distances',
        'Set all distances to ∞, except source node which is 0.',
        'π(x₀) = 0, π(xᵢ) = +∞ for all i ≥ 1',
        `π(${startNode.label}) = 0, all other nodes = ∞`
    );

    visualizer.updateDistanceTable();
    visualizer.render();
    await visualizer.sleep();

    // Step 4: Process nodes in topological order
    for (const node of orderedNodes) {
        if (node === startNode) continue;

        node.state = 'current';
        visualizer.render();

        visualizer.addStep(
            `Processing ${node.label}`,
            `Examining all edges coming into ${node.label} (predecessors).`,
            `π(${node.label}) = min(π(${node.label}), π(x) + p(x,${node.label})) for all x ∈ Γ⁻(${node.label})`,
            ''
        );

        await visualizer.sleep();

        // Get all predecessors
        const predecessors = graph.getPredecessors(node);
        let minDist = node.distance;
        let bestPred = null;
        let calculations = [];

        for (const { node: pred, edge } of predecessors) {
            if (pred.distance === Infinity) continue;

            edge.state = 'highlight';
            pred.state = pred === startNode ? 'start' : 'visited';
            visualizer.render();

            const newDist = pred.distance + edge.weight;
            const comparison = newDist < minDist;

            calculations.push({
                pred: pred.label,
                predDist: pred.distance,
                weight: edge.weight,
                newDist: newDist,
                better: comparison
            });

            if (comparison) {
                minDist = newDist;
                bestPred = pred;
            }

            // Show the calculation for this predecessor
            visualizer.addStep(
                `  ↳ Check edge (${pred.label}, ${node.label})`,
                `Compare current distance with path through ${pred.label}`,
                `π(${node.label}) = min(${node.distance === Infinity ? '∞' : node.distance}, π(${pred.label}) + p(${pred.label},${node.label}))`,
                `π(${node.label}) = min(${node.distance === Infinity ? '∞' : node.distance}, ${pred.distance} + ${edge.weight}) = min(${node.distance === Infinity ? '∞' : node.distance}, ${newDist})` +
                (comparison ? ` → Updated to ${newDist} ✓` : ' → No change')
            );

            edge.state = 'default';
            await visualizer.sleep(visualizer.animationSpeed / 2);
        }

        // Update distance if we found a better path
        if (bestPred) {
            node.distance = minDist;
            node.predecessor = bestPred;

            visualizer.addStep(
                `Update ${node.label}`,
                `Found better path through ${bestPred.label}.`,
                '',
                `π(${node.label}) = ${minDist}, pred(${node.label}) = ${bestPred.label}`
            );
        } else if (predecessors.length > 0) {
            visualizer.addStep(
                `No Update for ${node.label}`,
                'No better path found through any predecessor.',
                '',
                `π(${node.label}) remains ${node.distance === Infinity ? '∞' : node.distance}`
            );
        }

        node.state = 'visited';
        visualizer.updateDistanceTable();
        visualizer.render();
        await visualizer.sleep();
    }

    // Step 5: Construct result summary
    visualizer.addStep(
        'Algorithm Complete',
        'All nodes have been processed. Shortest paths found.',
        '',
        createResultSummary(graph, startNode)
    );

    // Highlight shortest paths
    const targetNodeId = document.getElementById('target-node')?.value;
    if (targetNodeId) {
        const target = graph.nodes.find(n => n.id === parseInt(targetNodeId));
        if (target && target.distance !== Infinity) {
            visualizer.highlightPath(target);
        }
    }

    visualizer.updateDistanceTable();
    visualizer.render();
}

function createResultSummary(graph, startNode) {
    let summary = `<strong>Shortest distances from ${startNode.label}:</strong><br>`;

    graph.nodes.forEach(node => {
        if (node === startNode) return;
        const dist = node.distance === Infinity ? '∞ (unreachable)' : node.distance;
        const path = reconstructPathString(node);
        summary += `• ${startNode.label} → ${node.label}: ${dist}`;
        if (node.distance !== Infinity && path) {
            summary += ` (via ${path})`;
        }
        summary += '<br>';
    });

    return summary;
}

function reconstructPathString(node) {
    const path = [];
    let current = node;
    while (current && current.predecessor) {
        path.unshift(current.predecessor.label);
        current = current.predecessor;
    }
    return path.join(' → ');
}
