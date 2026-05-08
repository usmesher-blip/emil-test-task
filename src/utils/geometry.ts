import { WorkflowNode } from '../types';
import { getNodeConfig } from './nodeConfig';

export function getOutputPort(node: WorkflowNode): { x: number; y: number } {
  const config = getNodeConfig(node.type);
  if (config.isCircle) {
    return { x: node.x + node.width, y: node.y + node.height / 2 };
  }
  return { x: node.x + node.width, y: node.y + node.height / 2 };
}

export function getInputPort(node: WorkflowNode): { x: number; y: number } {
  return { x: node.x, y: node.y + node.height / 2 };
}

export function getConnectionPath(source: WorkflowNode, target: WorkflowNode): string {
  const sp = getOutputPort(source);
  const tp = getInputPort(target);
  const dx = Math.abs(tp.x - sp.x) * 0.5;
  const controlDx = Math.max(dx, 60);
  return `M ${sp.x} ${sp.y} C ${sp.x + controlDx} ${sp.y}, ${tp.x - controlDx} ${tp.y}, ${tp.x} ${tp.y}`;
}

export function getTempConnectionPath(
  source: WorkflowNode,
  targetX: number,
  targetY: number,
): string {
  const sp = getOutputPort(source);
  const dx = Math.abs(targetX - sp.x) * 0.5;
  const controlDx = Math.max(dx, 60);
  return `M ${sp.x} ${sp.y} C ${sp.x + controlDx} ${sp.y}, ${targetX - controlDx} ${targetY}, ${targetX} ${targetY}`;
}

export function hitTestNode(node: WorkflowNode, x: number, y: number): boolean {
  const config = getNodeConfig(node.type);
  if (config.isCircle) {
    const cx = node.x + node.width / 2;
    const cy = node.y + node.height / 2;
    const r = node.width / 2;
    return Math.hypot(x - cx, y - cy) <= r;
  }
  return x >= node.x && x <= node.x + node.width && y >= node.y && y <= node.y + node.height;
}
