import React from 'react';
import useCanvasStore from '../store/canvasStore';

type ToolType = 'select' | 'line' | 'move' | 'delete';

const CanvasToolbar: React.FC = () => {
    const {
        selectedTool,
        zoom,
        elements,
        selectedElement,
        selectedLine,
        setSelectedTool,
        setZoom,
        resetView,
        undo,
        redo,
        clearCanvas,
        deleteElement,
        deleteLine,
        duplicateElement,
        history,
        historyIndex,
        updateLineStyle,
    } = useCanvasStore();

    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < history.length - 1;
    const hasSelection = selectedElement !== null;
    const hasLineSelected = selectedLine !== null;
    const hasElements = elements.length > 0; // Fixed: Define hasElements

    const handleZoomIn = () => setZoom(Math.min(5, zoom * 1.2));
    const handleZoomOut = () => setZoom(Math.max(0.1, zoom / 1.2));
    const handleDeleteSelected = () => selectedElement && deleteElement(selectedElement);
    const handleDuplicateSelected = () => selectedElement && duplicateElement(selectedElement);

    const handleLineColorChange = (color: string) => {
        if (selectedLine) {
            updateLineStyle(selectedLine, { stroke: color });
        }
    };

    const toolButtons: { tool: ToolType; title: string; icon: React.ReactNode }[] = [
        {
            tool: 'select',
            title: "Sélectionner (V)",
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polygon points="3 3 21 12 3 21 3 3" />
                </svg>
            ),
        },
        {
            tool: 'line',
            title: "Dessiner ligne (L)",
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="5" y1="19" x2="19" y2="5" />
                </svg>
            ),
        },
        {
            tool: 'move',
            title: "Déplacer (M)",
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2v20M2 12h20" />
                </svg>
            ),
        },
        {
            tool: 'delete',
            title: "Supprimer (Del)",
            icon: (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
            ),
        },
    ];

    const colorOptions = [
        { label: "Bleu (Eau)", value: "#0000FF" },
        { label: "Rouge (Vapeur)", value: "#FF0000" },
        { label: "Vert (Gaz)", value: "#008000" },
        { label: "Noir (Défaut)", value: "#000000" },
        { label: "Gris (Autre)", value: "#808080" },
    ];

    return (
        <div className="canvas-toolbar">
            {/* Tool selection buttons */}
            <div className="toolbar-section">
                <div className="tool-group">
                    {toolButtons.map(({ tool, title, icon }) => (
                        <button
                            key={tool}
                            className={`toolbar-btn ${selectedTool === tool ? 'active' : ''}`}
                            onClick={() => setSelectedTool(tool)}
                            title={title}
                            disabled={tool === 'delete' && !hasSelection && !hasLineSelected}
                            type="button"
                        >
                            {icon}
                        </button>
                    ))}
                </div>
            </div>

            <div className="toolbar-separator"></div>

            {/* Duplication & deletion */}
            <div className="tool-group">
                <button
                    className="toolbar-btn"
                    onClick={handleDuplicateSelected}
                    disabled={!hasSelection}
                    title="Dupliquer l'élément sélectionné (Ctrl+D)"
                    type="button"
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                    </svg>
                </button>
                <button
                    className="toolbar-btn delete"
                    onClick={hasLineSelected ? () => selectedLine && deleteLine(selectedLine) : handleDeleteSelected}
                    disabled={!hasSelection && !hasLineSelected}
                    title="Supprimer l'élément ou la ligne sélectionnée (Delete)"
                    type="button"
                >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3,6 5,6 21,6" />
                        <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6" />
                        <line x1="10" y1="11" x2="10" y2="17" />
                        <line x1="14" y1="11" x2="14" y2="17" />
                    </svg>
                </button>
            </div>

            {/* Line color selection */}
            {hasLineSelected && (
                <div className="toolbar-section">
                    <div className="tool-group">
                        <h4>Couleur de la ligne</h4>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            {colorOptions.map(({ label, value }) => (
                                <button
                                    key={value}
                                    className="toolbar-btn"
                                    style={{
                                        backgroundColor: value,
                                        width: '24px',
                                        height: '24px',
                                        border: '1px solid #ccc',
                                        borderRadius: '4px',
                                        padding: 0,
                                    }}
                                    onClick={() => handleLineColorChange(value)}
                                    title={label}
                                    type="button"
                                />
                            ))}
                        </div>
                    </div>
                </div>
            )}

            <div className="toolbar-separator"></div>

            {/* History (undo/redo) */}
            <div className="toolbar-section">
                <div className="tool-group">
                    <button
                        className="toolbar-btn"
                        onClick={undo}
                        disabled={!canUndo}
                        title="Annuler (Ctrl+Z)"
                        type="button"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 7v6h6" />
                            <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
                        </svg>
                    </button>
                    <button
                        className="toolbar-btn"
                        onClick={redo}
                        disabled={!canRedo}
                        title="Refaire (Ctrl+Y)"
                        type="button"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 7v6h-6" />
                            <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Zoom */}
            <div className="toolbar-section">
                <div className="tool-group">
                    <button
                        className="toolbar-btn"
                        onClick={handleZoomOut}
                        disabled={zoom <= 0.1}
                        title="Zoom arrière (-)"
                        type="button"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="11" cy="11" r="8" />
                            <path d="M21 21l-4.35-4.35" />
                            <line x1="8" y1="11" x2="14" y2="11" />
                        </svg>
                    </button>
                    <div className="zoom-display">{Math.round(zoom * 100)}%</div>
                    <button
                        className="toolbar-btn"
                        onClick={handleZoomIn}
                        disabled={zoom >= 5}
                        title="Zoom avant (+)"
                        type="button"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="11" cy="11" r="8" />
                            <path d="M21 21l-4.35-4.35" />
                            <line x1="11" y1="8" x2="11" y2="14" />
                            <line x1="8" y1="11" x2="14" y2="11" />
                        </svg>
                    </button>
                    <button
                        className="toolbar-btn"
                        onClick={resetView}
                        title="Ajuster à la fenêtre (0)"
                        type="button"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Info section */}
            <div className="toolbar-section info-section">
                <div className="canvas-info">
                    <span className="element-count">{elements.length} éléments</span>
                    {(hasSelection || hasLineSelected) && (
                        <span className="selection-info">• {hasSelection ? '1 élément' : '1 ligne'} sélectionné</span>
                    )}
                </div>
            </div>

            {/* Clear canvas */}
            <div className="toolbar-section">
                <div className="tool-group">
                    <button
                        className="toolbar-btn clear-btn"
                        onClick={clearCanvas}
                        title="Effacer tout le canvas"
                        disabled={!hasElements}
                        type="button"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 6h18" />
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default CanvasToolbar;