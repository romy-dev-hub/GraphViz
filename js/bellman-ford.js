/**
 * Bellman-Ford Algorithm Implementation
 * For graphs that may have negative weights and cycles
 * Detects negative cycles (absorbing circuits)
 * 
 * Formula: dₓᵏ = min{dₓᵏ⁻¹, min(dᵧᵏ⁻¹ + p(yx))} for all y ∈ Γ⁻(x)
 * Process: Iterate n-1 times over all edges
 * Complexity: O(n³) or O(VE)
 */

async function bellmanFordAlgorithm(visualizer, startNode) {
    const graph = visualizer.graph;
    const n = graph.nodes.length;

    visualizer.addStep(
        'Bellman-Ford Algorithm',
        'Can handle negative edge weights and detects negative cycles.',
        'Iterates (n-1) times over all edges, where n = number of nodes.',
        `n = ${n}, so we need ${n - 1} iterations.`
    );

    await visualizer.sleep();

    // Step 1: Initialize
    graph.nodes.forEach(node => {
        node.distance = Infinity;
        node.predecessor = null;
        node.state = 'default';
    });

    startNode.distance = 0;
    startNode.state = 'start';

    // Keep track of distances at each iteration for display
    const distanceHistory = [];
    distanceHistory.push(graph.nodes.map(n => ({ label: n.label, dist: n.distance })));

    visualizer.addStep(
        'Initialization (k = 0)',
        'Set source distance to 0, all others to infinity.',
        'd⁰ₛ = 0, d⁰ₓ = +∞ for all x ≠ s',
        `d⁰(${startNode.label}) = 0, all other d⁰ = ∞`
    );

    visualizer.updateDistanceTable();
    visualizer.render();
    await visualizer.sleep();

    // Step 2: Relax all edges (n-1) times
    let anyUpdate = false;

    for (let k = 1; k < n; k++) {
        anyUpdate = false;

        visualizer.addStep(
            `Iteration k = ${k}`,
            `Processing all edges (${graph.edges.length} edges total).`,
            `dₓᵏ = min{dₓᵏ⁻¹, min(dᵧᵏ⁻¹ + p(yx))} for all edges (y,x)`,
            `Looking for paths with at most ${k} edges.`
        );

        await visualizer.sleep(visualizer.animationSpeed / 2);

        // Process each edge
        for (const edge of graph.edges) {
            const source = edge.source;
            const target = edge.target;

            if (source.distance === Infinity) continue;

            edge.state = 'highlight';
            target.state = target === startNode ? 'start' : 'current';
            visualizer.render();

            const oldDist = target.distance;
            const newDist = source.distance + edge.weight;
            const improved = newDist < oldDist;

            // Show edge relaxation
            visualizer.addStep(
                `  ↳ Relax edge (${source.label}, ${target.label})`,
                `Check if path through ${source.label} is shorter.`,
                `d${getSubscript(k)}(${target.label}) = min(d${getSubscript(k - 1)}(${target.label}), d${getSubscript(k - 1)}(${source.label}) + p(${source.label},${target.label}))`,
                `= min(${oldDist === Infinity ? '∞' : oldDist}, ${source.distance} + ${edge.weight}) = min(${oldDist === Infinity ? '∞' : oldDist}, ${newDist})` +
                (improved ? ` → Update to ${newDist} ✓` : ' → No change')
            );

            if (improved) {
                target.distance = newDist;
                target.predecessor = source;
                anyUpdate = true;
                edge.state = 'relaxed';
            }

            visualizer.updateDistanceTable();
            await visualizer.sleep(visualizer.animationSpeed / 3);

            edge.state = 'default';
            if (target.state === 'current') {
                target.state = target.predecessor ? 'visited' : 'default';
            }
        }

        visualizer.render();

        // Record distances after this iteration
        distanceHistory.push(graph.nodes.map(n => ({ label: n.label, dist: n.distance })));

        // Show iteration summary
        const distSummary = graph.nodes.map(n =>
            `d${getSubscript(k)}(${n.label})=${n.distance === Infinity ? '∞' : n.distance}`
        ).join(', ');

        visualizer.addStep(
            `End of Iteration k = ${k}`,
            anyUpdate ? 'At least one distance was updated.' : 'No distances were updated.',
            '',
            distSummary
        );

        // Early termination if no updates
        if (!anyUpdate) {
            visualizer.addStep(
                'Early Termination',
                'No updates in this iteration. Algorithm can terminate early.',
                'If no relaxation occurs in an iteration, the distances are final.',
                'Continuing to check for negative cycles...'
            );
            break;
        }

        await visualizer.sleep();
    }

    // Step 3: Check for negative cycles
    visualizer.addStep(
        'Negative Cycle Detection',
        'Check if any edge can still be relaxed. If yes, there is a negative cycle.',
        'If dᵧ + p(yx) < dₓ for any edge (y,x), negative cycle exists.',
        ''
    );

    await visualizer.sleep();

    let hasNegativeCycle = false;
    let cycleEdge = null;

    for (const edge of graph.edges) {
        const source = edge.source;
        const target = edge.target;

        if (source.distance !== Infinity &&
            source.distance + edge.weight < target.distance) {
            hasNegativeCycle = true;
            cycleEdge = edge;
            break;
        }
    }

    if (hasNegativeCycle) {
        visualizer.addStep(
            '⚠️ Negative Cycle Detected!',
            `Found an absorbing circuit (negative cycle) in the graph.`,
            `d(${cycleEdge.source.label}) + p(${cycleEdge.source.label},${cycleEdge.target.label}) < d(${cycleEdge.target.label})`,
            `${cycleEdge.source.distance} + ${cycleEdge.weight} = ${cycleEdge.source.distance + cycleEdge.weight} < ${cycleEdge.target.distance}\n` +
            'Shortest paths are undefined due to the negative cycle!',
            true
        );

        // Highlight the problematic edge
        cycleEdge.state = 'highlight';
        visualizer.render();
    } else {
        visualizer.addStep(
            '✓ No Negative Cycles',
            'All edges checked. No negative cycle found.',
            '',
            'The computed shortest paths are valid.'
        );
    }

    // Show distance table evolution
    visualizer.addStep(
        'Distance Evolution Table',
        'How distances changed through iterations:',
        '',
        createDistanceEvolutionTable(distanceHistory)
    );

    // Final result
    if (!hasNegativeCycle) {
        visualizer.addStep(
            'Algorithm Complete',
            'Bellman-Ford algorithm has finished successfully.',
            '',
            createBellmanFordResult(graph, startNode)
        );

        // Highlight shortest path to target
        const targetNodeId = document.getElementById('target-node')?.value;
        if (targetNodeId) {
            const target = graph.nodes.find(n => n.id === parseInt(targetNodeId));
            if (target && target.distance !== Infinity) {
                visualizer.highlightPath(target);
            }
        }
    }

    // Mark all processed nodes
    graph.nodes.forEach(n => {
        if (n !== startNode && n.distance !== Infinity) {
            n.state = 'visited';
        }
    });

    visualizer.updateDistanceTable();
    visualizer.render();
}

function getSubscript(num) {
    const subscripts = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
    return String(num).split('').map(d => subscripts[parseInt(d)]).join('');
}

function createDistanceEvolutionTable(history) {
    if (history.length === 0) return '';

    let html = '<table class="distance-table" style="font-size: 0.75rem;">';
    html += '<tr><th>k</th>';

    // Header with node labels
    history[0].forEach(({ label }) => {
        html += `<th>d(${label})</th>`;
    });
    html += '</tr>';

    // Each iteration
    history.forEach((row, k) => {
        html += `<tr><td><strong>${k}</strong></td>`;
        row.forEach(({ dist }) => {
            const val = dist === Infinity ? '∞' : dist;
            const cls = dist === Infinity ? 'infinity' : '';
            html += `<td class="${cls}">${val}</td>`;
        });
        html += '</tr>';
    });

    html += '</table>';
    return html;
}

function createBellmanFordResult(graph, startNode) {
    let result = `<strong>Final Shortest Distances from ${startNode.label}:</strong><br>`;
    result += '<br><table class="distance-table" style="width: 100%;">';
    result += '<tr><th>Node</th><th>Distance</th><th>Predecessor</th><th>Path</th></tr>';

    graph.nodes.forEach(node => {
        const dist = node.distance === Infinity ? '∞' : node.distance;
        const pred = node.predecessor ? node.predecessor.label : '-';
        const path = getFullPath(node);
        result += `<tr>
            <td><strong>${node.label}</strong></td>
            <td>${dist}</td>
            <td>${pred}</td>
            <td>${path}</td>
        </tr>`;
    });

    result += '</table>';
    return result;
}

function getFullPath(node) {
    const path = [];
    let current = node;
    let count = 0;
    const maxCount = 100; // Prevent infinite loop in case of cycle

    while (current && count < maxCount) {
        path.unshift(current.label);
        current = current.predecessor;
        count++;
    }

    return path.length > 1 ? path.join(' → ') : '-';
}
