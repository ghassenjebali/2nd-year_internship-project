import React, { useRef, useCallback } from "react";
import { Group, Path, Circle } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";

export interface Point {
    x: number;
    y: number;
}

interface Element {
    id: string;
    x: number;
    y: number;
    width?: number;
    height?: number;
}

interface Line {
    id: string;
    startElementId: string;
    endElementId: string;
    connectionType: "bezier" | "orthogonal";
    orthogonalPoints?: Point[];
    style: {
        stroke: string;
        strokeWidth: number;
        strokeDasharray?: string;
        timestamp?: number;
    };
}

interface UltimateConnectionLineProps {
    line: Line;
    elements: Element[];
    isSelected: boolean;
    isControlPointSelected: boolean;
    selectedPointIndex: number | null;
    onSelect: () => void;
    onContextMenu: (e: KonvaEventObject<PointerEvent>) => void;
    onControlPointSelect: (lineId: string) => void;
    onControlPointDrag: (lineId: string, point: Point) => void;
    onAddPoint: (lineId: string, point: Point) => void;
    onPointDrag: (lineId: string, index: number, point: Point) => void;
}

const UltimateConnectionLine: React.FC<UltimateConnectionLineProps> = ({
                                                                           line,
                                                                           elements,
                                                                           isSelected,
                                                                           isControlPointSelected,
                                                                           onSelect,
                                                                           onContextMenu,
                                                                           onControlPointSelect,
                                                                           onAddPoint,
                                                                           onPointDrag,
                                                                       }) => {
    const groupRef = useRef(null);

    const startEl = elements.find((e) => e.id === line.startElementId);
    const endEl = elements.find((e) => e.id === line.endElementId);

    const startCenter = {
        x: (startEl?.x ?? 0) + ((startEl?.width ?? 60) / 2),
        y: (startEl?.y ?? 0) + ((startEl?.height ?? 60) / 2)
    };
    const endCenter = {
        x: (endEl?.x ?? 0) + ((endEl?.width ?? 60) / 2),
        y: (endEl?.y ?? 0) + ((endEl?.height ?? 60) / 2)
    };

    const snapToOrthogonalSegment = useCallback(
        (points: Point[], draggedIndex: number, newPoint: Point): Point => {
            if (points.length < 2) return newPoint;
            const prevPoint = points[draggedIndex - 1] || startCenter;
            const nextPoint = points[draggedIndex + 1] || endCenter;

            if (Math.abs(prevPoint.x - nextPoint.x) < Math.abs(prevPoint.y - nextPoint.y)) {
                return { x: prevPoint.x, y: newPoint.y };
            } else {
                return { x: newPoint.x, y: prevPoint.y };
            }
        },
        [startCenter, endCenter]
    );

    const findClosestOrthogonalPoint = useCallback(
        (points: Point[], clickPoint: Point): { point: Point; segmentIndex: number } => {
            let closestDist = Infinity;
            let closestPoint: Point = clickPoint;
            let segmentIndex = 0;

            for (let i = 0; i < points.length - 1; i++) {
                const p1 = points[i];
                const p2 = points[i + 1];

                if (Math.abs(p1.x - p2.x) < 0.01) {
                    const dist = Math.abs(clickPoint.x - p1.x);
                    if (dist < closestDist && clickPoint.y >= Math.min(p1.y, p2.y) - 10 && clickPoint.y <= Math.max(p1.y, p2.y) + 10) {
                        closestDist = dist;
                        closestPoint = { x: p1.x, y: Math.max(Math.min(clickPoint.y, Math.max(p1.y, p2.y)), Math.min(p1.y, p2.y)) };
                        segmentIndex = i;
                    }
                } else {
                    const dist = Math.abs(clickPoint.y - p1.y);
                    if (dist < closestDist && clickPoint.x >= Math.min(p1.x, p2.x) - 10 && clickPoint.x <= Math.max(p1.x, p2.x) + 10) {
                        closestDist = dist;
                        closestPoint = { x: Math.max(Math.min(clickPoint.x, Math.max(p1.x, p2.x)), Math.min(p1.x, p2.x)), y: p1.y };
                        segmentIndex = i;
                    }
                }
            }
            return { point: closestPoint, segmentIndex };
        },
        []
    );

    const handleLineClick = useCallback(
        (e: KonvaEventObject<PointerEvent>) => {
            e.cancelBubble = true;
            const stage = e.target.getStage();
            if (!stage) return;
            const pointer = stage.getPointerPosition();
            if (!pointer) return;

            if (e.evt.shiftKey) {
                const points = line.orthogonalPoints?.length ? line.orthogonalPoints : [];
                const fullPoints = [startCenter, ...points, endCenter];
                const result = findClosestOrthogonalPoint(fullPoints, pointer);
                onAddPoint(line.id, result.point);
            } else {
                onSelect();
            }
        },
        [line.id, line.orthogonalPoints, onAddPoint, onSelect, startCenter, endCenter, findClosestOrthogonalPoint]
    );

    const handleMidControlDrag = useCallback(
        (segmentIndex: number, p1: Point, p2: Point) => (e: KonvaEventObject<DragEvent>) => {
            const delta = {
                x: e.target.x() - (p1.x + p2.x) / 2,
                y: e.target.y() - (p1.y + p2.y) / 2
            };

            const newPoints = line.orthogonalPoints ? [...line.orthogonalPoints] : [];
            const globalIndex1 = segmentIndex - 1;
            const globalIndex2 = segmentIndex;

            if (newPoints[globalIndex1]) {
                newPoints[globalIndex1] = snapToOrthogonalSegment(
                    [startCenter, ...newPoints, endCenter],
                    segmentIndex,
                    { x: newPoints[globalIndex1].x + delta.x, y: newPoints[globalIndex1].y + delta.y }
                );
                onPointDrag(line.id, globalIndex1, newPoints[globalIndex1]);
            }
            if (newPoints[globalIndex2]) {
                newPoints[globalIndex2] = snapToOrthogonalSegment(
                    [startCenter, ...newPoints, endCenter],
                    segmentIndex + 1,
                    { x: newPoints[globalIndex2].x + delta.x, y: newPoints[globalIndex2].y + delta.y }
                );
                onPointDrag(line.id, globalIndex2, newPoints[globalIndex2]);
            }
        },
        [line.id, line.orthogonalPoints, onPointDrag, snapToOrthogonalSegment, startCenter, endCenter]
    );

    const getPath = useCallback(() => {
        const points = line.orthogonalPoints && line.orthogonalPoints.length ? line.orthogonalPoints : [];
        const fullPoints = [startCenter, ...points, endCenter];
        return `M${fullPoints.map((p) => `${p.x},${p.y}`).join(" L")}`;
    }, [line.orthogonalPoints, startCenter, endCenter]);

    if (!startEl || !endEl) {
        return null;
    }

    const strokeColor = isSelected ? "#3b82f6" : line.style.stroke || "#64748b";
    const strokeWidth = isSelected ? Math.max(line.style.strokeWidth || 2, 3) : line.style.strokeWidth || 2;

    const pointsForMid = [startCenter, ...(line.orthogonalPoints || []), endCenter];
    const midSegmentIndex = Math.floor((pointsForMid.length - 1) / 2);
    const p1 = pointsForMid[midSegmentIndex];
    const p2 = pointsForMid[midSegmentIndex + 1];
    const midPoint = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };

    return (
        <Group ref={groupRef}>
            <Path
                data={getPath()}
                stroke={strokeColor}
                strokeWidth={strokeWidth}
                strokeDasharray={line.style.strokeDasharray}
                fill="transparent"
                onClick={handleLineClick}
                onTap={handleLineClick}
                onContextMenu={onContextMenu}
                hitStrokeWidth={Math.max(strokeWidth + 6, 10)}
                draggable={false}
                lineCap="square"
                lineJoin="miter"
            />

            {isSelected && (
                <Circle
                    x={midPoint.x}
                    y={midPoint.y}
                    radius={isControlPointSelected ? 5 : 4}
                    fill={isControlPointSelected ? "#f59e0b" : "#3b82f6"}
                    draggable
                    onClick={() => onControlPointSelect(line.id)}
                    onTap={() => onControlPointSelect(line.id)}
                    onDragMove={handleMidControlDrag(midSegmentIndex, p1, p2)}
                    cursor="grab"
                />
            )}
        </Group>
    );
};

export default UltimateConnectionLine;
