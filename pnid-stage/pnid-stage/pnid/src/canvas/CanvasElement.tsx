import React, { useRef, useEffect, useState } from 'react';
import Konva from 'konva';
import { Group, Text, Path, Rect, Transformer } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import useCanvasStore from '../store/canvasStore';
import { Html } from 'react-konva-utils';

type ElementUpdates = Partial<{
    x: number;
    y: number;
    width: number;
    height: number;
    scaleX: number;
    scaleY: number;
    rotation: number;
    text?: string;
}>;

interface ElementData {
    id: string;
    name?: string; // <-- Add this
    elementCategory?: string;
    type?: 'text' | 'svg';
    x: number;
    y: number;
    width?: number;
    height?: number;
    scaleX: number;
    scaleY: number;
    rotation: number;
    text?: string;
    fontSize?: number;
    fontFamily?: string;
    color?: string;
    svg?: string;
    selected?: boolean;
}

interface ElementProps {
    element: ElementData;
    isSelected: boolean;
    isLineMode: boolean;
    onSelect: () => void;
    onTransform: (id: string, updates: ElementUpdates) => void;
    onLineConnect: (id: string) => void;
}

const CanvasElement: React.FC<ElementProps> = ({
                                                   element,
                                                   isSelected,
                                                   isLineMode,
                                                   onSelect,
                                                   onTransform,
                                                   onLineConnect,
                                               }) => {
    const textRef = useRef<Konva.Text>(null);
    const groupRef = useRef<Konva.Group>(null);
    const transformerRef = useRef<Konva.Transformer>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [textValue, setTextValue] = useState(element.text || 'New Text');
    const { zoom, panX, panY, updateElement } = useCanvasStore();

    useEffect(() => {
        const node = element.type === 'text' ? textRef.current : groupRef.current;
        if (isSelected && transformerRef.current && node && !isEditing) {
            transformerRef.current.nodes([node]);
            transformerRef.current.getLayer()?.batchDraw();
        }
    }, [isSelected, element.type, isEditing]);

    const handleTransformEnd = () => {
        const node = element.type === 'text' ? textRef.current : groupRef.current;
        if (node) {
            const scaleX = node.scaleX();
            const scaleY = node.scaleY();
            const rect = node.getClientRect();

            onTransform(element.id, {
                x: node.x(),
                y: node.y(),
                rotation: node.rotation(),
                scaleX,
                scaleY,
                width: Math.max(5, rect.width * scaleX),
                height: Math.max(5, rect.height * scaleY),
            });

            node.scaleX(1);
            node.scaleY(1);
        }
    };

    const handleClick = () => {
        if (isLineMode) {
            onLineConnect(element.id);
        } else {
            onSelect();
            // Set elementCategory based on element name or properties
            if (!element.elementCategory) {
                let category = 'Unknown';

                // Try to determine category from element name first
                if (element.name) {
                    const name = element.name.toLowerCase();
                    if (name.includes('junction') || name.includes('noeud')) category = 'Junction';
                    else if (name.includes('reservoir') || name.includes('réservoir')) category = 'Reservoir';
                    else if (name.includes('tank') || name.includes('réservoir') || name.includes('drum') || name.includes('vessel') || name.includes('reactor')) category = 'Tank';
                    else if (name.includes('pipe') || name.includes('tuyau') || name.includes('elbow') || name.includes('tee')) category = 'Pipe';
                    else if (name.includes('pump') || name.includes('pompe')) category = 'Pump';
                    else if (name.includes('valve') || name.includes('vanne')) category = 'Valve';
                    else if (name.includes('text') || name.includes('label') || name.includes('title') || name.includes('note')) category = 'Texte';
                }

                // Fallback to text content if available
                if (category === 'Unknown' && element.text) {
                    const text = element.text.toLowerCase();
                    if (text.includes('junction') || text.includes('noeud')) category = 'Junction';
                    else if (text.includes('reservoir') || text.includes('réservoir')) category = 'Reservoir';
                    else if (text.includes('tank') || text.includes('réservoir')) category = 'Tank';
                    else if (text.includes('pipe') || text.includes('tuyau')) category = 'Pipe';
                    else if (text.includes('pump') || text.includes('pompe')) category = 'Pump';
                    else if (text.includes('valve') || text.includes('vanne')) category = 'Valve';
                    else if (element.type === 'text') category = 'Texte';
                }

                // Final fallback to type mapping
                if (category === 'Unknown' && element.type) {
                    const typeToCategory: { [key: string]: string } = {
                        'junction': 'Junction',
                        'reservoir': 'Reservoir',
                        'tank': 'Tank',
                        'pipe': 'Pipe',
                        'pump': 'Pump',
                        'valve': 'Valve',
                        'text': 'Texte'
                    };
                    category = typeToCategory[element.type] || 'Junction'; // Default to Junction
                }

                updateElement(element.id, { elementCategory: category });
            }
        }
    };

    const handleDoubleClick = () => {
        if (element.type === 'text' && !isLineMode) {
            setIsEditing(true);
        }
    };

    const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setTextValue(e.target.value);
    };

    const handleTextBlur = () => {
        if (textValue.trim() === '') {
            // Delete element if text is empty
            useCanvasStore.getState().deleteElement(element.id);
        } else {
            updateElement(element.id, { text: textValue });
        }
        setIsEditing(false);
    };

    const handleTextKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        e.stopPropagation(); // Prevent key events from reaching the canvas
        console.log('Textarea key pressed:', e.key); // Debug log to track key events

        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleTextBlur();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            setIsEditing(false);
            setTextValue(element.text || 'New Text'); // Revert to original text
        }
        // Allow all other keys (Backspace, Delete, etc.) to work naturally
    };

    const handleDragEnd = (e: KonvaEventObject<DragEvent>) => {
        const newX = e.target.x();
        const newY = e.target.y();

        if (element.selected) {
            // If element is part of multiple selection, move all selected elements
            const deltaX = newX - element.x;
            const deltaY = newY - element.y;

            // Reset element to original position, moveSelectedElements handles movement
            e.target.x(element.x);
            e.target.y(element.y);

            useCanvasStore.getState().moveSelectedElements(deltaX, deltaY);
        } else {
            // Normal single element move
            onTransform(element.id, { x: newX, y: newY });
        }
    };

    const renderSVGElements = () => {
        if (!element.svg) {
            return (
                <Rect
                    width={50}
                    height={50}
                    fill={element.color ?? '#3b82f6'}
                    stroke={isSelected ? '#1d4ed8' : '#64748b'}
                    strokeWidth={2}
                />
            );
        }

        try {
            return (
                <Path
                    data={element.svg}
                    fill="none"
                    stroke={element.color ?? '#3b82f6'}
                    strokeWidth={2}
                    scale={{ x: 2, y: 2 }}
                />
            );
        } catch (error) {
            console.error('Error rendering SVG path:', element.svg, error);
            return (
                <Rect
                    x={0}
                    y={0}
                    width={50}
                    height={50}
                    fill={element.color ?? '#3b82f6'}
                    stroke={isSelected ? '#1d4ed8' : '#64748b'}
                    strokeWidth={2}
                />
            );
        }
    };

    return (
        <Group>
            {element.type === 'text' ? (
                <>
                    {!isEditing ? (
                        <Text
                            ref={textRef}
                            text={element.text || 'New Text'}
                            x={element.x}
                            y={element.y}
                            scaleX={element.scaleX}
                            scaleY={element.scaleY}
                            rotation={element.rotation}
                            fontSize={element.fontSize ?? 16}
                            fontFamily={element.fontFamily ?? 'Arial'}
                            fill={element.color ?? '#000'}
                            draggable={!isLineMode}
                            onClick={handleClick}
                            onTap={handleClick}
                            onDblClick={handleDoubleClick}
                            onDblTap={handleDoubleClick}
                            onDragEnd={handleDragEnd}
                            onTransformEnd={handleTransformEnd}
                        />
                    ) : (
                        <Html
                            divProps={{
                                style: {
                                    position: 'absolute',
                                    left: `${(element.x * zoom + panX)}px`,
                                    top: `${(element.y * zoom + panY)}px`,
                                    transform: `rotate(${element.rotation}deg) scale(${element.scaleX * zoom}, ${element.scaleY * zoom})`,
                                    transformOrigin: 'top left',
                                },
                            }}
                        >
                            <textarea
                                value={textValue}
                                onChange={handleTextChange}
                                onBlur={handleTextBlur}
                                onKeyDown={handleTextKeyDown}
                                autoFocus
                                style={{
                                    width: `${(element.width || 100) * zoom}px`,
                                    fontSize: `${(element.fontSize ?? 16) * zoom}px`,
                                    fontFamily: element.fontFamily ?? 'Arial',
                                    color: element.color ?? '#000',
                                    border: '1px solid #1d4ed8',
                                    background: 'white',
                                    padding: '2px',
                                    resize: 'none',
                                    outline: 'none',
                                    lineHeight: '1.2',
                                    overflow: 'hidden',
                                }}
                            />
                        </Html>
                    )}
                </>
            ) : (
                <Group
                    ref={groupRef}
                    x={element.x}
                    y={element.y}
                    scaleX={element.scaleX}
                    scaleY={element.scaleY}
                    rotation={element.rotation}
                    draggable={!isLineMode}
                    onClick={handleClick}
                    onTap={handleClick}
                    onDragEnd={handleDragEnd}
                    onTransformEnd={handleTransformEnd}
                >
                    {renderSVGElements()}
                </Group>
            )}

            {isSelected && !isLineMode && !isEditing && (
                <Transformer
                    ref={transformerRef}
                    boundBoxFunc={(oldBox, newBox) =>
                        newBox.width < 5 || newBox.height < 5 ? oldBox : newBox
                    }
                    enabledAnchors={element.type === 'text' ? ['top-left', 'top-right', 'bottom-left', 'bottom-right'] : []}
                    rotateEnabled={true}
                />
            )}
        </Group>
    );
};

export default CanvasElement;