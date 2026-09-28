import type { XYPosition } from "@xyflow/react";

const MAX_OFFSET = 80;

// Where to drop a newly added node: the centre of what the user currently sees on the canvas, moved by a
// random ±80px so several new nodes don't land exactly on top of each other.
// `screenToFlowPosition` comes from React Flow's useReactFlow(); `container` is the canvas element.
export function getCenteredRandomPosition(
  screenToFlowPosition: (position: XYPosition) => XYPosition,
  container: HTMLElement
): XYPosition {
  const rect = container.getBoundingClientRect();
  const center = screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  const offset = () => Math.round((Math.random() * 2 - 1) * MAX_OFFSET);
  return { x: center.x + offset(), y: center.y + offset() };
}
