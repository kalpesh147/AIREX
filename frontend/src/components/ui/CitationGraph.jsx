import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

const CitationGraph = ({ data, onNodeClick }) => {
  const svgRef = useRef(null);
  const [selectedNode, setSelectedNode] = useState(null);
  const [hoveredNode, setHoveredNode] = useState(null);

  useEffect(() => {
    if (!data || !data.nodes || !svgRef.current) return;

    const svg = svgRef.current;
    const width = svg.clientWidth;
    const height = svg.clientHeight;

    // Clear previous content
    svg.innerHTML = '';

    // Create SVG elements
    const svgNS = "http://www.w3.org/2000/svg";
    
    // Calculate positions using simple force-directed layout simulation
    const nodes = data.nodes.map((node, i) => ({
      ...node,
      x: width / 2 + Math.random() * 200 - 100,
      y: height / 2 + Math.random() * 200 - 100,
      vx: 0,
      vy: 0,
      radius: Math.min(30 + (node.citations_count || 10) / 10, 60)
    }));

    const edges = data.edges || [];

    // Simple physics simulation
    const simulate = () => {
      // Repulsion between nodes
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].x - nodes[i].x;
          const dy = nodes[j].y - nodes[i].y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = (nodes[i].radius + nodes[j].radius + 50) / dist;
          
          nodes[i].vx -= (dx / dist) * force * 0.1;
          nodes[i].vy -= (dy / dist) * force * 0.1;
          nodes[j].vx += (dx / dist) * force * 0.1;
          nodes[j].vy += (dy / dist) * force * 0.1;
        }
      }

      // Attraction along edges
      edges.forEach(edge => {
        const source = nodes.find(n => n.id === edge.source);
        const target = nodes.find(n => n.id === edge.target);
        if (source && target) {
          const dx = target.x - source.x;
          const dy = target.y - source.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = (dist - 100) * 0.01;
          
          source.vx += (dx / dist) * force;
          source.vy += (dy / dist) * force;
          target.vx -= (dx / dist) * force;
          target.vy -= (dy / dist) * force;
        }
      });

      // Center force
      nodes.forEach(node => {
        const dx = width / 2 - node.x;
        const dy = height / 2 - node.y;
        node.vx += dx * 0.001;
        node.vy += dy * 0.001;
      });

      // Apply velocity and damping
      nodes.forEach(node => {
        node.x += node.vx;
        node.y += node.vy;
        node.vx *= 0.9;
        node.vy *= 0.9;

        // Keep in bounds
        node.x = Math.max(node.radius, Math.min(width - node.radius, node.x));
        node.y = Math.max(node.radius, Math.min(height - node.radius, node.y));
      });
    };

    // Run simulation
    for (let i = 0; i < 100; i++) {
      simulate();
    }

    // Draw edges
    const edgesGroup = document.createElementNS(svgNS, 'g');
    edgesGroup.setAttribute('class', 'edges');
    
    edges.forEach(edge => {
      const source = nodes.find(n => n.id === edge.source);
      const target = nodes.find(n => n.id === edge.target);
      if (source && target) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', source.x);
        line.setAttribute('y1', source.y);
        line.setAttribute('x2', target.x);
        line.setAttribute('y2', target.y);
        line.setAttribute('stroke', 'rgba(139, 92, 246, 0.3)');
        line.setAttribute('stroke-width', '2');
        edgesGroup.appendChild(line);
      }
    });
    svg.appendChild(edgesGroup);

    // Draw nodes
    const nodesGroup = document.createElementNS(svgNS, 'g');
    nodesGroup.setAttribute('class', 'nodes');

    nodes.forEach((node, i) => {
      const group = document.createElementNS(svgNS, 'g');
      group.setAttribute('class', 'node-group');
      group.style.cursor = 'pointer';

      // Node circle
      const circle = document.createElementNS(svgNS, 'circle');
      circle.setAttribute('cx', node.x);
      circle.setAttribute('cy', node.y);
      circle.setAttribute('r', node.radius);
      circle.setAttribute('fill', `hsl(${(i * 137.5) % 360}, 70%, 60%)`);
      circle.setAttribute('stroke', 'white');
      circle.setAttribute('stroke-width', '3');
      circle.style.transition = 'all 0.3s';

      // Node label
      const text = document.createElementNS(svgNS, 'text');
      text.setAttribute('x', node.x);
      text.setAttribute('y', node.y + node.radius + 15);
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('fill', 'white');
      text.setAttribute('font-size', '12');
      text.setAttribute('font-weight', 'bold');
      text.textContent = node.title.slice(0, 20) + '...';

      // Interaction handlers
      group.addEventListener('mouseenter', () => {
        circle.setAttribute('stroke-width', '5');
        circle.setAttribute('filter', 'drop-shadow(0 0 10px rgba(139, 92, 246, 0.8))');
        setHoveredNode(node);
      });

      group.addEventListener('mouseleave', () => {
        circle.setAttribute('stroke-width', '3');
        circle.setAttribute('filter', 'none');
        setHoveredNode(null);
      });

      group.addEventListener('click', () => {
        setSelectedNode(node);
        if (onNodeClick) onNodeClick(node);
      });

      group.appendChild(circle);
      group.appendChild(text);
      nodesGroup.appendChild(group);
    });

    svg.appendChild(nodesGroup);

  }, [data, onNodeClick]);

  return (
    <div className="relative w-full h-full">
      <svg
        ref={svgRef}
        className="w-full h-full"
        style={{ minHeight: '500px' }}
      />
      
      {/* Tooltip */}
      {hoveredNode && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-4 left-4 p-4 rounded-lg bg-slate-900/95 border border-purple-500/50 max-w-sm"
        >
          <h4 className="font-semibold text-white mb-2">{hoveredNode.title}</h4>
          <p className="text-xs text-gray-300 mb-2">
            {hoveredNode.authors?.slice(0, 3).join(', ')}
          </p>
          <div className="flex gap-2 text-xs">
            <span className="px-2 py-1 rounded bg-purple-500/20 text-purple-300">
              {hoveredNode.year || 'N/A'}
            </span>
            <span className="px-2 py-1 rounded bg-blue-500/20 text-blue-300">
              📚 {hoveredNode.citations_count || 0} citations
            </span>
          </div>
        </motion.div>
      )}

      {/* Legend */}
      <div className="absolute bottom-4 right-4 p-3 rounded-lg bg-slate-900/95 border border-purple-500/30">
        <h4 className="text-xs font-semibold text-white mb-2">Legend</h4>
        <div className="space-y-1 text-xs text-gray-300">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-purple-500"></div>
            <span>Paper Node</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-0.5 bg-purple-500/50"></div>
            <span>Citation Link</span>
          </div>
          <div className="text-xs text-gray-400 mt-2">
            Size = Citation count<br/>
            Click node for details
          </div>
        </div>
      </div>
    </div>
  );
};

export default CitationGraph;