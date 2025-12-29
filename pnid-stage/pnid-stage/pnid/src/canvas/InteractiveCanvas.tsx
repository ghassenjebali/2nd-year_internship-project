import React, { useCallback, useEffect, useState, useRef } from "react";
import Konva from "konva";
import { Stage, Layer, Rect, Line, Text } from "react-konva";
import type { KonvaEventObject } from "konva/lib/Node";
import useCanvasStore from "../store/canvasStore";
import type { Element } from "../store/canvasStore";
import UltimateConnectionLine from "../components/ConnectionLine.tsx";
import ContextMenu from "../components/Menu/ContextMenu.tsx";
import SearchBar from "../components/Menu/SearchBar.tsx";
import AlignmentTools from "../components/Menu/AlignmentTools.tsx";
import type { ContextMenuItem } from "../components/Types/types.tsx";
import { EditIcon, DeleteIcon, CopyIcon, PropertiesIcon } from '../components/Types/Icons.tsx';
import PropertiesPanel from '../components/PropertiesPanel.tsx';
import CanvasElement from "./CanvasElement.tsx";

export interface Point {
    x: number;
    y: number;
}

function isCanvasRenderableElement(el: Element): el is Element & { type: 'svg' | 'text' } {
    return el.type === 'svg' || el.type === 'text';
}

type TransformUpdates = Partial<{
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    scaleX: number;
    scaleY: number;
}>;

const InteractiveCanvasWithContextMenu: React.FC = () => {
    const [showSearch, setShowSearch] = useState(false);
    const [showAlignmentTools, setShowAlignmentTools] = useState(false);
    const [isSelecting, setIsSelecting] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });
    const [contextMenuVisible, setContextMenuVisible] = useState(false);
    const [sidebarMenuPosition, setSidebarMenuPosition] = useState({ x: 0, y: 0 });
    const [sidebarMenuVisible, setSidebarMenuVisible] = useState(false);
    const [showDownloadMenu, setShowDownloadMenu] = useState(false);
    const stageRef = useRef<Konva.Stage>(null);
    const lastPosRef = useRef<Point | null>(null);

    const {
        elements,
        lines,
        selectedElement,
        selectedLine,
        selectedControlPoint,
        selectedPointIndex,
        selectedTool,
        isDraggingControlPoint,
        selectionRectangle,
        selectElement,
        selectLine,
        selectControlPoint,
        updateControlPoint,
        clearSelection,
        resetControlPoint,
        deleteLine,
        deleteElement,
        duplicateElement,
        updateElement,
        zoom,
        panX,
        panY,
        getSelectedElements,
        copySelectedElements,
        cutSelectedElements,
        pasteElements,
        hasClipboardData,
        selectAllElements,
        createGroup,
        clearCanvas,
        lineDrawingState,
        startLineDrawing,
        finishLineDrawing,
        startSelectionRectangle,
        updateSelectionRectangle,
        finishSelectionRectangle,
        addOrthogonalPoint,
        updateOrthogonalPoint,
        moveSelectedElements,
        unit,
        scale,
        areAllElementsSelected,
        updateLinePoints,
    } = useCanvasStore();

    const handleElementClick = useCallback(
        (id: string) => {
            if (selectedTool === "line") {
                if (!lineDrawingState.isDrawing) {
                    startLineDrawing(id);
                } else {
                    finishLineDrawing(id);
                }
            } else {
                selectElement(id);
            }
            setContextMenuVisible(false);
        },
        [selectedTool, selectElement, lineDrawingState.isDrawing, startLineDrawing, finishLineDrawing]
    );

    const handleLineSelect = useCallback(
        (lineId: string) => {
            selectLine(lineId);
            setContextMenuVisible(false);
        },
        [selectLine]
    );

    const handleLineContextMenu = useCallback(
        (lineId: string, e: KonvaEventObject<PointerEvent>) => {
            e.evt.preventDefault();
            e.cancelBubble = true;
            const stage = e.target.getStage();
            if (!stage) return;

            const pointer = stage.getPointerPosition();
            if (!pointer) return;

            const containerRect = stage.container().getBoundingClientRect();
            const canvasX = pointer.x * zoom + panX;
            const canvasY = pointer.y * zoom + panY;
            const offset = 10;
            const absX = containerRect.left + canvasX + offset;
            const absY = containerRect.top + canvasY + offset;

            requestAnimationFrame(() => {
                selectLine(lineId);
                setContextMenuPosition({ x: absX, y: absY });
                setContextMenuVisible(true);
                setSidebarMenuVisible(false);
            });
        },
        [selectLine, zoom, panX, panY]
    );

    const handleControlPointSelect = useCallback(
        (lineId: string) => {
            selectControlPoint(lineId);
            setContextMenuVisible(false);
        },
        [selectControlPoint]
    );

    const handleControlPointDrag = useCallback(
        (lineId: string, point: Point) => {
            updateControlPoint(lineId, point);
        },
        [updateControlPoint]
    );

    const handlePointDrag = useCallback(
        (lineId: string, index: number, point: Point | Point[]) => {
            if (Array.isArray(point)) {
                updateOrthogonalPoint(lineId, index, point[0]);
            } else {
                updateOrthogonalPoint(lineId, index, point);
            }
        },
        [updateOrthogonalPoint]
    );

    const handleAddPoint = useCallback(
        (lineId: string, point: Point) => {
            addOrthogonalPoint(lineId, point);
            selectLine(lineId);
        },
        [addOrthogonalPoint, selectLine]
    );

    const handleElementTransform = useCallback(
        (id: string, updates: TransformUpdates) => {
            updateElement(id, updates);
        },
        [updateElement]
    );

    const handleStageClick = useCallback(
        (e: KonvaEventObject<MouseEvent | TouchEvent>) => {
            if (e.evt.type === "contextmenu") return;
            if (e.target === e.target.getStage()) {
                console.log("Stage click triggered", e.target);
                clearSelection();
                setContextMenuVisible(false);
                setSidebarMenuVisible(false);
                setShowDownloadMenu(false);
            }
        },
        [clearSelection]
    );

    const handleStageMouseDown = useCallback(
        (e: KonvaEventObject<MouseEvent>) => {
            if (selectedTool === 'select' && e.target === e.target.getStage()) {
                const stage = e.target.getStage();
                if (!stage) return;

                const pointer = stage.getPointerPosition();
                if (!pointer) return;

                if (getSelectedElements().length > 0) {
                    setIsDragging(true);
                    lastPosRef.current = { x: pointer.x, y: pointer.y };
                } else {
                    setIsSelecting(true);
                    startSelectionRectangle(pointer.x, pointer.y);
                    clearSelection();
                }
            }
        },
        [selectedTool, startSelectionRectangle, clearSelection, getSelectedElements]
    );

    const handleStageMouseMove = useCallback(
        (e: KonvaEventObject<MouseEvent>) => {
            const stage = e.target.getStage();
            if (!stage) return;

            const pointer = stage.getPointerPosition();
            if (!pointer) return;

            if (isSelecting) {
                updateSelectionRectangle(pointer.x, pointer.y);
            } else if (isDragging && selectedTool === 'select' && getSelectedElements().length > 0) {
                if (lastPosRef.current) {
                    const deltaX = (pointer.x - lastPosRef.current.x) / zoom;
                    const deltaY = (pointer.y - lastPosRef.current.y) / zoom;
                    moveSelectedElements(deltaX, deltaY);

                    if (areAllElementsSelected()) {
                        lines.forEach((line) => {
                            if (line.connectionType === 'bezier' && line.controlPoint) {
                                updateLinePoints(line.id, {
                                    controlPoint: {
                                        x: line.controlPoint.x + deltaX,
                                        y: line.controlPoint.y + deltaY,
                                    },
                                });
                            } else if (line.connectionType === 'orthogonal' && line.orthogonalPoints) {
                                const updatedPoints = line.orthogonalPoints.map((point) => ({
                                    x: point.x + deltaX,
                                    y: point.y + deltaY,
                                }));
                                updateLinePoints(line.id, {
                                    orthogonalPoints: updatedPoints,
                                });
                            }
                        });
                    }

                    lastPosRef.current = { x: pointer.x, y: pointer.y };
                }
            }
        },
        [isSelecting, isDragging, selectedTool, getSelectedElements, moveSelectedElements, updateSelectionRectangle, zoom, areAllElementsSelected, lines, updateLinePoints]
    );

    const handleStageMouseUp = useCallback(() => {
        if (isSelecting) {
            setIsSelecting(false);
            finishSelectionRectangle();
        }
        if (isDragging) {
            setIsDragging(false);
            lastPosRef.current = null;
        }
    }, [isSelecting, isDragging, finishSelectionRectangle]);

    const handleStageContextMenu = useCallback(
        (e: KonvaEventObject<PointerEvent>) => {
            e.evt.preventDefault();
            if (sidebarMenuVisible) setSidebarMenuVisible(false);

            const stage = e.target.getStage();
            if (!stage) return;

            const pointer = stage.getPointerPosition();
            if (!pointer) return;

            const containerRect = stage.container().getBoundingClientRect();
            const canvasX = pointer.x * zoom + panX;
            const canvasY = pointer.y * zoom + panY;
            const offset = 10;
            const absX = containerRect.left + canvasX + offset;
            const absY = containerRect.top + canvasY + offset;

            if (e.target === stage) {
                requestAnimationFrame(() => {
                    setContextMenuPosition({ x: absX, y: absY });
                    setContextMenuVisible(true);
                    clearSelection();
                });
            }
        },
        [panX, panY, zoom, clearSelection, sidebarMenuVisible]
    );

    const handleSidebarContextMenu = useCallback(
        (e: React.MouseEvent<HTMLDivElement>) => {
            e.preventDefault();

            if (contextMenuVisible) setContextMenuVisible(false);

            setSidebarMenuPosition({ x: e.clientX, y: e.clientY });
            setSidebarMenuVisible(true);
        },
        [contextMenuVisible]
    );

    const handleDownloadClick = useCallback(() => {
        setShowDownloadMenu(!showDownloadMenu);
        setContextMenuVisible(false);
        setSidebarMenuVisible(false);
    }, [showDownloadMenu]);

    const handleDownload = useCallback((format: 'png' | 'jpeg') => {
        if (!stageRef.current) return;

        const stage = stageRef.current;

        const originalPanX = panX;
        const originalPanY = panY;
        const originalZoom = zoom;

        stage.x(0);
        stage.y(0);
        stage.scaleX(1);
        stage.scaleY(1);

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        elements.forEach((el) => {
            const width = el.width ?? 60;
            const height = el.height ?? 60;
            minX = Math.min(minX, el.x);
            minY = Math.min(minY, el.y);
            maxX = Math.max(maxX, el.x + width);
            maxY = Math.max(maxY, el.y + height);
        });

        lines.forEach((line) => {
            const startEl = elements.find((e) => e.id === line.startElementId);
            const endEl = elements.find((e) => e.id === line.endElementId);
            if (startEl && endEl) {
                const startCenter = { x: startEl.x + (startEl.width ?? 60) / 2, y: startEl.y + (startEl.height ?? 60) / 2 };
                const endCenter = { x: endEl.x + (endEl.width ?? 60) / 2, y: endEl.y + (endEl.height ?? 60) / 2 };
                if (line.connectionType === 'bezier' && line.controlPoint) {
                    minX = Math.min(minX, startCenter.x, endCenter.x, line.controlPoint.x);
                    minY = Math.min(minY, startCenter.y, endCenter.y, line.controlPoint.y);
                    maxX = Math.max(maxX, startCenter.x, endCenter.x, line.controlPoint.x);
                    maxY = Math.max(maxY, startCenter.y, endCenter.y, line.controlPoint.y);
                } else if (line.connectionType === 'orthogonal' && line.orthogonalPoints) {
                    line.orthogonalPoints.forEach((point) => {
                        minX = Math.min(minX, point.x);
                        minY = Math.min(minY, point.y);
                        maxX = Math.max(maxX, point.x);
                        maxY = Math.max(maxY, point.y);
                    });
                }
            }
        });

        const scaleFactor = 4;
        const exportWidth = 680 * scaleFactor;
        const exportHeight = 477 * scaleFactor;

        const contentWidth = maxX - minX;
        const contentHeight = maxY - minY;
        const padding = 20 * scaleFactor;
        const scaleX = (exportWidth - 2 * padding) / contentWidth;
        const scaleY = (exportHeight - 2 * padding) / contentHeight;
        const contentScale = Math.min(scaleX, scaleY, 1);

        stage.width(exportWidth);
        stage.height(exportHeight);
        stage.scaleX(contentScale * scaleFactor);
        stage.scaleY(contentScale * scaleFactor);
        stage.x(-minX * contentScale * scaleFactor + (exportWidth - contentWidth * contentScale * scaleFactor) / 2);
        stage.y(-minY * contentScale * scaleFactor + (exportHeight - contentHeight * contentScale * scaleFactor) / 2);

        const layers = stage.getLayers();
        const scaleBarLayer = layers[2];
        const originalVisibility = scaleBarLayer.visible();
        scaleBarLayer.visible(false);

        const backgroundLayer = new Konva.Layer();
        const backgroundRect = new Konva.Rect({
            x: 0,
            y: 0,
            width: exportWidth,
            height: exportHeight,
            fill: '#ffffff',
        });
        backgroundLayer.add(backgroundRect);
        stage.add(backgroundLayer);
        backgroundLayer.moveToBottom();

        const dataURL = stage.toDataURL({
            mimeType: `image/${format}`,
            quality: format === 'jpeg' ? 0.9 : undefined,
            pixelRatio: scaleFactor,
        });

        backgroundLayer.destroy();
        scaleBarLayer.visible(originalVisibility);

        stage.x(originalPanX);
        stage.y(originalPanY);
        stage.scaleX(originalZoom);
        stage.scaleY(originalZoom);
        stage.width(window.innerWidth - 200);
        stage.height(window.innerHeight);

        const link = document.createElement('a');
        link.href = dataURL;
        link.download = `schema_${Date.now()}.${format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setShowDownloadMenu(false);
    }, [panX, panY, zoom, elements, lines]);

    const getSidebarContextMenuItems = useCallback((): ContextMenuItem[] => [
        {
            id: "settings",
            label: "Paramètres du panneau",
            icon: <PropertiesIcon />,
            onClick: () => {
                alert("Ouvrir les paramètres du panneau latéral");
                setSidebarMenuVisible(false);
            },
        },
        {
            id: "refresh",
            label: "Rafraîchir",
            icon: <PropertiesIcon />,
            onClick: () => {
                alert("Contenu du panneau rafraîchi !");
                setSidebarMenuVisible(false);
            },
        },
        { id: "separator", label: "", separator: true, onClick: () => {} },
        {
            id: "close",
            label: "Fermer le menu",
            icon: <DeleteIcon />,
            onClick: () => setSidebarMenuVisible(false),
        },
    ], []);

    const getElementContextMenuItems = useCallback(
        (elementId: string): ContextMenuItem[] => {
            const selectedElements = getSelectedElements();
            const isMultipleSelection = selectedElements.length > 1;
            const hasClipboard = hasClipboardData();

            return [
                {
                    id: "edit",
                    label: "Modifier",
                    icon: <EditIcon />,
                    onClick: () => { console.log("Modifier l'élément:", elementId); },
                },
                {
                    id: "copy-paste",
                    label: hasClipboard ? "Coller" : "Copier",
                    icon: <CopyIcon />,
                    onClick: () => {
                        if (hasClipboard) {
                            pasteElements(contextMenuPosition.x, contextMenuPosition.y);
                            console.log("Coller à la position:", contextMenuPosition);
                        } else {
                            if (!selectedElements.some(el => el.id === elementId)) {
                                selectElement(elementId);
                            }
                            copySelectedElements();
                            console.log("Copier l'élément:", elementId);
                        }
                    },
                },
                {
                    id: "cut",
                    label: "Couper",
                    icon: <EditIcon />,
                    onClick: () => {
                        if (!selectedElements.some(el => el.id === elementId)) {
                            selectElement(elementId);
                        }
                        cutSelectedElements();
                    },
                },
                {
                    id: "duplicate",
                    label: "Dupliquer",
                    icon: <CopyIcon />,
                    onClick: () => duplicateElement?.(elementId),
                },
                { id: "separator1", label: "", separator: true, onClick: () => {} },
                ...(isMultipleSelection ? [{
                    id: "group",
                    label: "Grouper",
                    icon: <PropertiesIcon />,
                    onClick: () => {
                        const elementIds = selectedElements.map(el => el.id);
                        createGroup(elementIds);
                        console.log("Grouper les éléments:", elementIds);
                    },
                }] : []),
                {
                    id: "properties",
                    label: "Propriétés",
                    icon: <PropertiesIcon />,
                    onClick: () => { console.log("Afficher les propriétés de l'élément:", elementId); },
                },
                { id: "separator2", label: "", separator: true, onClick: () => {} },
                {
                    id: "delete",
                    label: "Supprimer",
                    icon: <DeleteIcon />,
                    onClick: () => deleteElement?.(elementId),
                },
            ];
        },
        [deleteElement, duplicateElement, selectElement, copySelectedElements, cutSelectedElements, createGroup, getSelectedElements, hasClipboardData, pasteElements, contextMenuPosition]
    );

    const getLineContextMenuItems = useCallback(
        (lineId: string): ContextMenuItem[] => {
            const line = lines.find((l) => l.id === lineId);
            return [
                {
                    id: "prompt",
                    label: "Choose a color for this link based on the P&ID standard to clearly represent its function:\n- Green: Process Fluid\n- Blue: Water\n- Red: Steam\n- Yellow: Air\n- Purple: Chemical\n- Orange: Instrumentation Signal",
                    onClick: () => {},
                    disabled: true,
                },
                {
                    id: "color-green",
                    label: "Process Fluid (Green)",
                    icon: <div style={{ width: 16, height: 16, backgroundColor: "#00FF00", marginRight: 8 }} />,
                    onClick: () => {
                        useCanvasStore.getState().updateLineStyle(lineId, { stroke: "#00FF00" });
                        setContextMenuVisible(false);
                    },
                },
                {
                    id: "color-blue",
                    label: "Water (Blue)",
                    icon: <div style={{ width: 16, height: 16, backgroundColor: "#0000FF", marginRight: 8 }} />,
                    onClick: () => {
                        useCanvasStore.getState().updateLineStyle(lineId, { stroke: "#0000FF" });
                        setContextMenuVisible(false);
                    },
                },
                {
                    id: "color-red",
                    label: "Steam (Red)",
                    icon: <div style={{ width: 16, height: 16, backgroundColor: "#FF0000", marginRight: 8 }} />,
                    onClick: () => {
                        useCanvasStore.getState().updateLineStyle(lineId, { stroke: "#FF0000" });
                        setContextMenuVisible(false);
                    },
                },
                {
                    id: "color-yellow",
                    label: "Air (Yellow)",
                    icon: <div style={{ width: 16, height: 16, backgroundColor: "#FFFF00", marginRight: 8 }} />,
                    onClick: () => {
                        useCanvasStore.getState().updateLineStyle(lineId, { stroke: "#FFFF00" });
                        setContextMenuVisible(false);
                    },
                },
                {
                    id: "color-purple",
                    label: "Chemical (Purple)",
                    icon: <div style={{ width: 16, height: 16, backgroundColor: "#800080", marginRight: 8 }} />,
                    onClick: () => {
                        useCanvasStore.getState().updateLineStyle(lineId, { stroke: "#800080" });
                        setContextMenuVisible(false);
                    },
                },
                {
                    id: "color-orange",
                    label: "Instrumentation Signal (Orange)",
                    icon: <div style={{ width: 16, height: 16, backgroundColor: "#FFA500", marginRight: 8 }} />,
                    onClick: () => {
                        useCanvasStore.getState().updateLineStyle(lineId, { stroke: "#FFA500" });
                        setContextMenuVisible(false);
                    },
                },
                { id: "separator1", label: "", separator: true, onClick: () => {} },
                {
                    id: "edit-line",
                    label: "Modifier la ligne",
                    icon: <EditIcon />,
                    onClick: () => {
                        console.log("Modifier la ligne:", lineId);
                        selectLine(lineId);
                    },
                },
                {
                    id: "toggle-type",
                    label: line?.connectionType === 'bezier' ? "Basculer en orthogonale" : "Basculer en courbe",
                    icon: <PropertiesIcon />,
                    onClick: () => {
                        if (line) {
                            useCanvasStore.getState().updateLineConnectionType(
                                lineId,
                                line.connectionType === 'bezier' ? 'orthogonal' : 'bezier'
                            );
                            selectLine(lineId);
                        }
                        setContextMenuVisible(false);
                    },
                },
                {
                    id: "reset-control",
                    label: "Réinitialiser les points de contrôle",
                    icon: <PropertiesIcon />,
                    onClick: () => {
                        console.log("Réinitialiser les points de contrôle:", lineId);
                        resetControlPoint(lineId);
                    },
                },
                { id: "separator2", label: "", separator: true, onClick: () => {} },
                {
                    id: "delete-line",
                    label: "Supprimer la ligne",
                    icon: <DeleteIcon />,
                    onClick: () => {
                        console.log("Supprimer la ligne:", lineId);
                        deleteLine(lineId);
                    },
                },
            ];
        },
        [selectLine, resetControlPoint, deleteLine, lines]
    );

    const getCanvasContextMenuItems = useCallback((): ContextMenuItem[] => [
        {
            id: "paste",
            label: "Coller",
            icon: <CopyIcon />,
            disabled: !hasClipboardData(),
            onClick: () => {
                pasteElements(contextMenuPosition.x, contextMenuPosition.y);
                console.log("Coller depuis le presse-papiers à la position:", contextMenuPosition);
                setContextMenuVisible(false);
            },
        },
        { id: "separator1", label: "", separator: true, onClick: () => {} },
        {
            id: "search",
            label: "Rechercher des éléments",
            icon: <PropertiesIcon />,
            onClick: () => {
                setShowSearch(true);
                setContextMenuVisible(false);
                console.log("Ouvrir la recherche d'éléments");
            },
        },
        {
            id: "alignment-tools",
            label: "Outils d'alignement",
            icon: <PropertiesIcon />,
            onClick: () => {
                setShowAlignmentTools(true);
                setContextMenuVisible(false);
                console.log("Ouvrir les outils d'alignement");
            },
        },
        {
            id: "select-all",
            label: "Tout sélectionner",
            icon: <PropertiesIcon />,
            onClick: () => {
                selectAllElements();
                setContextMenuVisible(false);
                console.log("Sélectionner tous les éléments");
            },
        },
        { id: "separator2", label: "", separator: true, onClick: () => {} },
        {
            id: "clear-all",
            label: "Tout effacer",
            icon: <DeleteIcon />,
            onClick: () => {
                clearCanvas();
                setContextMenuVisible(false);
                console.log("Effacer tout le canvas");
            },
        },
    ], [hasClipboardData, pasteElements, selectAllElements, contextMenuPosition, clearCanvas]);

    const handleKeyDown = useCallback(
        (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;
            const isInputField =
                target.tagName === 'INPUT' ||
                target.tagName === 'TEXTAREA' ||
                target.isContentEditable;

            if (isInputField) return;

            console.log('Canvas keydown:', e.key);

            switch (e.key.toLowerCase()) {
                case "delete":
                case "backspace":
                    if (selectedLine) {
                        e.preventDefault();
                        deleteLine(selectedLine);
                    } else if (selectedElement && deleteElement) {
                        e.preventDefault();
                        deleteElement(selectedElement);
                    }
                    break;
                case "escape":
                    e.preventDefault();
                    clearSelection();
                    setShowSearch(false);
                    setShowAlignmentTools(false);
                    setContextMenuVisible(false);
                    setSidebarMenuVisible(false);
                    setShowDownloadMenu(false);
                    break;
                case "enter":
                    if (selectedControlPoint) {
                        e.preventDefault();
                        resetControlPoint(selectedControlPoint);
                    }
                    break;
                case "f":
                    if (e.ctrlKey) {
                        e.preventDefault();
                        setShowSearch(true);
                    }
                    break;
                case "g":
                    if (e.ctrlKey && !e.shiftKey) {
                        e.preventDefault();
                        const selectedElements = getSelectedElements();
                        if (selectedElements.length > 1) {
                            const elementIds = selectedElements.map(el => el.id);
                            createGroup(elementIds);
                        }
                    }
                    break;
                case "a":
                    if (e.ctrlKey) {
                        e.preventDefault();
                        selectAllElements();
                    }
                    break;
                case "c":
                    if (e.ctrlKey) {
                        e.preventDefault();
                        copySelectedElements();
                    }
                    break;
                case "x":
                    if (e.ctrlKey) {
                        e.preventDefault();
                        cutSelectedElements();
                    }
                    break;
                case "v":
                    if (e.ctrlKey) {
                        e.preventDefault();
                        pasteElements();
                    }
                    break;
                case "r":
                    if (e.ctrlKey && selectedControlPoint) {
                        e.preventDefault();
                        resetControlPoint(selectedControlPoint);
                    }
                    break;
            }
        },
        [
            selectedLine,
            selectedElement,
            selectedControlPoint,
            deleteLine,
            deleteElement,
            clearSelection,
            resetControlPoint,
            getSelectedElements,
            createGroup,
            selectAllElements,
            copySelectedElements,
            cutSelectedElements,
            pasteElements,
        ]
    );

    useEffect(() => {
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [handleKeyDown]);

    const getCursor = useCallback(() => {
        if (selectedTool === "line") return "crosshair";
        if (isDraggingControlPoint) return "grabbing";
        if (selectedControlPoint) return "grab";
        return "default";
    }, [selectedTool, isDraggingControlPoint, selectedControlPoint]);

    const scaleBarLength = 100;
    const scaleBarPixelLength = scaleBarLength * scale;
    const scaleBarY = 50;

    const handleContextMenuPositionChange = useCallback((newPosition: Point) => {
        console.log("Updating context menu position", newPosition);
        setContextMenuPosition(newPosition);
    }, []);

    const handleSidebarMenuPositionChange = useCallback((newPosition: Point) => {
        setSidebarMenuPosition(newPosition);
    }, []);

    return (
        <>
            <div
                style={{
                    cursor: getCursor(),
                    width: "100vw",
                    height: "100vh",
                    position: "relative",
                }}
            >
                <div
                    style={{
                        position: "absolute",
                        top: "10px",
                        left: "50%",
                        transform: "translateX(-50%)",
                        zIndex: 1000,
                    }}
                >
                    <button
                        onClick={handleDownloadClick}
                        style={{
                            width: "40px",
                            height: "40px",
                            borderRadius: "50%",
                            backgroundColor: "#ffffff",
                            border: "1px solid #ccc",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            cursor: "pointer",
                            boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                            overflow: "visible",
                            padding: 0,
                        }}
                        title="Download schema"
                    >
                        <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#000000"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="12" cy="12" r="10" />
                            <path d="M12 8v8" />
                            <path d="M8 12l4 4 4-4" />
                        </svg>
                    </button>
                    {showDownloadMenu && (
                        <div
                            style={{
                                position: "absolute",
                                top: "50px",
                                left: "90%",
                                transform: "translateX(-50%)",
                                backgroundColor: "#fff",
                                border: "1px solid #ccc",
                                borderRadius: "4px",
                                boxShadow: "0 2px 4px rgba(0,0,0,0.2)",
                                zIndex: 1001,
                                padding: "5px",
                            }}
                        >
                            <button
                                onClick={() => handleDownload('png')}
                                style={{
                                    display: "block",
                                    width: "100px",
                                    padding: "8px",
                                    textAlign: "left",
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    fontSize: "14px",
                                }}
                            >
                                Download as PNG
                            </button>
                            <button
                                onClick={() => handleDownload('jpeg')}
                                style={{
                                    display: "block",
                                    width: "100px",
                                    padding: "8px",
                                    textAlign: "left",
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    fontSize: "14px",
                                }}
                            >
                                Download as JPEG
                            </button>
                        </div>
                    )}
                </div>
                <Stage
                    ref={stageRef}
                    width={window.innerWidth - 200}
                    height={window.innerHeight}
                    scaleX={zoom}
                    scaleY={zoom}
                    x={panX}
                    y={panY}
                    onClick={handleStageClick}
                    onTap={handleStageClick}
                    onMouseDown={handleStageMouseDown}
                    onMouseMove={handleStageMouseMove}
                    onMouseUp={handleStageMouseUp}
                    onContextMenu={handleStageContextMenu}
                >
                    <Layer>
                        {lines.map((line) => (
                            <UltimateConnectionLine
                                key={line.id}
                                line={line}
                                isSelected={selectedLine === line.id}
                                onSelect={() => handleLineSelect(line.id)}
                                onContextMenu={(e) => handleLineContextMenu(line.id, e)}
                                onControlPointSelect={() => handleControlPointSelect(line.id)}
                                onControlPointDrag={handleControlPointDrag}
                                onAddPoint={handleAddPoint}
                                onPointDrag={handlePointDrag}
                                elements={elements}
                                isControlPointSelected={selectedControlPoint === line.id}
                                selectedPointIndex={selectedPointIndex}
                            />
                        ))}
                    </Layer>
                    <Layer>
                        {elements.filter(isCanvasRenderableElement).map((el) => (
                            <CanvasElement
                                key={el.id}
                                element={{
                                    ...el,
                                    scaleX: el.scaleX ?? 1,
                                    scaleY: el.scaleY ?? 1,
                                    rotation: el.rotation ?? 0,
                                }}
                                isSelected={selectedElement === el.id || (el.selected ?? false)}
                                isLineMode={selectedTool === "line"}
                                onSelect={() => handleElementClick(el.id)}
                                onTransform={handleElementTransform}
                                onLineConnect={() => handleElementClick(el.id)}
                            />
                        ))}
                        {selectionRectangle.isActive && (
                            <Rect
                                x={Math.min(selectionRectangle.startX, selectionRectangle.endX)}
                                y={Math.min(selectionRectangle.startY, selectionRectangle.endY)}
                                width={Math.abs(selectionRectangle.endX - selectionRectangle.startX)}
                                height={Math.abs(selectionRectangle.endY - selectionRectangle.startY)}
                                fill="rgba(0, 123, 255, 0.1)"
                                stroke="rgba(0, 123, 255, 0.5)"
                                strokeWidth={1}
                                dash={[5, 5]}
                                listening={false}
                            />
                        )}
                    </Layer>
                    <Layer>
                        <Line
                            points={[50, scaleBarY, 50 + scaleBarPixelLength, scaleBarY]}
                            stroke="black"
                            strokeWidth={2}
                            listening={false}
                        />
                        <Line
                            points={[50, scaleBarY - 5, 50, scaleBarY + 5]}
                            stroke="black"
                            strokeWidth={2}
                            listening={false}
                        />
                        <Line
                            points={[50 + scaleBarPixelLength, scaleBarY - 5, 50 + scaleBarPixelLength, scaleBarY + 5]}
                            stroke="black"
                            strokeWidth={2}
                            listening={false}
                        />
                        <Text
                            x={50}
                            y={scaleBarY + 10}
                            text={`${scaleBarLength} ${unit}`}
                            fontSize={12}
                            fill="black"
                            listening={false}
                        />
                    </Layer>
                </Stage>

                <ContextMenu
                    items={
                        selectedElement
                            ? getElementContextMenuItems(selectedElement)
                            : selectedLine
                                ? getLineContextMenuItems(selectedLine)
                                : getCanvasContextMenuItems()
                    }
                    position={contextMenuPosition}
                    visible={contextMenuVisible}
                    onClose={() => setContextMenuVisible(false)}
                    onPositionChange={handleContextMenuPositionChange}
                />

                <div
                    style={{
                        position: "absolute",
                        right: 0,
                        top: 0,
                        width: "200px",
                        height: "100vh",
                        backgroundColor: "#eaeaea",
                        borderLeft: "1px solid #ccc",
                        userSelect: "none",
                        padding: "16px",
                        pointerEvents: "auto",
                        zIndex: 9999,
                    }}
                    onContextMenu={handleSidebarContextMenu}
                >
                    <PropertiesPanel />
                </div>

                <ContextMenu
                    items={getSidebarContextMenuItems()}
                    position={sidebarMenuPosition}
                    visible={sidebarMenuVisible}
                    onClose={() => setSidebarMenuVisible(false)}
                    onPositionChange={handleSidebarMenuPositionChange}
                />
            </div>

            {showSearch && <SearchBar isVisible={true} onClose={() => setShowSearch(false)} />}
            {showAlignmentTools && <AlignmentTools isVisible={true} onClose={() => setShowAlignmentTools(false)} />}
        </>
    );
};

export default InteractiveCanvasWithContextMenu;