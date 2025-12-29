import useCanvasStore from '../store/canvasStore';

const CanvasControls = () => {
    // Select all needed state and actions in one go for performance
    const {
        selectedElement,
        elements,
        selectedTool,
        zoom,
        deleteElement,
        duplicateElement,
        clearCanvas,
        setSelectedTool,
        setZoom,
        resetView,
        undo,
        redo,
        history,
        historyIndex,
    } = useCanvasStore();

    const selectedElementData = elements.find(el => el.id === selectedElement);
    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < history.length - 1;
    const hasSelection = !!selectedElement;
    const hasElements = elements.length > 0;

    // Handlers
    const handleDeleteSelected = () => {
        if (selectedElement) deleteElement(selectedElement);
    };

    const handleDuplicateSelected = () => {
        if (selectedElement) duplicateElement(selectedElement);
    };

    const handleZoomIn = () => {
        setZoom(Math.min(5, zoom * 1.2));  // Max zoom 500%
    };

    const handleZoomOut = () => {
        setZoom(Math.max(0.1, zoom / 1.2)); // Min zoom 10%
    };

    return (
        <div className="canvas-controls">

            {/* Outils de sélection */}
            <div className="tool-group">
                <h4>Outils</h4>
                <div className="tool-buttons">
                    <button
                        className={`tool-btn ${selectedTool === 'select' ? 'active' : ''}`}
                        onClick={() => setSelectedTool('select')}
                        title="Sélectionner"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z" />
                        </svg>
                    </button>
                    <button
                        className={`tool-btn ${selectedTool === 'move' ? 'active' : ''}`}
                        onClick={() => setSelectedTool('move')}
                        title="Déplacer le canvas"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3" />
                            <line x1="2" y1="12" x2="22" y2="12" />
                            <line x1="12" y1="2" x2="12" y2="22" />
                        </svg>
                    </button>
                    <button
                        className={`tool-btn ${selectedTool === 'delete' ? 'active' : ''}`}
                        onClick={() => setSelectedTool('delete')}
                        title="Supprimer"
                        disabled={!hasSelection}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3,6 5,6 21,6" />
                            <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6" />
                            <line x1="10" y1="11" x2="10" y2="17" />
                            <line x1="14" y1="11" x2="14" y2="17" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Actions sur l'élément sélectionné */}
            {selectedElementData && (
                <div className="tool-group">
                    <h4>Élément sélectionné</h4>
                    <div className="selected-element-info">
                        <p className="element-name">{selectedElementData.name}</p>
                        <div className="element-actions">
                            <button
                                className="action-btn duplicate"
                                onClick={handleDuplicateSelected}
                                title="Dupliquer"
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                </svg>
                                Dupliquer
                            </button>
                            <button
                                className="action-btn delete"
                                onClick={handleDeleteSelected}
                                title="Supprimer"
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <polyline points="3,6 5,6 21,6" />
                                    <path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2V6" />
                                </svg>
                                Supprimer
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Contrôles de zoom */}
            <div className="tool-group">
                <h4>Zoom</h4>
                <div className="zoom-controls">
                    <button
                        className="zoom-btn"
                        onClick={handleZoomOut}
                        title="Zoom arrière"
                        disabled={zoom <= 0.1}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="11" cy="11" r="8" />
                            <path d="M21 21l-4.35-4.35" />
                            <line x1="8" y1="11" x2="14" y2="11" />
                        </svg>
                    </button>
                    <span className="zoom-level">{Math.round(zoom * 100)}%</span>
                    <button
                        className="zoom-btn"
                        onClick={handleZoomIn}
                        title="Zoom avant"
                        disabled={zoom >= 5}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="11" cy="11" r="8" />
                            <path d="M21 21l-4.35-4.35" />
                            <line x1="11" y1="8" x2="11" y2="14" />
                            <line x1="8" y1="11" x2="14" y2="11" />
                        </svg>
                    </button>
                    <button
                        className="reset-btn"
                        onClick={resetView}
                        title="Réinitialiser la vue"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                            <path d="M21 3v5h-5" />
                            <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                            <path d="M8 16l-5-5 5-5" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Historique */}
            <div className="tool-group">
                <h4>Historique</h4>
                <div className="history-controls">
                    <button
                        className="history-btn"
                        onClick={undo}
                        disabled={!canUndo}
                        title="Annuler"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 7v6h6" />
                            <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
                        </svg>
                        Annuler
                    </button>
                    <button
                        className="history-btn"
                        onClick={redo}
                        disabled={!canRedo}
                        title="Refaire"
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 7v6h-6" />
                            <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
                        </svg>
                        Refaire
                    </button>
                </div>
            </div>

            {/* Actions globales */}
            <div className="tool-group">
                <h4>Canvas</h4>
                <div className="canvas-actions">
                    <button
                        className="action-btn clear"
                        onClick={clearCanvas}
                        title="Effacer tout"
                        disabled={!hasElements}
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 6h18" />
                            <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                            <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                        </svg>
                        Effacer tout
                    </button>
                </div>
            </div>

            {/* Statistiques */}
            <div className="tool-group">
                <h4>Statistiques</h4>
                <div className="stats">
                    <p>Éléments: {elements.length}</p>
                    <p>Zoom: {Math.round(zoom * 100)}%</p>
                </div>
            </div>
        </div>
    );
};

export default CanvasControls;
