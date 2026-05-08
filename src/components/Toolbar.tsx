import React from 'react';
import { useWorkflowStore } from '../store/workflowStore';
import { BASIC_NODES, CUSTOM_NODES, getNodeConfig } from '../utils/nodeConfig';
import { NodeType } from '../types';

const INITIAL_NODE_OFFSET = { x: 300, y: 200 };

const Toolbar: React.FC = () => {
  const addNode = useWorkflowStore((s) => s.addNode);

  const handleAdd = (type: NodeType) => {
    const spread = 80;
    const x = INITIAL_NODE_OFFSET.x + (Math.random() - 0.5) * spread;
    const y = INITIAL_NODE_OFFSET.y + (Math.random() - 0.5) * spread;
    addNode(type, x, y);
  };

  return (
    <aside
      style={{
        width: 196,
        flexShrink: 0,
        background: '#111827',
        borderRight: '1px solid #1f2937',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        padding: '12px 8px',
        gap: 20,
      }}
    >
      <Section title="Basic Nodes">
        {BASIC_NODES.map((type) => (
          <NodeButton key={type} type={type} onClick={() => handleAdd(type)} />
        ))}
      </Section>

      <Section title="Insurance Tasks">
        {CUSTOM_NODES.map((type) => (
          <NodeButton key={type} type={type} onClick={() => handleAdd(type)} />
        ))}
      </Section>
    </aside>
  );
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div>
    <div
      style={{
        color: '#6b7280',
        fontSize: 10,
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
        marginBottom: 8,
        paddingLeft: 6,
      }}
    >
      {title}
    </div>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>{children}</div>
  </div>
);

const NodeButton: React.FC<{ type: NodeType; onClick: () => void }> = ({ type, onClick }) => {
  const config = getNodeConfig(type);
  const [hovered, setHovered] = React.useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '7px 10px',
        background: hovered ? '#1f2937' : 'transparent',
        border: '1px solid',
        borderColor: hovered ? '#374151' : 'transparent',
        borderRadius: 6,
        color: '#d1d5db',
        fontSize: 13,
        cursor: 'pointer',
        width: '100%',
        textAlign: 'left',
        transition: 'background 0.12s, border-color 0.12s',
      }}
    >
      {config.icon ? (
        <span style={{ fontSize: 14, width: 18, textAlign: 'center' }}>{config.icon}</span>
      ) : (
        <span
          style={{
            width: 12,
            height: 12,
            borderRadius: config.isCircle ? '50%' : 3,
            background: config.color,
            flexShrink: 0,
            ...(type === 'end'
              ? { boxShadow: `0 0 0 2px #0d1117, 0 0 0 3.5px ${config.color}` }
              : {}),
          }}
        />
      )}
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {config.label}
      </span>
    </button>
  );
};

export default Toolbar;
