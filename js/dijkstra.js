/**
 * Dijkstra's Algorithm Implementation
 * For graphs with non-negative weights
 * 
 * Formula: π(y) = min(π(y), π(x) + p(xy)) for all y ∈ Γ⁺(x)
 * Process: Always select unvisited node with minimum π value
 * Complexity: O(n²)
 */

async function dijkstraAlgorithm(visualizer, startNode) {
    const graph = visualizer.graph;

    // Check for negative weights
    const hasNegative = graph.edges.some(e => e.weight < 0);
    if (hasNegative) {
        visualizer.addStep(
            'Warning: Negative Weights',
            'Dijkstra\'s algorithm may not work correctly with negative edge weights.',
            '',
            'Consider using Bellman-Ford algorithm instead.',
            true
        );
    }

    visualizer.addStep(
        'Initialization',
        'Starting Dijkstra\'s algorithm - a greedy shortest path algorithm.',
        'Uses priority queue to always process the node with minimum distance.',
        `Source node: ${startNode.label}`
    );

    await visualizer.sleep();

    // Step 1: Initialize
    const unvisited = new Set(graph.nodes);

    graph.nodes.forEach(node => {
        node.distance = Infinity;
        node.predecessor = null;
        node.state = 'default';
    });

    startNode.distance = 0;
    startNode.state = 'start';

    visualizer.addStep(
        'Initialize Distances',
        'Set source distance to 0, all others to infinity. All nodes are unvisited.',
        'π(s) = 0, π(x) = +∞ for all x ≠ s',
        `π(${startNode.label}) = 0, S = {${Array.from(unvisited).map(n => n.label).join(', ')}}`
    );

    visualizer.updateDistanceTable();
    visualizer.render();
    await visualizer.sleep();

    // Step 2: Main loop
    let iteration = 0;

    while (unvisited.size > 0) {
        iteration++;

        // Find unvisited node with minimum distance
        let minNode = null;
        let minDist = Infinity;

        for (const node of unvisited) {
            if (node.distance < minDist) {
                minDist = node.distance;
                minNode = node;
            }
        }

        if (!minNode || minNode.distance === Infinity) {
            visualizer.addStep(
                'Remaining Nodes Unreachable',
                'All remaining unvisited nodes have distance ∞.',
                '',
                'These nodes are not reachable from the source.'
            );
            break;
        }

        // Show selection step
        visualizer.addStep(
            `Iteration ${iteration}: Select ${minNode.label}`,
            `Choose unvisited node with minimum distance.`,
            `x = argmin{π(y)} for y ∈ S`,
            `Selected ${minNode.label} with π(${minNode.label}) = ${minNode.distance}. ` +
            `Unvisited: {${Array.from(unvisited).map(n => `${n.label}:${n.distance === Infinity ? '∞' : n.distance}`).join(', ')}}`
        );

        minNode.state = 'current';
        visualizer.render();
        await visualizer.sleep();

        // Remove from unvisited
        unvisited.delete(minNode);

        // Update neighbors
        const successors = graph.getSuccessors(minNode);

        if (successors.length > 0) {
            visualizer.addStep(
                `Process Successors of ${minNode.label}`,
                `Relax edges to all neighbors: Γ⁺(${minNode.label}) = {${successors.map(s => s.node.label).join(', ')}}`,
                `For each y ∈ Γ⁺(${minNode.label}): π(y) = min(π(y), π(${minNode.label}) + p(${minNode.label},y))`,
                ''
            );
        }

        for (const { node: neighbor, edge } of successors) {
            if (!unvisited.has(neighbor)) continue;

            edge.state = 'highlight';
            neighbor.state = neighbor.state === 'default' ? 'current' : neighbor.state;
            visualizer.render();

            const oldDist = neighbor.distance;
            const newDist = minNode.distance + edge.weight;
            const improved = newDist < oldDist;

            if (improved) {
                neighbor.distance = newDist;
                neighbor.predecessor = minNode;
                edge.state = 'relaxed';
            }

            // Show calculation
            visualizer.addStep(
                `  ↳ Edge (${minNode.label}, ${neighbor.label}), weight = ${edge.weight}`,
                `Compare current distance with new path through ${minNode.label}`,
                `π(${neighbor.label}) = min(π(${neighbor.label}), π(${minNode.label}) + p(${minNode.label},${neighbor.label}))`,
                `π(${neighbor.label}) = min(${oldDist === Infinity ? '∞' : oldDist}, ${minNode.distance} + ${edge.weight}) = min(${oldDist === Infinity ? '∞' : oldDist}, ${newDist})` +
                (improved ? ` → Updated to ${newDist} ✓` : ' → No change')
            );

            visualizer.updateDistanceTable();
            await visualizer.sleep(visualizer.animationSpeed / 2);

            edge.state = 'default';
            if (neighbor.state === 'current' && unvisited.has(neighbor)) {
                neighbor.state = 'default';
            }
        }

        minNode.state = minNode === startNode ? 'start' : 'visited';
        visualizer.render();

        // Show state after iteration
        visualizer.addStep(
            `End of Iteration ${iteration}`,
            `${minNode.label} is now marked as visited.`,
            '',
            `Visited: {${graph.nodes.filter(n => !unvisited.has(n)).map(n => n.label).join(', ')}}` +
            `\nDistances: ${graph.nodes.map(n => `${n.label}=${n.distance === Infinity ? '∞' : n.distance}`).join(', ')}`
        );

        await visualizer.sleep();
    }

    // Final result
    visualizer.addStep(
        'Algorithm Complete',
        'Dijkstra\'s algorithm has finished. All reachable nodes have been processed.',
        '',
        createDijkstraResult(graph, startNode)
    );

    // Highlight shortest path to target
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

function createDijkstraResult(graph, startNode) {
    let result = `<strong>Final Shortest Distances from ${startNode.label}:</strong><br>`;
    result += '<br><table class="distance-table" style="width: 100%;">';
    result += '<tr><th>Node</th><th>Distance</th><th>Path</th></tr>';

    graph.nodes.forEach(node => {
        const dist = node.distance === Infinity ? '∞' : node.distance;
        const path = getPathString(node);
        result += `<tr>
            <td><strong>${node.label}</strong></td>
            <td>${dist}</td>
            <td>${path}</td>
        </tr>`;
    });

    result += '</table>';
    return result;
}

function getPathString(node) {
    const path = [];
    let current = node;
    while (current) {
        path.unshift(current.label);
        current = current.predecessor;
    }
    return path.length > 1 ? path.join(' → ') : '-';
}
