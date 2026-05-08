import React, { useRef, useState, useCallback, useEffect } from 'react';
import { useWorkflowStore } from '../store/workflowStore';
import { WorkflowNode } from '../types';
import { getOutputPort, getTempConnectionPath } from '../utils/geometry';
import NodeShape from './NodeShape';
import ConnectionLine from './ConnectionLine';

interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

interface DragState {
  type: 'node' | 'canvas';
  nodeId?: string;
  offsetX: number;
  offsetY: number;
}

interface ConnectingState {
  sourceId: string;
  currentX: number;
  currentY: number;
}

const GRID_SIZE = 24;
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 3;

const Canvas: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [viewport, setViewport] = useState<Viewport>({ x: 60, y: 60, zoom: 1 });
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  dragRef.current = drag;

  const [connecting, setConnecting] = useState<ConnectingState | null>(null);
  const connectingRef = useRef<ConnectingState | null>(null);
  connectingRef.current = connecting;

  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  const { nodes, connections, selectedNodeId, moveNode, addConnection, selectNode, removeNode } =
    useWorkflowStore();

  const toCanvasCoords = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const rect = svgRef.current!.getBoundingClientRect();
      const vp = viewportRef.current;
      return {
        x: (clientX - rect.left - vp.x) / vp.zoom,
        y: (clientY - rect.top - vp.y) / vp.zoom,
      };
    },
    [],
  );

  // Non-passive wheel listener for zoom
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const handler = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      const factor = e.deltaY > 0 ? 0.9 : 1.1;
      const prev = viewportRef.current;
      const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prev.zoom * factor));
      setViewport({
        zoom: newZoom,
        x: mouseX - (mouseX - prev.x) * (newZoom / prev.zoom),
        y: mouseY - (mouseY - prev.y) * (newZoom / prev.zoom),
      });
    };
    svg.addEventListener('wheel', handler, { passive: false });
    return () => svg.removeEventListener('wheel', handler);
  }, []);

  // Global keydown for delete/escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setConnecting(null);
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && !isInputFocused()) {
        const { selectedNodeId } = useWorkflowStore.getState();
        if (selectedNodeId) removeNode(selectedNodeId);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [removeNode]);

  const handleSvgMouseDown = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      if (e.target !== svgRef.current && !(e.target as SVGElement).dataset.bg) return;
      if (connectingRef.current) {
        setConnecting(null);
        return;
      }
      selectNode(null);
      const vp = viewportRef.current;
      setDrag({
        type: 'canvas',
        offsetX: e.clientX - vp.x,
        offsetY: e.clientY - vp.y,
      });
    },
    [selectNode],
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const currentDrag = dragRef.current;
      const currentConnecting = connectingRef.current;

      if (currentConnecting) {
        const coords = toCanvasCoords(e.clientX, e.clientY);
        setConnecting((prev) =>
          prev ? { ...prev, currentX: coords.x, currentY: coords.y } : null,
        );
        return;
      }

      if (!currentDrag) return;

      if (currentDrag.type === 'canvas') {
        setViewport((prev) => ({
          ...prev,
          x: e.clientX - currentDrag.offsetX,
          y: e.clientY - currentDrag.offsetY,
        }));
      } else if (currentDrag.type === 'node' && currentDrag.nodeId) {
        const coords = toCanvasCoords(e.clientX, e.clientY);
        moveNode(currentDrag.nodeId, coords.x - currentDrag.offsetX, coords.y - currentDrag.offsetY);
      }
    },
    [toCanvasCoords, moveNode],
  );

  const handleMouseUp = useCallback(() => {
    setDrag(null);
  }, []);

  const handleNodeMouseDown = useCallback(
    (e: React.MouseEvent, node: WorkflowNode) => {
      e.stopPropagation();

      if (connectingRef.current) {
        addConnection(connectingRef.current.sourceId, node.id);
        setConnecting(null);
        return;
      }

      selectNode(node.id);
      const coords = toCanvasCoords(e.clientX, e.clientY);
      setDrag({
        type: 'node',
        nodeId: node.id,
        offsetX: coords.x - node.x,
        offsetY: coords.y - node.y,
      });
    },
    [toCanvasCoords, selectNode, addConnection],
  );

  const handlePortClick = useCallback(
    (e: React.MouseEvent, node: WorkflowNode) => {
      e.stopPropagation();
      if (connectingRef.current) {
        addConnection(connectingRef.current.sourceId, node.id);
        setConnecting(null);
        return;
      }
      const port = getOutputPort(node);
      setConnecting({ sourceId: node.id, currentX: port.x, currentY: port.y });
    },
    [addConnection],
  );

  const sourceNode = connecting ? nodes.find((n) => n.id === connecting.sourceId) : null;
  const { x: panX, y: panY, zoom } = viewport;

  return (
    <svg
      ref={svgRef}
      style={{
        width: '100%',
        height: '100%',
        background: '#0d1117',
        cursor: connecting ? 'crosshair' : drag?.type === 'canvas' ? 'grabbing' : 'default',
        userSelect: 'none',
        display: 'block',
      }}
      onMouseDown={handleSvgMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      <defs>
        <marker id="wf-arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
          <polygon points="0 0, 10 3.5, 0 7" fill="#4b5563" />
        </marker>
        <marker
          id="wf-arrow-temp"
          markerWidth="10"
          markerHeight="7"
          refX="9"
          refY="3.5"
          orient="auto"
        >
          <polygon points="0 0, 10 3.5, 0 7" fill="#6b7280" />
        </marker>
        {/* Dot grid pattern */}
        <pattern
          id="wf-grid"
          width={GRID_SIZE}
          height={GRID_SIZE}
          patternUnits="userSpaceOnUse"
          patternTransform={`translate(${panX % (GRID_SIZE * zoom)} ${panY % (GRID_SIZE * zoom)}) scale(${zoom})`}
        >
          <circle cx={GRID_SIZE / 2} cy={GRID_SIZE / 2} r="0.8" fill="#1f2937" />
        </pattern>
      </defs>

      {/* Background */}
      <rect width="100%" height="100%" fill="url(#wf-grid)" data-bg="true" />

      <g transform={`translate(${panX} ${panY}) scale(${zoom})`}>
        {/* Connections (rendered below nodes) */}
        {connections.map((conn) => {
          const src = nodes.find((n) => n.id === conn.sourceId);
          const tgt = nodes.find((n) => n.id === conn.targetId);
          if (!src || !tgt) return null;
          return (
            <ConnectionLine key={conn.id} connection={conn} sourceNode={src} targetNode={tgt} />
          );
        })}

        {/* Temporary connection line while drawing */}
        {connecting && sourceNode && (
          <path
            d={getTempConnectionPath(sourceNode, connecting.currentX, connecting.currentY)}
            fill="none"
            stroke="#6b7280"
            strokeWidth={2}
            strokeDasharray="6 4"
            markerEnd="url(#wf-arrow-temp)"
            style={{ pointerEvents: 'none' }}
          />
        )}

        {/* Nodes */}
        {nodes.map((node) => (
          <NodeShape
            key={node.id}
            node={node}
            isSelected={selectedNodeId === node.id}
            isHovered={hoveredNodeId === node.id}
            isConnecting={!!connecting}
            onMouseDown={handleNodeMouseDown}
            onPortClick={handlePortClick}
            onHoverChange={setHoveredNodeId}
          />
        ))}
      </g>

      {/* HUD */}
      <text x={14} y={22} fill="#374151" fontSize={11} fontFamily="monospace">
        {Math.round(zoom * 100)}%
      </text>
      {connecting && (
        <text x={14} y={38} fill="#f59e0b" fontSize={11} fontFamily="monospace">
          Click a node to connect • Esc to cancel
        </text>
      )}
    </svg>
  );
};

function isInputFocused(): boolean {
  const el = document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement;
}

export default Canvas;
