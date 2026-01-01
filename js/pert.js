/**
 * PERT/CPM Algorithm Implementation (Critical Path Method)
 * For project scheduling - finds earliest/latest start times and critical path
 * 
 * Formulas:
 * - Earliest Start: ti = max(tj + duration_j) for all predecessors j
 * - Latest Start: ti_bar = min(tk_bar - duration_i) for all successors k
 * - Total Slack: Mi = ti_bar - ti
 * - Critical tasks have zero slack
 * 
 * Complexity: O(n²)
 */

async function pertAlgorithm(visualizer, startNode) {
    const graph = visualizer.graph;

    // Check if graph is a DAG
    if (!graph.isDAG()) {
        visualizer.addStep(
            'Error: Not a DAG',
            'PERT/CPM requires a Directed Acyclic Graph (no cycles).',
            '',
            'The graph contains a cycle. Please remove the cycle and try again.',
            true
        );
        return;
    }

    visualizer.addStep(
        'PERT/CPM Initialization',
        'Starting Critical Path Method for project scheduling.',
        'Objective: Find earliest/latest start times and identify critical tasks.',
        `Source node: ${startNode.label} (project start)`
    );

    await visualizer.sleep();

    // Get topological order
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
        'Tasks are processed in topological order.',
        'Order: ' + orderedNodes.map(n => n.label).join(' → '),
        ''
    );

    await visualizer.sleep();

    // PHASE 1: Calculate Earliest Start Times (Forward Pass)
    visualizer.addStep(
        'Phase 1: Forward Pass',
        'Calculate Earliest Start Time (ES) for each task.',
        'ES(i) = max{ES(j) + duration(j)} for all predecessors j',
        'Starting from source with ES = 0'
    );

    // Initialize
    graph.nodes.forEach(node => {
        node.distance = -Infinity; // Using distance as earliest start
        node.latestStart = Infinity;
        node.slack = 0;
        node.predecessor = null;
        node.state = 'default';
    });

    startNode.distance = 0;
    startNode.state = 'start';

    visualizer.updateDistanceTable();
    visualizer.render();
    await visualizer.sleep();

    // Forward pass
    for (const node of orderedNodes) {
        node.state = 'current';
        visualizer.render();

        const predecessors = graph.getPredecessors(node);

        if (predecessors.length === 0) {
            node.distance = 0;
            visualizer.addStep(
                `ES(${node.label}) = 0`,
                `${node.label} has no predecessors, so earliest start is 0.`,
                '',
                ''
            );
        } else {
            let maxTime = -Infinity;
            let criticalPred = null;

            for (const { node: pred, edge } of predecessors) {
                edge.state = 'highlight';
                visualizer.render();

                const finishTime = pred.distance + edge.weight;

                visualizer.addStep(
                    `  ↳ Check predecessor ${pred.label}`,
                    `Finish time of ${pred.label} = ES(${pred.label}) + duration`,
                    `ES(${node.label}) = max(ES(${node.label}), ES(${pred.label}) + d)`,
                    `= max(${maxTime === -Infinity ? '-∞' : maxTime}, ${pred.distance} + ${edge.weight}) = max(${maxTime === -Infinity ? '-∞' : maxTime}, ${finishTime})`
                );

                if (finishTime > maxTime) {
                    maxTime = finishTime;
                    criticalPred = pred;
                }

                edge.state = 'default';
                await visualizer.sleep(visualizer.animationSpeed / 3);
            }

            node.distance = maxTime;
            node.predecessor = criticalPred;

            visualizer.addStep(
                `ES(${node.label}) = ${maxTime}`,
                `Earliest start time for ${node.label} is ${maxTime}.`,
                '',
                ''
            );
        }

        node.state = 'visited';
        visualizer.updateDistanceTable();
        await visualizer.sleep();
    }

    // Find project duration (max earliest finish time)
    const projectDuration = Math.max(...graph.nodes.map(n => {
        const successors = graph.getSuccessors(n);
        if (successors.length === 0) {
            // This is an end node, add its duration (use outgoing edge or 0)
            return n.distance;
        }
        return n.distance;
    }));

    // Find actual end time considering durations
    let endTime = 0;
    graph.nodes.forEach(node => {
        const successors = graph.getSuccessors(node);
        successors.forEach(({ edge }) => {
            const finishTime = node.distance + edge.weight;
            if (finishTime > endTime) endTime = finishTime;
        });
        if (successors.length === 0 && node.distance > endTime) {
            endTime = node.distance;
        }
    });

    visualizer.addStep(
        'Forward Pass Complete',
        `Project duration (earliest completion): ${endTime}`,
        '',
        'Now performing backward pass for latest start times.'
    );

    await visualizer.sleep();

    // PHASE 2: Calculate Latest Start Times (Backward Pass)
    visualizer.addStep(
        'Phase 2: Backward Pass',
        'Calculate Latest Start Time (LS) for each task.',
        'LS(i) = min{LS(k) - duration(i,k)} for all successors k',
        'Starting from end nodes with LS = project duration'
    );

    // Initialize end nodes
    const reversedOrder = [...orderedNodes].reverse();

    for (const node of reversedOrder) {
        node.state = 'current';
        visualizer.render();

        const successors = graph.getSuccessors(node);

        if (successors.length === 0) {
            // End node
            node.latestStart = node.distance; // Use its own ES as LS for simplicity
            visualizer.addStep(
                `LS(${node.label}) = ${node.latestStart}`,
                `${node.label} is an end node.`,
                '',
                ''
            );
        } else {
            let minTime = Infinity;

            for (const { node: succ, edge } of successors) {
                edge.state = 'highlight';
                visualizer.render();

                const latestFinish = succ.latestStart - edge.weight;

                visualizer.addStep(
                    `  ↳ Check successor ${succ.label}`,
                    `Latest start to meet ${succ.label} = LS(${succ.label}) - duration`,
                    `LS(${node.label}) = min(LS(${node.label}), LS(${succ.label}) - d)`,
                    `= min(${minTime === Infinity ? '∞' : minTime}, ${succ.latestStart} - ${edge.weight}) = min(${minTime === Infinity ? '∞' : minTime}, ${latestFinish})`
                );

                if (latestFinish < minTime) {
                    minTime = latestFinish;
                }

                edge.state = 'default';
                await visualizer.sleep(visualizer.animationSpeed / 3);
            }

            node.latestStart = minTime;

            visualizer.addStep(
                `LS(${node.label}) = ${minTime}`,
                `Latest start time for ${node.label} is ${minTime}.`,
                '',
                ''
            );
        }

        // Calculate slack
        node.slack = node.latestStart - node.distance;

        node.state = 'visited';
        visualizer.updateDistanceTable();
        await visualizer.sleep();
    }

    // PHASE 3: Identify Critical Path
    visualizer.addStep(
        'Phase 3: Identify Critical Tasks',
        'Tasks with zero slack are critical - any delay affects project completion.',
        'Slack (Mi) = LS(i) - ES(i)',
        ''
    );

    const criticalTasks = [];

    for (const node of orderedNodes) {
        const isCritical = node.slack === 0;

        if (isCritical) {
            criticalTasks.push(node);
            node.state = 'path';
        }

        visualizer.addStep(
            `${node.label}: Slack = ${node.slack}`,
            isCritical ? '⚠️ CRITICAL TASK - Zero slack!' : 'Non-critical task, has flexibility.',
            `M(${node.label}) = LS(${node.label}) - ES(${node.label}) = ${node.latestStart} - ${node.distance}`,
            `= ${node.slack}${isCritical ? ' → Critical!' : ''}`
        );
    }

    // Highlight critical path edges
    for (let i = 0; i < criticalTasks.length - 1; i++) {
        const current = criticalTasks[i];
        const next = criticalTasks[i + 1];
        const edge = graph.getEdge(current, next);
        if (edge) edge.state = 'path';
    }

    visualizer.render();

    // Final summary
    visualizer.addStep(
        'Algorithm Complete',
        'PERT/CPM analysis finished.',
        '',
        createPertResult(graph, criticalTasks, endTime)
    );

    visualizer.updateDistanceTable();
}

function createPertResult(graph, criticalTasks, projectDuration) {
    let result = `<strong>Project Duration: ${projectDuration}</strong><br><br>`;
    result += `<strong>Critical Path:</strong> ${criticalTasks.map(n => n.label).join(' → ')}<br><br>`;
    result += '<table class="distance-table" style="width: 100%;">';
    result += '<tr><th>Task</th><th>ES</th><th>LS</th><th>Slack</th><th>Critical</th></tr>';

    graph.nodes.forEach(node => {
        const isCritical = node.slack === 0;
        result += `<tr>
            <td><strong>${node.label}</strong></td>
            <td>${node.distance}</td>
            <td>${node.latestStart}</td>
            <td>${node.slack}</td>
            <td style="color: ${isCritical ? 'var(--error)' : 'var(--success)'}">${isCritical ? 'Yes' : 'No'}</td>
        </tr>`;
    });

    result += '</table>';
    return result;
}
