/**
 * Main JavaScript - Utility functions and initialization
 */

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Add intersection observer for animations
const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.1
};

const animateOnScroll = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('animate-in');
        }
    });
}, observerOptions);

// Observe all cards for animation
document.querySelectorAll('.card').forEach(card => {
    animateOnScroll.observe(card);
});

// Add CSS for scroll animations dynamically
const style = document.createElement('style');
style.textContent = `
    .card {
        opacity: 0;
        transform: translateY(20px);
        transition: opacity 0.5s ease, transform 0.5s ease;
    }
    
    .card.animate-in {
        opacity: 1;
        transform: translateY(0);
    }
    
    .algorithm-card:nth-child(1) { transition-delay: 0.1s; }
    .algorithm-card:nth-child(2) { transition-delay: 0.2s; }
    .algorithm-card:nth-child(3) { transition-delay: 0.3s; }
    
    .feature-card:nth-child(1) { transition-delay: 0.1s; }
    .feature-card:nth-child(2) { transition-delay: 0.15s; }
    .feature-card:nth-child(3) { transition-delay: 0.2s; }
    .feature-card:nth-child(4) { transition-delay: 0.25s; }
    .feature-card:nth-child(5) { transition-delay: 0.3s; }
    .feature-card:nth-child(6) { transition-delay: 0.35s; }
`;
document.head.appendChild(style);

// Keyboard shortcuts for visualizer
document.addEventListener('keydown', (e) => {
    // Only on visualizer page
    if (!window.visualizer) return;

    switch (e.key) {
        case ' ': // Space - Run/Pause
            e.preventDefault();
            if (window.visualizer.isRunning) {
                window.visualizer.togglePause();
            } else {
                document.getElementById('btn-run')?.click();
            }
            break;
        case 'r': // R - Reset
            if (!e.ctrlKey && !e.metaKey) {
                document.getElementById('btn-reset')?.click();
            }
            break;
        case 's': // S - Step
            if (!e.ctrlKey && !e.metaKey) {
                document.getElementById('btn-step')?.click();
            }
            break;
        case 'Escape': // Escape - Close modal
            document.getElementById('weight-modal')?.classList.remove('active');
            break;
    }
});

// Helper function to format numbers with subscripts
function formatSubscript(num) {
    const subscripts = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
    return String(num).split('').map(d => subscripts[parseInt(d)] || d).join('');
}

// Helper function to format superscripts
function formatSuperscript(num) {
    const superscripts = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];
    return String(num).split('').map(d => superscripts[parseInt(d)] || d).join('');
}

// Print-friendly mode
function printResults() {
    window.print();
}

// Export graph as JSON
function exportGraph() {
    if (!window.visualizer) return null;

    const graph = window.visualizer.graph;
    const data = {
        nodes: graph.nodes.map(n => ({
            id: n.id,
            label: n.label,
            x: n.x,
            y: n.y
        })),
        edges: graph.edges.map(e => ({
            source: e.source.id,
            target: e.target.id,
            weight: e.weight
        })),
        directed: graph.directed
    };

    return JSON.stringify(data, null, 2);
}

// Import graph from JSON
function importGraph(jsonString) {
    if (!window.visualizer) return;

    try {
        const data = JSON.parse(jsonString);
        const graph = window.visualizer.graph;

        graph.clear();
        graph.directed = data.directed;

        // Create nodes
        const nodeMap = new Map();
        data.nodes.forEach(n => {
            const node = graph.addNode(n.x, n.y);
            nodeMap.set(n.id, node);
        });

        // Create edges
        data.edges.forEach(e => {
            const source = nodeMap.get(e.source);
            const target = nodeMap.get(e.target);
            if (source && target) {
                graph.addEdge(source, target, e.weight);
            }
        });

        window.visualizer.updateNodeSelectors();
        window.visualizer.updateDistanceTable();
        window.visualizer.render();

        return true;
    } catch (error) {
        console.error('Failed to import graph:', error);
        return false;
    }
}

// Console welcome message
console.log('%c📊 Graph Algorithm Visualizer', 'font-size: 20px; font-weight: bold; color: #6366f1;');
console.log('%cBuilt for learning shortest path algorithms', 'font-size: 12px; color: #a0a0b0;');
console.log('%cKeyboard shortcuts: Space (run/pause), R (reset), S (step)', 'font-size: 11px; color: #6b6b7b;');

// Mobile Menu Toggle
const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
const navLinks = document.querySelector('.nav-links');

if (mobileMenuBtn && navLinks) {
    mobileMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        mobileMenuBtn.classList.toggle('active');
        navLinks.classList.toggle('active');
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
        if (navLinks.classList.contains('active') &&
            !navLinks.contains(e.target) &&
            !mobileMenuBtn.contains(e.target)) {
            mobileMenuBtn.classList.remove('active');
            navLinks.classList.remove('active');
        }
    });

    // Close menu when a link is clicked
    navLinks.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            mobileMenuBtn.classList.remove('active');
            navLinks.classList.remove('active');
        });
    });
}
