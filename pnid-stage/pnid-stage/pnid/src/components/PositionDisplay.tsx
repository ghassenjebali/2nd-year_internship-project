import React, { useEffect, useState } from 'react';
import useCanvasStore from '../store/canvasStore';

const PositionDisplay: React.FC = () => {
    const {
        selectedElement,
        getSelectedElementPosition,
        getSelectedElements,
        areAllElementsSelected,
        elements,
        unit,
        scale,
        updateElementPositionWithScale
    } = useCanvasStore();

    const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
    const [editingX, setEditingX] = useState(false);
    const [editingY, setEditingY] = useState(false);
    const [tempX, setTempX] = useState('');
    const [tempY, setTempY] = useState('');

    useEffect(() => {
        const positionInfo = getSelectedElementPosition();
        if (positionInfo) {
            setPosition({ x: positionInfo.x, y: positionInfo.y });
        } else {
            setPosition(null);
        }
    }, [selectedElement, unit, scale, getSelectedElementPosition]);

    const handleXEdit = () => {
        if (position) {
            setTempX(position.x.toFixed(2));
            setEditingX(true);
        }
    };

    const handleYEdit = () => {
        if (position) {
            setTempY(position.y.toFixed(2));
            setEditingY(true);
        }
    };

    const handleXSave = () => {
        if (selectedElement && tempX) {
            const newX = parseFloat(tempX);
            if (!isNaN(newX) && position) {
                updateElementPositionWithScale(selectedElement, newX, position.y, unit);
            }
        }
        setEditingX(false);
    };

    const handleYSave = () => {
        if (selectedElement && tempY) {
            const newY = parseFloat(tempY);
            if (!isNaN(newY) && position) {
                updateElementPositionWithScale(selectedElement, position.x, newY, unit);
            }
        }
        setEditingY(false);
    };

    const handleKeyPress = (e: React.KeyboardEvent, isX: boolean) => {
        if (e.key === 'Enter') {
            if (isX) {
                handleXSave();
            } else {
                handleYSave();
            }
        } else if (e.key === 'Escape') {
            setEditingX(false);
            setEditingY(false);
        }
    };

    const selectedElements = getSelectedElements();
    const allSelected = areAllElementsSelected();
    const hasElements = elements.length > 0;

    // Cas 1: Aucun élément sélectionné - afficher seulement les contrôles globaux
    if (!selectedElement || selectedElements.length === 0) {
        return (
            <div className="position-display">
                <div className="scale-info">
                    <span className="scale-label">Échelle:</span>
                    <span className="scale-value">{scale}:1</span>
                </div>
            </div>
        );
    }

    // Cas 2: Tous les éléments sont sélectionnés - afficher seulement les éléments sélectionnés
    if (allSelected && hasElements) {
        return (
            <div className="position-display">
                <div className="position-info">
                    <span className="position-label">Éléments sélectionnés:</span>
                    <span className="position-value">{selectedElements.length} élément(s)</span>
                </div>
                <div className="scale-info">
                    <span className="scale-label">Échelle:</span>
                    <span className="scale-value">{scale}:1</span>
                </div>
            </div>
        );
    }

    // Cas 3: Un ou plusieurs éléments sélectionnés (mais pas tous) - affichage normal avec position
    if (!position) {
        return (
            <div className="position-display">
                <div className="scale-info">
                    <span className="scale-label">Échelle:</span>
                    <span className="scale-value">{scale}:1</span>
                </div>
            </div>
        );
    }

    return (
        <div className="position-display">
            <div className="position-info">
                <span className="position-label">Position:</span>
                <div className="position-coordinates">
                    <div className="coordinate-group">
                        <span className="coordinate-label">X</span>
                        {editingX ? (
                            <input
                                type="number"
                                value={tempX}
                                onChange={(e) => setTempX(e.target.value)}
                                onBlur={handleXSave}
                                onKeyDown={(e) => handleKeyPress(e, true)}
                                className="coordinate-input"
                                autoFocus
                            />
                        ) : (
                            <span
                                className="coordinate-value clickable"
                                onClick={handleXEdit}
                                title="Cliquer pour modifier"
                            >
                                {position.x.toFixed(2)}
                            </span>
                        )}
                        <span className="coordinate-unit">{unit}</span>
                    </div>
                    <div className="coordinate-group">
                        <span className="coordinate-label">Y</span>
                        {editingY ? (
                            <input
                                type="number"
                                value={tempY}
                                onChange={(e) => setTempY(e.target.value)}
                                onBlur={handleYSave}
                                onKeyDown={(e) => handleKeyPress(e, false)}
                                className="coordinate-input"
                                autoFocus
                            />
                        ) : (
                            <span
                                className="coordinate-value clickable"
                                onClick={handleYEdit}
                                title="Cliquer pour modifier"
                            >
                                {position.y.toFixed(2)}
                            </span>
                        )}
                        <span className="coordinate-unit">{unit}</span>
                    </div>
                </div>
            </div>
            {selectedElements.length > 1 && (
                <div className="selection-info">
                    <span className="selection-label">Sélection:</span>
                    <span className="selection-value">{selectedElements.length} élément(s)</span>
                </div>
            )}
            <div className="scale-info">
                <span className="scale-label">Échelle:</span>
                <span className="scale-value">{scale}:1</span>
            </div>
        </div>
    );
};

export default PositionDisplay;