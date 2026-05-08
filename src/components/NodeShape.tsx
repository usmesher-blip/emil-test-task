import React from 'react';
import { WorkflowNode } from '../types';
import { getNodeConfig } from '../utils/nodeConfig';
import { getOutputPort, getInputPort } from '../utils/geometry';

interface Props {
  node: WorkflowNode;
  isSelected: boolean;
  isHovered: boolean;
  isConnecting: boolean;
  onMouseDown: (e: React.MouseEvent, node: WorkflowNode) => void;
  onPortClick: (e: React.MouseEvent, node: WorkflowNode) => void;
  onHoverChange: (id: string | null) => void;
}

const PORT_RADIUS = 6;
const SELECTED_COLOR = '#f59e0b';

const NodeShape: React.FC<Props> = ({
  node,
  isSelected,
  isHovered,
  isConnecting,
  onMouseDown,
  onPortClick,
  onHoverChange,
}) => {
  const config = getNodeConfig(node.type);
  const outputPort = getOutputPort(node);
  const inputPort = getInputPort(node);
  const showPorts = isHovered || isSelected;
  const strokeColor = isSelected ? SELECTED_COLOR : 'rgba(255,255,255,0.15)';
  const strokeWidth = isSelected ? 2.5 : 1.5;
  const glow = isSelected ? `drop-shadow(0 0 8px ${SELECTED_COLOR}88)` : undefined;

  const handleMouseDown = (e: React.MouseEvent) => onMouseDown(e, node);
  const handlePortMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    onPortClick(e, node);
  };

  const renderPorts = () => (
    <>
      {/* Input port — shown when connecting so user can target it */}
      {(showPorts || isConnecting) && (
        <circle
          cx={inputPort.x}
          cy={inputPort.y}
          r={PORT_RADIUS}
          fill="#111827"
          stroke="#4b5563"
          strokeWidth={2}
          style={{ cursor: 'crosshair' }}
          onMouseDown={handlePortMouseDown}
        />
      )}
      {/* Output port — only shown on hover/select */}
      {showPorts && (
        <circle
          cx={outputPort.x}
          cy={outputPort.y}
          r={PORT_RADIUS}
          fill="#111827"
          stroke="#22d3ee"
          strokeWidth={2}
          style={{ cursor: 'crosshair' }}
          onMouseDown={handlePortMouseDown}
        />
      )}
    </>
  );

  if (config.isCircle) {
    const r = node.width / 2;
    const cx = node.x + r;
    const cy = node.y + r;
    const isEnd = node.type === 'end';

    return (
      <g
        data-node-id={node.id}
        onMouseDown={handleMouseDown}
        onMouseEnter={() => onHoverChange(node.id)}
        onMouseLeave={() => onHoverChange(null)}
        style={{ cursor: 'move' }}
      >
        {/* Outer ring for End node */}
        {isEnd && (
          <circle
            cx={cx}
            cy={cy}
            r={r + 5}
            fill="none"
            stroke={isSelected ? SELECTED_COLOR : config.color}
            strokeWidth={3}
          />
        )}
        {/* Drop shadow */}
        <circle cx={cx + 2} cy={cy + 3} r={r} fill="rgba(0,0,0,0.35)" />
        {/* Main circle */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={config.color}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          filter={glow}
        />
        <text
          x={cx}
          y={cy + 4}
          textAnchor="middle"
          fill={config.textColor}
          fontSize={12}
          fontFamily="system-ui, sans-serif"
          fontWeight="700"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {node.label}
        </text>
        {renderPorts()}
      </g>
    );
  }

  // Rectangle node
  const isCustom = config.category === 'custom';
  const iconX = node.x + 14;
  const textX = config.icon ? node.x + 36 : node.x + node.width / 2;
  const textAnchor = config.icon ? 'start' : 'middle';

  // Two lines: label on top, taskName below (for custom nodes with overridden taskName)
  const showSubtitle = isCustom && node.taskName && node.taskName !== node.label;
  const labelY = node.y + node.height / 2 + (showSubtitle ? -5 : 5);
  const subtitleY = node.y + node.height / 2 + 11;

  return (
    <g
      data-node-id={node.id}
      onMouseDown={handleMouseDown}
      onMouseEnter={() => onHoverChange(node.id)}
      onMouseLeave={() => onHoverChange(null)}
      style={{ cursor: 'move' }}
    >
      {/* Drop shadow */}
      <rect
        x={node.x + 3}
        y={node.y + 4}
        width={node.width}
        height={node.height}
        rx={8}
        fill="rgba(0,0,0,0.35)"
      />
      {/* Main rect */}
      <rect
        x={node.x}
        y={node.y}
        width={node.width}
        height={node.height}
        rx={8}
        fill={config.color}
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        filter={glow}
      />
      {/* Subtle top highlight for custom nodes */}
      {isCustom && (
        <rect
          x={node.x}
          y={node.y}
          width={node.width}
          height={8}
          rx={8}
          fill="rgba(255,255,255,0.12)"
          style={{ pointerEvents: 'none' }}
        />
      )}

      {/* Icon */}
      {config.icon && (
        <text
          x={iconX}
          y={node.y + node.height / 2 + 6}
          fontSize={16}
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {config.icon}
        </text>
      )}

      {/* Primary label */}
      <text
        x={textX}
        y={labelY}
        textAnchor={textAnchor}
        fill={config.textColor}
        fontSize={13}
        fontFamily="system-ui, sans-serif"
        fontWeight="600"
        style={{ pointerEvents: 'none', userSelect: 'none' }}
      >
        {node.label}
      </text>

      {/* Task name subtitle */}
      {showSubtitle && (
        <text
          x={textX}
          y={subtitleY}
          textAnchor={textAnchor}
          fill="rgba(255,255,255,0.65)"
          fontSize={10}
          fontFamily="system-ui, sans-serif"
          style={{ pointerEvents: 'none', userSelect: 'none' }}
        >
          {node.taskName && node.taskName.length > 20
            ? node.taskName.slice(0, 20) + '…'
            : node.taskName}
        </text>
      )}

      {renderPorts()}
    </g>
  );
};

export default NodeShape;
