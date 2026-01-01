/**
 * Ford-Fulkerson Algorithm Implementation
 * For finding Maximum Flow in a network
 * 
 * Key Concepts:
 * - Capacity: c(u,v) - maximum flow possible on edge
 * - Flow: f(u,v) - current flow on edge
 * - Residual capacity: c(u,v) - f(u,v)
 * - Augmenting path: path from s to t in residual graph
 * 
 * Process:
 * 1. Initialize flow to 0
 * 2. While there's an augmenting path from s to t:
 *    - Find bottleneck (minimum residual capacity on path)
 *    - Augment flow along the path
 * 3. Return maximum flow
 * 
 * Complexity: O(E * max_flow) with BFS for path finding (Edmonds-Karp)
 */

async function fordFulkersonAlgorithm(visualizer, startNode) {
    const graph = visualizer.graph;

    // Get target node
    const targetNodeId = document.getElementById('target-node')?.value;
    let targetNode = null;

    if (targetNodeId) {
        targetNode = graph.nodes.find(n => n.id === parseInt(targetNodeId));
    }

    if (!targetNode) {
        // Find a sink (node with no outgoing edges)
        targetNode = graph.nodes.find(n => graph.getSuccessors(n).length === 0);
    }

    if (!targetNode || targetNode === startNode) {
        visualizer.addStep(
            'Error: Invalid Network',
            'Please select different source and target nodes.',
            '',
            'For max flow, you need a source (s) and sink (t).',
            true
        );
        return;
    }

    visualizer.addStep(
        'Ford-Fulkerson Algorithm',
        'Finding Maximum Flow from source to sink.',
        'Repeatedly find augmenting paths and push flow until no path exists.',
        `Source: ${startNode.label}, Sink: ${targetNode.label}`
    );

    await visualizer.sleep();

    // Initialize flow on all edges
    graph.edges.forEach(edge => {
        edge.flow = 0;
        edge.state = 'default';
    });

    graph.nodes.forEach(node => {
        node.state = 'default';
        node.distance = 0;
    });

    startNode.state = 'start';
    targetNode.state = 'path';

    visualizer.addStep(
        'Initialize Flow',
        'Set flow on all edges to 0.',
        'f(u,v) = 0 for all edges (u,v)',
        ''
    );

    visualizer.render();
    await visualizer.sleep();

    let maxFlow = 0;
    let iteration = 0;

    while (true) {
        iteration++;

        // Find augmenting path using BFS
        const { path, bottleneck } = findAugmentingPath(graph, startNode, targetNode);

        if (!path || path.length === 0) {
            visualizer.addStep(
                'No Augmenting Path Found',
                'No more paths from source to sink in residual graph.',
                '',
                'Algorithm terminates.'
            );
            break;
        }

        // Display the path
        const pathStr = path.map(n => n.label).join(' → ');

        visualizer.addStep(
            `Iteration ${iteration}: Found Augmenting Path`,
            `Path: ${pathStr}`,
            'Search residual graph for path from s to t',
            `Bottleneck (minimum residual capacity): δ = ${bottleneck}`
        );

        // Highlight the path
        path.forEach(node => {
            if (node !== startNode && node !== targetNode) {
                node.state = 'current';
            }
        });

        for (let i = 0; i < path.length - 1; i++) {
            const edge = graph.getEdge(path[i], path[i + 1]);
            const reverseEdge = graph.getEdge(path[i + 1], path[i]);

            if (edge) {
                edge.state = 'highlight';
            } else if (reverseEdge) {
                reverseEdge.state = 'highlight';
            }
        }

        visualizer.render();
        await visualizer.sleep();

        // Augment flow along the path
        visualizer.addStep(
            `Augment Flow by ${bottleneck}`,
            'Update flow on each edge of the path.',
            'f(u,v) += δ for forward edges, f(u,v) -= δ for backward edges',
            ''
        );

        for (let i = 0; i < path.length - 1; i++) {
            const u = path[i];
            const v = path[i + 1];
            const edge = graph.getEdge(u, v);
            const reverseEdge = graph.getEdge(v, u);

            if (edge) {
                // Forward edge in original graph
                const oldFlow = edge.flow;
                edge.flow += bottleneck;

                visualizer.addStep(
                    `  ↳ Edge (${u.label}, ${v.label})`,
                    `Forward edge: increase flow by ${bottleneck}`,
                    `f(${u.label},${v.label}) = ${oldFlow} + ${bottleneck} = ${edge.flow}`,
                    `Capacity: ${edge.weight}, Flow: ${edge.flow}, Residual: ${edge.weight - edge.flow}`
                );
            } else if (reverseEdge) {
                // We're using a backward edge (pushing flow back)
                const oldFlow = reverseEdge.flow;
                reverseEdge.flow -= bottleneck;

                visualizer.addStep(
                    `  ↳ Edge (${v.label}, ${u.label}) - BACKWARD`,
                    `Backward edge: decrease flow by ${bottleneck}`,
                    `f(${v.label},${u.label}) = ${oldFlow} - ${bottleneck} = ${reverseEdge.flow}`,
                    ''
                );
            }

            await visualizer.sleep(visualizer.animationSpeed / 3);
        }

        maxFlow += bottleneck;

        // Update edge visuals
        graph.edges.forEach(edge => {
            if (edge.flow > 0) {
                edge.state = 'relaxed'; // Using relaxed for edges with flow
            } else {
                edge.state = 'default';
            }
        });

        // Reset node states
        graph.nodes.forEach(node => {
            if (node !== startNode && node !== targetNode) {
                node.state = 'default';
            }
        });

        visualizer.addStep(
            `End of Iteration ${iteration}`,
            `Flow increased by ${bottleneck}`,
            '',
            `Current Max Flow: ${maxFlow}`
        );

        visualizer.render();
        await visualizer.sleep();
    }

    // Final result - highlight the minimum cut
    const { reachable, cut, cutCapacity } = findMinCut(graph, startNode);

    visualizer.addStep(
        'Algorithm Complete',
        'Ford-Fulkerson algorithm finished.',
        'Max-Flow Min-Cut Theorem: Maximum flow equals minimum cut capacity',
        createFordFulkersonResult(graph, maxFlow, cutCapacity, startNode, targetNode)
    );

    // Highlight the cut
    reachable.forEach(node => {
        node.state = node === startNode ? 'start' : 'visited';
    });

    cut.forEach(edge => {
        edge.state = 'highlight';
    });

    visualizer.updateDistanceTable();
    visualizer.render();
}

function findAugmentingPath(graph, source, sink) {
    // BFS to find path in residual graph
    const visited = new Set();
    const parent = new Map();
    const queue = [source];
    visited.add(source);

    while (queue.length > 0) {
        const current = queue.shift();

        if (current === sink) {
            // Reconstruct path
            const path = [];
            let node = sink;
            while (node) {
                path.unshift(node);
                node = parent.get(node);
            }

            // Find bottleneck
            let bottleneck = Infinity;
            for (let i = 0; i < path.length - 1; i++) {
                const u = path[i];
                const v = path[i + 1];
                const edge = graph.getEdge(u, v);
                const reverseEdge = graph.getEdge(v, u);

                let residual;
                if (edge) {
                    residual = edge.weight - (edge.flow || 0);
                } else if (reverseEdge) {
                    residual = reverseEdge.flow || 0;
                } else {
                    residual = 0;
                }

                bottleneck = Math.min(bottleneck, residual);
            }

            return { path, bottleneck };
        }

        // Check forward edges (residual capacity = capacity - flow)
        for (const { node: neighbor, edge } of graph.getSuccessors(current)) {
            const residual = edge.weight - (edge.flow || 0);
            if (!visited.has(neighbor) && residual > 0) {
                visited.add(neighbor);
                parent.set(neighbor, current);
                queue.push(neighbor);
            }
        }

        // Check backward edges (residual capacity = flow)
        for (const { node: neighbor, edge } of graph.getPredecessors(current)) {
            const residual = edge.flow || 0;
            if (!visited.has(neighbor) && residual > 0) {
                visited.add(neighbor);
                parent.set(neighbor, current);
                queue.push(neighbor);
            }
        }
    }

    return { path: null, bottleneck: 0 };
}

function findMinCut(graph, source) {
    // Find all nodes reachable from source in residual graph
    const reachable = new Set();
    const queue = [source];
    reachable.add(source);

    while (queue.length > 0) {
        const current = queue.shift();

        for (const { node: neighbor, edge } of graph.getSuccessors(current)) {
            const residual = edge.weight - (edge.flow || 0);
            if (!reachable.has(neighbor) && residual > 0) {
                reachable.add(neighbor);
                queue.push(neighbor);
            }
        }

        for (const { node: neighbor, edge } of graph.getPredecessors(current)) {
            const residual = edge.flow || 0;
            if (!reachable.has(neighbor) && residual > 0) {
                reachable.add(neighbor);
                queue.push(neighbor);
            }
        }
    }

    // Find cut edges (from reachable to non-reachable)
    const cut = [];
    let cutCapacity = 0;

    graph.edges.forEach(edge => {
        if (reachable.has(edge.source) && !reachable.has(edge.target)) {
            cut.push(edge);
            cutCapacity += edge.weight;
        }
    });

    return { reachable: Array.from(reachable), cut, cutCapacity };
}

function createFordFulkersonResult(graph, maxFlow, cutCapacity, source, sink) {
    let result = `<strong>Maximum Flow: ${maxFlow}</strong><br>`;
    result += `<strong>Minimum Cut Capacity: ${cutCapacity}</strong><br><br>`;
    result += `<strong>From ${source.label} to ${sink.label}</strong><br><br>`;
    result += '<table class="distance-table" style="width: 100%;">';
    result += '<tr><th>Edge</th><th>Capacity</th><th>Flow</th><th>Residual</th></tr>';

    graph.edges.forEach(edge => {
        const flow = edge.flow || 0;
        const residual = edge.weight - flow;
        result += `<tr>
            <td>(${edge.source.label}, ${edge.target.label})</td>
            <td>${edge.weight}</td>
            <td>${flow}</td>
            <td>${residual}</td>
        </tr>`;
    });

    result += '</table>';
    return result;
}
