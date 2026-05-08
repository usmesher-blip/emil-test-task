import React, { useState } from 'react';
import { WorkflowNode, WorkflowConnection } from '../types';
import { getConnectionPath } from '../utils/geometry';
import { useWorkflowStore } from '../store/workflowStore';

interface Props {
  connection: WorkflowConnection;
  sourceNode: WorkflowNode;
  targetNode: WorkflowNode;
}

const ConnectionLine: React.FC<Props> = ({ connection, sourceNode, targetNode }) => {
  const removeConnection = useWorkflowStore((s) => s.removeConnection);
  const [hovered, setHovered] = useState(false);
  const path = getConnectionPath(sourceNode, targetNode);

  return (
    <g>
      {/* Wide invisible hit area */}
      <path
        d={path}
        fill="none"
        stroke="transparent"
        strokeWidth={14}
        style={{ cursor: 'pointer' }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={() => removeConnection(connection.id)}
      />
      {/* Visible path */}
      <path
        d={path}
        fill="none"
        stroke={hovered ? '#ef4444' : '#4b5563'}
        strokeWidth={hovered ? 2.5 : 2}
        markerEnd="url(#wf-arrow)"
        style={{ pointerEvents: 'none', transition: 'stroke 0.15s, stroke-width 0.15s' }}
      />
    </g>
  );
};

export default ConnectionLine;
