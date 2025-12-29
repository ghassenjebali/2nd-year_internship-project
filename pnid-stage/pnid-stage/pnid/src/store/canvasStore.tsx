import { create } from 'zustand';

const generateId = (prefix: string): string =>
    `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

export type ToolType = 'select' | 'line' | 'move' | 'delete' | 'draw' | null;
export type ConnectionType = 'bezier' | 'orthogonal';
export type AnchorSide =
    | 'north'
    | 'south'
    | 'east'
    | 'west'
    | 'northeast'
    | 'northwest'
    | 'southeast'
    | 'southwest';
export type UnitType = 'px' | 'cm' | 'm';

export type ElementKind = 'svg' | 'text' | 'shape' | 'image';

// Unit conversion constants
const CONVERSION_CONSTANTS = {
    PX_TO_CM: 0.0264583333,
    CM_TO_PX: 37.7952755906,
    CM_TO_M: 0.01,
    M_TO_CM: 100,
} as const;

interface Point {
    x: number;
    y: number;
}

export interface Element {
    id: string;
    x: number;
    y: number;
    width?: number;
    height?: number;
    rotation?: number;
    scaleX: number;
    scaleY: number;
    svg?: string;
    name?: string;
    type?: ElementKind;
    elementCategory?: string;
    pressure?: number;
    temperature?: number;
    flow?: number;
    material?: string;
    description?: string;
    originalId?: string;
    selected?: boolean;
    [key: string]: string | number | boolean | undefined;
}

interface AnchorPoint {
    side: AnchorSide;
    offset?: number;
}

interface Line {
    id: string;
    startElementId: string;
    endElementId: string;
    connectionType: ConnectionType;
    startAnchor?: AnchorPoint;
    endAnchor?: AnchorPoint;
    controlPoint?: Point;
    orthogonalPoints?: Point[];
    style: {
        stroke: string;
        strokeWidth: number;
        strokeDasharray?: string;
    };
}

interface LineDrawingState {
    isDrawing: boolean;
    startElement: string | null;
    tempLineId: string | null;
    connectionType: ConnectionType;
}

interface HistoryEntry {
    elements: Element[];
    lines: Line[];
}

interface Group {
    id: string;
    elementIds: string[];
    name?: string;
}

interface ClipboardData {
    elements: Element[];
    lines: Line[];
    timestamp: number;
}

interface SelectionRectangle {
    startX: number;
    startY: number;
    endX: number;
    endY: number;
    isActive: boolean;
}

interface PositionInfo {
    x: number;
    y: number;
    unit: UnitType;
    scale: number;
}

interface CanvasStore {
    elements: Element[];
    lines: Line[];
    groups: Group[];
    clipboard: ClipboardData | null;
    selectedElement: string | null;
    selectedLine: string | null;
    selectedControlPoint: string | null;
    selectedPointIndex: number | null;
    selectedElementProperties: Partial<Element> | null;
    selectedTool: ToolType;
    isLineMode: boolean;
    isDrawingMode: boolean;
    isDraggingControlPoint: boolean;
    zoom: number;
    panX: number;
    panY: number;
    history: HistoryEntry[];
    historyIndex: number;
    lineDrawingState: LineDrawingState;
    mousePosition: Point;
    defaultConnectionType: ConnectionType;
    lineStartElement: string | null;
    selectionRectangle: SelectionRectangle;
    unit: UnitType;
    scale: number;
    gridSize: number;

    addElement: (element: Partial<Element>) => void;
    addElementAtPosition: (element: Partial<Element>, x: number, y: number) => void;
    updateElement: (id: string, updates: Partial<Element>) => void;
    deleteElement: (id: string) => void;
    duplicateElement: (id: string) => void;
    selectElement: (id: string) => void;
    updateElementProperty: (elementId: string, propertyName: string, value: string | number) => void;
    clearSelection: () => void;
    selectAllElements: () => void;
    clearAllSelections: () => void;
    getSelectedElements: () => Element[];
    moveSelectedElements: (deltaX: number, deltaY: number) => void;
    setSelectedTool: (tool: ToolType) => void;
    setUnit: (unit: UnitType, scale?: number) => void;
    setScale: (scale: number) => void;
    toUnit: (value: number) => number;
    toPixels: (value: number) => number;
    convertPxToCm: (px: number) => number;
    convertCmToPx: (cm: number) => number;
    convertMToCm: (m: number) => number;
    convertCmToM: (cm: number) => number;
    convertPxToM: (px: number) => number;
    convertMToPx: (m: number) => number;
    convertToUnit: (value: number, fromUnit: UnitType, toUnit: UnitType) => number;
    getSelectedElementPosition: () => PositionInfo | null;
    getElementPositionInUnit: (elementId: string, unit: UnitType) => PositionInfo | null;
    updateElementPositionWithScale: (elementId: string, x: number, y: number, unit: UnitType) => void;
    createGroup: (elementIds: string[], name?: string) => string;
    ungroupElements: (groupId: string) => void;
    getGroupsContainingElement: (elementId: string) => Group[];
    selectGroup: (groupId: string) => void;
    deleteGroup: (groupId: string) => void;
    copySelectedElements: () => void;
    cutSelectedElements: () => void;
    pasteElements: (x?: number, y?: number) => void;
    hasClipboardData: () => boolean;
    setZoom: (zoom: number) => void;
    setPan: (x: number, y: number) => void;
    resetView: () => void;
    undo: () => void;
    redo: () => void;
    clearCanvas: () => void;
    initializeHistory: () => void;
    saveToHistory: () => void;
    selectLine: (id: string) => void;
    deleteLine: (id: string) => void;
    updateLineConnectionType: (id: string, connectionType: ConnectionType) => void;
    updateLineStyle: (id: string, style: Partial<Line['style']>) => void;
    selectControlPoint: (lineId: string) => void;
    updateControlPoint: (lineId: string, point: Point) => void;
    clearControlPointSelection: () => void;
    setIsDraggingControlPoint: (isDragging: boolean) => void;
    resetControlPoint: (lineId: string) => void;
    validateConnection: (startElementId: string, endElementId: string) => boolean;
    getConnectionsForElement: (elementId: string) => Line[];
    createBezierConnection: (startElementId: string, endElementId: string, customControlPoint?: Point) => string;
    createOrthogonalConnection: (startElementId: string, endElementId: string) => string;
    addOrthogonalPoint: (lineId: string, point: Point) => void;
    updateOrthogonalPoint: (lineId: string, index: number, point: Point) => void;
    updateOrthogonalLinesForElement: (elementId: string) => void;
    getElementCenter: (elementId: string) => Point | null;
    connectElements: (targetElementId: string) => void;
    cancelLineDrawing: () => void;
    clearDrawingElement: () => void;
    getTempLine: () => { id: string; points: number[] } | null;
    getLinePoints: (line: Line) => number[] | null;
    getLinePath: (line: Line) => string | null;
    setDefaultConnectionType: (type: ConnectionType) => void;
    updateMousePosition: (x: number, y: number) => void;
    startLineDrawing: (elementId: string) => void;
    finishLineDrawing: (id: string) => void;
    startSelectionRectangle: (x: number, y: number) => void;
    updateSelectionRectangle: (x: number, y: number) => void;
    finishSelectionRectangle: () => void;
    clearSelectionRectangle: () => void;
    selectElementsInRectangle: (rect: SelectionRectangle) => void;
    areAllElementsSelected: () => boolean;
    updateLinePoints: (lineId: string, updates: { controlPoint?: Point; orthogonalPoints?: Point[] }) => void;
}

const snapToGrid = (value: number, gridSize: number): number => {
    return Math.round(value / gridSize) * gridSize;
};

const calculateDefaultControlPoint = (start: Point, end: Point): Point => {
    const midX = (start.x + end.x) / 2;
    const midY = (start.y + end.y) / 2;
    const offset = Math.min(Math.abs(end.x - start.x), Math.abs(end.y - start.y)) * 0.3;
    return { x: midX, y: midY - offset };
};

const generateOrthogonalPath = (
    start: Point,
    end: Point,
    elements: Element[],
    startId: string,
    endId: string,
    gridSize: number,
    existingPoints?: Point[]
): Point[] => {
    const startEl = elements.find(e => e.id === startId);
    const endEl = elements.find(e => e.id === endId);

    if (!startEl || !endEl) return [start, end];

    if (!existingPoints || existingPoints.length < 2) {
        const points: Point[] = [start];
        const dx = Math.abs(start.x - end.x);
        const dy = Math.abs(start.y - end.y);
        if (dx > dy) {
            const midX = snapToGrid((start.x + end.x) / 2, gridSize);
            points.push({ x: midX, y: start.y });
            points.push({ x: midX, y: end.y });
        } else {
            const midY = snapToGrid((start.y + end.y) / 2, gridSize);
            points.push({ x: start.x, y: midY });
            points.push({ x: end.x, y: midY });
        }
        points.push(end);
        return points;
    }

    const points = [...existingPoints];
    points[0] = start;
    points[points.length - 1] = end;

    for (let i = 1; i < points.length - 1; i++) {
        const prevPoint = points[i - 1];
        if (i % 2 === 1) {
            points[i] = { x: snapToGrid(points[i].x, gridSize), y: prevPoint.y };
        } else {
            points[i] = { x: prevPoint.x, y: snapToGrid(points[i].y, gridSize) };
        }
    }

    return points.filter((point, index) => index === 0 || index === points.length - 1 || !points.some((p, i) => i !== index && p.x === point.x && p.y === point.y));
};

let isCreatingLine = false;

const useCanvasStore = create<CanvasStore>((set, get) => ({
    elements: [],
    lines: [],
    groups: [],
    clipboard: null,
    selectedElement: null,
    selectedLine: null,
    selectedControlPoint: null,
    selectedPointIndex: null,
    selectedElementProperties: null,
    selectedTool: 'select',
    isLineMode: false,
    isDrawingMode: false,
    isDraggingControlPoint: false,
    zoom: 1,
    panX: 0,
    panY: 0,
    history: [],
    historyIndex: -1,
    defaultConnectionType: 'bezier',
    lineDrawingState: {
        isDrawing: false,
        startElement: null,
        tempLineId: null,
        connectionType: 'bezier',
    },
    mousePosition: { x: 0, y: 0 },
    lineStartElement: null,
    selectionRectangle: {
        startX: 0,
        startY: 0,
        endX: 0,
        endY: 0,
        isActive: false,
    },
    unit: 'px',
    scale: 1,
    gridSize: 10,

    addElement: (element) => {
        const newElement: Element = {
            id: generateId('element'),
            x: element.x ?? 0,
            y: element.y ?? 0,
            scaleX: element.scaleX ?? 1,
            scaleY: element.scaleY ?? 1,
            rotation: element.rotation ?? 0,
            ...element,
        };
        set({ elements: [...get().elements, newElement] });
        get().saveToHistory();
    },

    addElementAtPosition: (element, x, y) => {
        const newElement: Element = {
            id: generateId('element'),
            x,
            y,
            scaleX: element.scaleX ?? 1,
            scaleY: element.scaleY ?? 1,
            rotation: element.rotation ?? 0,
            ...element,
        };
        set({ elements: [...get().elements, newElement] });
        get().saveToHistory();
    },

    updateElement: (id, updates) => {
        set({
            elements: get().elements.map((el) =>
                el.id === id ? { ...el, ...updates } : el
            ),
        });
        get().updateOrthogonalLinesForElement(id);
        get().saveToHistory();
    },

    deleteElement: (id) => {
        const linesToDelete = get().lines.filter(
            (line) => line.startElementId === id || line.endElementId === id
        );
        set({
            elements: get().elements.filter((el) => el.id !== id),
            lines: get().lines.filter(
                (line) => line.startElementId !== id && line.endElementId !== id
            ),
            selectedElement: get().selectedElement === id ? null : get().selectedElement,
            selectedLine: linesToDelete.some((line) => line.id === get().selectedLine)
                ? null
                : get().selectedLine,
            groups: get().groups.map((group) => ({
                ...group,
                elementIds: group.elementIds.filter((elId) => elId !== id),
            })),
        });
        get().saveToHistory();
    },

    duplicateElement: (id) => {
        const element = get().elements.find((el) => el.id === id);
        if (!element) return;

        const newElement: Element = {
            ...element,
            id: generateId('element'),
            x: element.x + 10,
            y: element.y + 10,
            selected: false,
        };
        set({ elements: [...get().elements, newElement] });
        get().saveToHistory();
    },

    selectElement: (id) => {
        set({
            selectedElement: id,
            selectedLine: null,
            selectedControlPoint: null,
            selectedPointIndex: null,
            elements: get().elements.map((el) => ({
                ...el,
                selected: el.id === id,
            })),
        });
    },

    updateElementProperty: (elementId, propertyName, value) => {
        set({
            elements: get().elements.map((el) =>
                el.id === elementId ? { ...el, [propertyName]: value } : el
            ),
        });
        get().saveToHistory();
    },

    clearSelection: () => {
        set({
            selectedElement: null,
            selectedLine: null,
            selectedControlPoint: null,
            selectedPointIndex: null,
            elements: get().elements.map((el) => ({ ...el, selected: false })),
        });
    },

    selectAllElements: () => {
        set({
            elements: get().elements.map((el) => ({ ...el, selected: true })),
            selectedElement: get().elements.length > 0 ? get().elements[0].id : null,
            selectedLine: null,
            selectedControlPoint: null,
            selectedPointIndex: null,
        });
    },

    clearAllSelections: () => {
        set({
            selectedElement: null,
            selectedLine: null,
            selectedControlPoint: null,
            selectedPointIndex: null,
            elements: get().elements.map((el) => ({ ...el, selected: false })),
        });
    },

    getSelectedElements: () => {
        return get().elements.filter((el) => el.selected);
    },

    moveSelectedElements: (deltaX, deltaY) => {
        const updatedElements = get().elements.map((el) => {
            if (el.selected) {
                return {
                    ...el,
                    x: snapToGrid(el.x + deltaX, get().gridSize),
                    y: snapToGrid(el.y + deltaY, get().gridSize),
                };
            }
            return el;
        });

        set({ elements: updatedElements });

        updatedElements.forEach((el) => {
            if (el.selected) {
                get().updateOrthogonalLinesForElement(el.id);
            }
        });

        get().saveToHistory();
    },

    setSelectedTool: (tool) => {
        set({
            selectedTool: tool,
            isLineMode: tool === 'line',
            isDrawingMode: tool === 'draw',
            lineDrawingState: {
                ...get().lineDrawingState,
                isDrawing: false,
                startElement: null,
                tempLineId: null,
            },
        });
    },

    setUnit: (unit, scale = 1) => {
        set({ unit, scale });
        get().saveToHistory();
    },

    setScale: (scale) => {
        set({ scale });
        get().saveToHistory();
    },

    toUnit: (value) => {
        const { unit, scale } = get();
        return get().convertToUnit(value, 'px', unit) / scale;
    },

    toPixels: (value) => {
        const { unit, scale } = get();
        return get().convertToUnit(value, unit, 'px') * scale;
    },

    convertPxToCm: (px) => px * CONVERSION_CONSTANTS.PX_TO_CM,
    convertCmToPx: (cm) => cm * CONVERSION_CONSTANTS.CM_TO_PX,
    convertMToCm: (m) => m * CONVERSION_CONSTANTS.M_TO_CM,
    convertCmToM: (cm) => cm * CONVERSION_CONSTANTS.CM_TO_M,
    convertPxToM: (px) => get().convertCmToM(get().convertPxToCm(px)),
    convertMToPx: (m) => get().convertCmToPx(get().convertMToCm(m)),
    convertToUnit: (value, fromUnit, toUnit) => {
        if (fromUnit === toUnit) return value;
        if (fromUnit === 'px' && toUnit === 'cm') return get().convertPxToCm(value);
        if (fromUnit === 'cm' && toUnit === 'px') return get().convertCmToPx(value);
        if (fromUnit === 'm' && toUnit === 'cm') return get().convertMToCm(value);
        if (fromUnit === 'cm' && toUnit === 'm') return get().convertCmToM(value);
        if (fromUnit === 'px' && toUnit === 'm') return get().convertPxToM(value);
        if (fromUnit === 'm' && toUnit === 'px') return get().convertMToPx(value);
        return value;
    },

    getSelectedElementPosition: () => {
        const { selectedElement, elements, unit, scale } = get();
        if (!selectedElement) return null;
        const element = elements.find((el) => el.id === selectedElement);
        if (!element) return null;
        return {
            x: get().toUnit(element.x),
            y: get().toUnit(element.y),
            unit,
            scale,
        };
    },

    getElementPositionInUnit: (elementId, unit) => {
        const element = get().elements.find((el) => el.id === elementId);
        if (!element) return null;
        return {
            x: get().convertToUnit(element.x, 'px', unit),
            y: get().convertToUnit(element.y, 'px', unit),
            unit,
            scale: get().scale,
        };
    },

    updateElementPositionWithScale: (elementId, x, y, unit) => {
        const { scale } = get();
        const newX = get().convertToUnit(x * scale, unit, 'px');
        const newY = get().convertToUnit(y * scale, unit, 'px');
        set({
            elements: get().elements.map((el) =>
                el.id === elementId ? { ...el, x: newX, y: newY } : el
            ),
        });
        get().updateOrthogonalLinesForElement(elementId);
        get().saveToHistory();
    },

    createGroup: (elementIds, name) => {
        const groupId = generateId('group');
        set({
            groups: [
                ...get().groups,
                { id: groupId, elementIds, name },
            ],
        });
        get().saveToHistory();
        return groupId;
    },

    ungroupElements: (groupId) => {
        set({
            groups: get().groups.filter((group) => group.id !== groupId),
        });
        get().saveToHistory();
    },

    getGroupsContainingElement: (elementId) => {
        return get().groups.filter((group) => group.elementIds.includes(elementId));
    },

    selectGroup: (groupId) => {
        const group = get().groups.find((g) => g.id === groupId);
        if (!group) return;
        set({
            elements: get().elements.map((el) => ({
                ...el,
                selected: group.elementIds.includes(el.id),
            })),
            selectedElement: group.elementIds[0] || null,
            selectedLine: null,
            selectedControlPoint: null,
            selectedPointIndex: null,
        });
    },

    deleteGroup: (groupId) => {
        set({
            groups: get().groups.filter((group) => group.id !== groupId),
        });
        get().saveToHistory();
    },

    copySelectedElements: () => {
        const selectedElements = get().getSelectedElements();
        if (selectedElements.length > 0) {
            set({
                clipboard: {
                    elements: selectedElements,
                    lines: get().lines.filter((line) =>
                        selectedElements.some((el) => el.id === line.startElementId || el.id === line.endElementId)
                    ),
                    timestamp: Date.now(),
                },
            });
        }
    },

    cutSelectedElements: () => {
        get().copySelectedElements();
        const selectedElementIds = get().getSelectedElements().map((el) => el.id);
        set({
            elements: get().elements.filter((el) => !el.selected),
            lines: get().lines.filter(
                (line) => !selectedElementIds.includes(line.startElementId) && !selectedElementIds.includes(line.endElementId)
            ),
        });
        get().saveToHistory();
    },

    pasteElements: (x = 0, y = 0) => {
        const clipboard = get().clipboard;
        if (!clipboard) return;

        const newElements = clipboard.elements.map((el) => ({
            ...el,
            id: generateId('element'),
            x: el.x + x,
            y: el.y + y,
            selected: false,
        }));
        const newLines = clipboard.lines.map((line) => ({
            ...line,
            id: generateId('line'),
            startElementId: newElements.find((el) => el.originalId === get().elements.find((e) => e.id === line.startElementId)?.originalId)?.id || line.startElementId,
            endElementId: newElements.find((el) => el.originalId === get().elements.find((e) => e.id === line.endElementId)?.originalId)?.id || line.endElementId,
        }));

        set({
            elements: [...get().elements, ...newElements],
            lines: [...get().lines, ...newLines],
        });
        get().saveToHistory();
    },

    hasClipboardData: () => {
        return !!get().clipboard;
    },

    setZoom: (zoom) => {
        set({ zoom });
    },

    setPan: (x, y) => {
        set({ panX: x, panY: y });
    },

    resetView: () => {
        set({ zoom: 1, panX: 0, panY: 0 });
    },

    undo: () => {
        const { history, historyIndex } = get();
        if (historyIndex > 0) {
            set({
                historyIndex: historyIndex - 1,
                elements: history[historyIndex - 1].elements,
                lines: history[historyIndex - 1].lines,
            });
        }
    },

    redo: () => {
        const { history, historyIndex } = get();
        if (historyIndex < history.length - 1) {
            set({
                historyIndex: historyIndex + 1,
                elements: history[historyIndex + 1].elements,
                lines: history[historyIndex + 1].lines,
            });
        }
    },

    clearCanvas: () => {
        set({
            elements: [],
            lines: [],
            groups: [],
            selectedElement: null,
            selectedLine: null,
            selectedControlPoint: null,
            selectedPointIndex: null,
        });
        get().saveToHistory();
    },

    initializeHistory: () => {
        set({ history: [{ elements: [], lines: [] }], historyIndex: 0 });
    },

    saveToHistory: () => {
        const { elements, lines, history, historyIndex } = get();
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push({ elements, lines });
        set({
            history: newHistory,
            historyIndex: newHistory.length - 1,
        });
    },

    selectLine: (id) => {
        set({
            selectedLine: id,
            selectedElement: null,
            selectedControlPoint: null,
            selectedPointIndex: null,
            lines: get().lines.map((line) => ({
                ...line,
                selected: line.id === id,
            })),
        });
    },

    deleteLine: (id) => {
        set({
            lines: get().lines.filter((line) => line.id !== id),
            selectedLine: get().selectedLine === id ? null : get().selectedLine,
        });
        get().saveToHistory();
    },

    updateLineConnectionType: (id, connectionType) => {
        const line = get().lines.find((l) => l.id === id);
        if (!line) return;

        const startCenter = get().getElementCenter(line.startElementId);
        const endCenter = get().getElementCenter(line.endElementId);
        if (!startCenter || !endCenter) return;

        if (connectionType === 'bezier') {
            set({
                lines: get().lines.map((l) =>
                    l.id === id
                        ? {
                            ...l,
                            connectionType,
                            controlPoint: calculateDefaultControlPoint(startCenter, endCenter),
                            orthogonalPoints: undefined,
                        }
                        : l
                ),
            });
        } else if (connectionType === 'orthogonal') {
            const orthogonalPoints = generateOrthogonalPath(
                startCenter,
                endCenter,
                get().elements,
                line.startElementId,
                line.endElementId,
                get().gridSize
            );
            set({
                lines: get().lines.map((l) =>
                    l.id === id
                        ? {
                            ...l,
                            connectionType,
                            orthogonalPoints,
                            controlPoint: undefined,
                        }
                        : l
                ),
            });
        }
        get().saveToHistory();
    },

    updateLineStyle: (id, style) => {
        set({
            lines: get().lines.map((l) => (l.id === id ? { ...l, style: { ...l.style, ...style } } : l)),
        });
        get().saveToHistory();
    },

    selectControlPoint: (lineId) => {
        set({
            selectedControlPoint: lineId,
            selectedPointIndex: null,
            selectedElement: null,
            selectedLine: lineId,
            elements: get().elements.map((el) => ({ ...el, selected: false })),
        });
    },

    updateControlPoint: (lineId, point) => {
        set({
            lines: get().lines.map((l) =>
                l.id === lineId && l.connectionType === 'bezier'
                    ? { ...l, controlPoint: { x: snapToGrid(point.x, get().gridSize), y: snapToGrid(point.y, get().gridSize) } }
                    : l
            ),
        });
        get().saveToHistory();
    },

    clearControlPointSelection: () => {
        set({ selectedControlPoint: null, selectedPointIndex: null });
    },

    setIsDraggingControlPoint: (isDragging) => {
        set({ isDraggingControlPoint: isDragging });
    },

    resetControlPoint: (lineId) => {
        const line = get().lines.find((l) => l.id === lineId);
        if (!line || line.connectionType !== 'bezier') return;

        const startCenter = get().getElementCenter(line.startElementId);
        const endCenter = get().getElementCenter(line.endElementId);
        if (!startCenter || !endCenter) return;

        const newControlPoint = calculateDefaultControlPoint(startCenter, endCenter);
        set({
            lines: get().lines.map((l) =>
                l.id === lineId ? { ...l, controlPoint: newControlPoint } : l
            ),
        });
        get().saveToHistory();
    },

    validateConnection: (startElementId, endElementId) => {
        if (startElementId === endElementId) return false;
        return !get().lines.some(
            (line) =>
                (line.startElementId === startElementId && line.endElementId === endElementId) ||
                (line.startElementId === endElementId && line.endElementId === startElementId)
        );
    },

    getConnectionsForElement: (elementId) => {
        return get().lines.filter(
            (line) => line.startElementId === elementId || line.endElementId === elementId
        );
    },

    createBezierConnection: (startElementId, endElementId, customControlPoint) => {
        const startCenter = get().getElementCenter(startElementId);
        const endCenter = get().getElementCenter(endElementId);
        if (!startCenter || !endCenter) return '';

        const lineId = generateId('line');
        const controlPoint = customControlPoint || calculateDefaultControlPoint(startCenter, endCenter);

        const newLine: Line = {
            id: lineId,
            startElementId,
            endElementId,
            connectionType: 'bezier',
            controlPoint,
            style: {
                stroke: '#000000',
                strokeWidth: 2,
            },
        };

        set({ lines: [...get().lines, newLine] });
        get().saveToHistory();
        return lineId;
    },

    createOrthogonalConnection: (startElementId, endElementId) => {
        const startCenter = get().getElementCenter(startElementId);
        const endCenter = get().getElementCenter(endElementId);
        if (!startCenter || !endCenter) return '';

        const lineId = generateId('line');
        const orthogonalPoints = generateOrthogonalPath(
            startCenter,
            endCenter,
            get().elements,
            startElementId,
            endElementId,
            get().gridSize
        );

        const newLine: Line = {
            id: lineId,
            startElementId,
            endElementId,
            connectionType: 'orthogonal',
            orthogonalPoints,
            style: {
                stroke: '#000000',
                strokeWidth: 2,
            },
        };

        set({ lines: [...get().lines, newLine] });
        get().saveToHistory();
        return lineId;
    },

    addOrthogonalPoint: (lineId, point) => {
        const line = get().lines.find((l) => l.id === lineId);
        if (!line || line.connectionType !== 'orthogonal') return;

        const orthogonalPoints = line.orthogonalPoints || [];
        const newPoints = [...orthogonalPoints, point];
        set({
            lines: get().lines.map((l) =>
                l.id === lineId ? { ...l, orthogonalPoints: newPoints } : l
            ),
        });
        get().saveToHistory();
    },

    updateOrthogonalPoint: (lineId, index, point) => {
        const line = get().lines.find((l) => l.id === lineId);
        if (!line || line.connectionType !== 'orthogonal' || !line.orthogonalPoints) return;

        const startCenter = get().getElementCenter(line.startElementId);
        const endCenter = get().getElementCenter(line.endElementId);
        if (!startCenter || !endCenter) return;

        const updatedPoints = [...line.orthogonalPoints];
        const prevPoint = updatedPoints[index - 1] || startCenter;
        let newPoint: Point;
        if (index % 2 === 1) {
            newPoint = { x: snapToGrid(point.x, get().gridSize), y: prevPoint.y };
        } else {
            newPoint = { x: prevPoint.x, y: snapToGrid(point.y, get().gridSize) };
        }

        updatedPoints[index] = newPoint;
        updatedPoints[0] = startCenter;
        updatedPoints[updatedPoints.length - 1] = endCenter;

        set({
            lines: get().lines.map((l) =>
                l.id === lineId ? { ...l, orthogonalPoints: updatedPoints } : l
            ),
        });
        get().saveToHistory();
    },

    updateOrthogonalLinesForElement: (elementId) => {
        const linesToUpdate = get().getConnectionsForElement(elementId);
        linesToUpdate.forEach((line) => {
            if (line.connectionType === 'orthogonal' && line.orthogonalPoints) {
                const startCenter = get().getElementCenter(line.startElementId);
                const endCenter = get().getElementCenter(line.endElementId);
                if (startCenter && endCenter) {
                    const orthogonalPoints = generateOrthogonalPath(
                        startCenter,
                        endCenter,
                        get().elements,
                        line.startElementId,
                        line.endElementId,
                        get().gridSize,
                        line.orthogonalPoints
                    );
                    set({
                        lines: get().lines.map((l) =>
                            l.id === line.id ? { ...l, orthogonalPoints } : l
                        ),
                    });
                }
            }
        });
        get().saveToHistory();
    },

    getElementCenter: (elementId) => {
        const element = get().elements.find((el) => el.id === elementId);
        if (!element) return null;
        return {
            x: element.x + (element.width || 50) / 2,
            y: element.y + (element.height || 50) / 2,
        };
    },

    connectElements: (targetElementId) => {
        if (isCreatingLine) return;
        isCreatingLine = true;
        try {
            const { lineDrawingState, defaultConnectionType, lines, elements } = get();

            const isLine = lines.some(line => line.id === targetElementId);
            if (isLine) {
                get().selectLine(targetElementId);
                get().cancelLineDrawing();
                return;
            }

            const isValidElement = elements.some(el => el.id === targetElementId);
            if (!isValidElement || !lineDrawingState.isDrawing || !lineDrawingState.startElement) {
                get().cancelLineDrawing();
                return;
            }

            if (!get().validateConnection(lineDrawingState.startElement, targetElementId)) {
                get().cancelLineDrawing();
                return;
            }

            const startElementId = lineDrawingState.startElement;
            let lineId: string;
            if (defaultConnectionType === 'bezier') {
                lineId = get().createBezierConnection(startElementId, targetElementId);
            } else {
                lineId = get().createOrthogonalConnection(startElementId, targetElementId);
            }
            set({
                lineDrawingState: {
                    ...lineDrawingState,
                    isDrawing: false,
                    startElement: null,
                    tempLineId: null,
                },
                selectedLine: lineId,
                selectedElement: null,
            });
            get().saveToHistory();
        } finally {
            isCreatingLine = false;
        }
    },

    cancelLineDrawing: () => {
        set({
            lineDrawingState: {
                isDrawing: false,
                startElement: null,
                tempLineId: null,
                connectionType: get().defaultConnectionType,
            },
            selectedLine: null,
        });
    },

    clearDrawingElement: () => {
        set({ lineStartElement: null });
    },

    getTempLine: () => {
        const { lineDrawingState, mousePosition } = get();
        if (!lineDrawingState.isDrawing || !lineDrawingState.startElement || !lineDrawingState.tempLineId) {
            return null;
        }
        const startCenter = get().getElementCenter(lineDrawingState.startElement);
        if (!startCenter) return null;
        return {
            id: lineDrawingState.tempLineId,
            points: [startCenter.x, startCenter.y, mousePosition.x, mousePosition.y],
        };
    },

    getLinePoints: (line) => {
        const startCenter = get().getElementCenter(line.startElementId);
        const endCenter = get().getElementCenter(line.endElementId);
        if (!startCenter || !endCenter) return null;

        if (line.connectionType === 'bezier' && line.controlPoint) {
            return [
                startCenter.x,
                startCenter.y,
                line.controlPoint.x,
                line.controlPoint.y,
                endCenter.x,
                endCenter.y,
            ];
        } else if (line.connectionType === 'orthogonal' && line.orthogonalPoints) {
            const points: number[] = [];
            line.orthogonalPoints.forEach((point) => {
                points.push(point.x, point.y);
            });
            return points;
        }
        return [startCenter.x, startCenter.y, endCenter.x, endCenter.y];
    },

    getLinePath: (line) => {
        const points = get().getLinePoints(line);
        if (!points) return null;

        if (line.connectionType === 'bezier' && points.length === 6) {
            return `M ${points[0]} ${points[1]} Q ${points[2]} ${points[3]} ${points[4]} ${points[5]}`;
        } else if (line.connectionType === 'orthogonal' && points.length >= 4) {
            let path = `M ${points[0]} ${points[1]}`;
            for (let i = 2; i < points.length; i += 2) {
                path += ` L ${points[i]} ${points[i + 1]}`;
            }
            return path;
        }
        return null;
    },

    setDefaultConnectionType: (type) => {
        set({
            defaultConnectionType: type,
            lineDrawingState: {
                ...get().lineDrawingState,
                connectionType: type,
            },
        });
    },

    updateMousePosition: (x, y) => {
        set({ mousePosition: { x, y } });
    },

    startLineDrawing: (elementId) => {
        const { lineDrawingState, defaultConnectionType } = get();
        if (lineDrawingState.isDrawing) return;
        set({
            lineDrawingState: {
                isDrawing: true,
                startElement: elementId,
                tempLineId: generateId('temp_line'),
                connectionType: defaultConnectionType,
            },
            selectedElement: null,
            selectedLine: null,
            selectedControlPoint: null,
            selectedPointIndex: null,
        });
    },

    finishLineDrawing: (id) => {
        const { lines, lineDrawingState } = get();
        const isLine = lines.some(line => line.id === id);
        if (isLine) {
            get().selectLine(id);
            get().cancelLineDrawing();
        } else if (lineDrawingState.isDrawing && lineDrawingState.startElement) {
            get().connectElements(id);
        } else {
            get().cancelLineDrawing();
        }
    },

    startSelectionRectangle: (x, y) => {
        set({
            selectionRectangle: {
                startX: x,
                startY: y,
                endX: x,
                endY: y,
                isActive: true,
            },
        });
    },

    updateSelectionRectangle: (x, y) => {
        set({
            selectionRectangle: {
                ...get().selectionRectangle,
                endX: x,
                endY: y,
            },
        });
    },

    finishSelectionRectangle: () => {
        const rect = get().selectionRectangle;
        if (rect.isActive) {
            get().selectElementsInRectangle(rect);
        }
        get().clearSelectionRectangle();
    },

    clearSelectionRectangle: () => {
        set({
            selectionRectangle: {
                startX: 0,
                startY: 0,
                endX: 0,
                endY: 0,
                isActive: false,
            },
        });
    },

    selectElementsInRectangle: (rect) => {
        const minX = Math.min(rect.startX, rect.endX);
        const maxX = Math.max(rect.startX, rect.endX);
        const minY = Math.min(rect.startY, rect.endY);
        const maxY = Math.max(rect.startY, rect.endY);

        const selectedElementIds: string[] = [];

        set({
            elements: get().elements.map((el) => {
                const elementCenterX = el.x + (el.width || 50) / 2;
                const elementCenterY = el.y + (el.height || 50) / 2;

                const isInRectangle = elementCenterX >= minX && elementCenterX <= maxX &&
                    elementCenterY >= minY && elementCenterY <= maxY;

                if (isInRectangle) {
                    selectedElementIds.push(el.id);
                }

                return { ...el, selected: isInRectangle };
            }),
        });

        if (selectedElementIds.length > 0) {
            set({ selectedElement: selectedElementIds[0] });
        }
    },

    areAllElementsSelected: () => {
        const { elements } = get();
        return elements.length > 0 && elements.every((el) => el.selected);
    },

    updateLinePoints: (lineId, updates) => {
        set({
            lines: get().lines.map((l) => (l.id === lineId ? { ...l, ...updates } : l)),
        });
        get().saveToHistory();
    },
}));

export default useCanvasStore;