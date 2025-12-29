import { useState } from 'react';
import useCanvasStore from "../store/canvasStore";
import type { ToolType, ConnectionType } from "../store/canvasStore";

const BottomToolbar = () => {
    const {
        selectedTool,
        zoom,
        panX,
        panY,
        elements,
        selectedElement,
        setSelectedTool,
        setZoom,
        resetView,
        undo,
        redo,
        clearCanvas,
        deleteElement,
        duplicateElement,
        addElement,
        history,
        historyIndex,
        selectAllElements,
        clearAllSelections,
        getSelectedElements,
        areAllElementsSelected,
        setDefaultConnectionType,
    } = useCanvasStore();

    const [showLineModeMenu, setShowLineModeMenu] = useState(false);

    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < history.length - 1;
    const selectedElements = getSelectedElements();
    const hasSelection = selectedElement !== null || selectedElements.length > 0;
    const allElementsSelected = areAllElementsSelected();

    const handleZoomIn = () => setZoom(zoom * 1.2);
    const handleZoomOut = () => setZoom(zoom / 1.2);
    const handleDeleteSelected = () => {
        console.log('Deleting selected elements:', selectedElements.map(el => el.id), 'Single selection:', selectedElement);
        if (selectedElements.length > 0) {
            selectedElements.forEach(el => deleteElement(el.id));
        } else if (selectedElement) {
            deleteElement(selectedElement);
        }
    };
    const handleDuplicateSelected = () => {
        console.log('Duplicating selected elements:', selectedElements.map(el => el.id), 'Single selection:', selectedElement);
        if (selectedElements.length > 0) {
            selectedElements.forEach(el => duplicateElement(el.id));
        } else if (selectedElement) {
            duplicateElement(selectedElement);
        }
    };

    const handleAddText = () => {
        const canvasWidth = window.innerWidth - 200;
        const canvasX = (canvasWidth / 2 - panX) / zoom;
        const canvasY = (50 - panY) / zoom;

        addElement({
            type: "text",
            text: "New Text",
            x: isFinite(canvasX) ? canvasX : 100,
            y: isFinite(canvasY) ? canvasY : 100,
            fontSize: 16,
            fontFamily: "Arial",
            color: "#000000",
        });
        setSelectedTool("select");
    };

    const handleLineToolClick = () => {
        setShowLineModeMenu(!showLineModeMenu);
    };

    const selectLineMode = (connectionType: ConnectionType) => {
        setDefaultConnectionType(connectionType);
        setSelectedTool("line");
        setShowLineModeMenu(false);
        clearAllSelections();
    };

    const tools = [
        {
            id: "select",
            icon: (
                <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z" />
                    <path d="M13 13l6 6" />
                </svg>
            ),
            title: "Sélectionner un élément (S)",
        },
        {
            id: "line",
            icon: (
                <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <circle cx="5" cy="12" r="2" />
                    <circle cx="19" cy="12" r="2" />
                </svg>
            ),
            title: "Connecter avec des lignes (L)",
        },
        {
            id: "text",
            icon: (
                <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 3v18M9 6h6M9 10h6M4 18h16" />
                </svg>
            ),
            title: "Ajouter du texte (T)",
        },
    ];

    return (
        <div className="bottom-toolbar">
            <div className="toolbar-container">
                <div className="tool-section">
                    {tools.map((tool) => (
                        <div key={tool.id} className="tool-wrapper">
                            <button
                                className={`tool-button ${tool.id === selectedTool && !allElementsSelected ? "active" : ""}`}
                                onClick={() => {
                                    if (tool.id === "line") {
                                        handleLineToolClick();
                                    } else if (tool.id === "text") {
                                        clearAllSelections();
                                        handleAddText();
                                    } else {
                                        clearAllSelections();
                                        setSelectedTool(tool.id as ToolType);
                                        setShowLineModeMenu(false);
                                    }
                                }}
                                title={tool.title}
                            >
                                {tool.icon}
                            </button>
                            {tool.id === "line" && showLineModeMenu && (
                                <div className="line-mode-menu" style={{ position: 'absolute', bottom: '40px', background: '#fff', border: '1px solid #ccc', padding: '5px', zIndex: 10 }}>
                                    <button
                                        className="line-mode-button"
                                        onClick={() => selectLineMode("bezier")}
                                        title="Mode courbe (Bézier)"
                                    >
                                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
                                            <path d="M3 12 Q12 3 21 12" />
                                            <circle cx="3" cy="12" r="2" />
                                            <circle cx="21" cy="12" r="2" />
                                            <circle cx="12" cy="3" r="1" fill="currentColor" />
                                        </svg>
                                    </button>
                                    <button
                                        className="line-mode-button"
                                        onClick={() => selectLineMode("orthogonal")}
                                        title="Mode orthogonal (angles à 90°)"
                                    >
                                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" width="20" height="20">
                                            <path d="M3 12 H12 V3 H21 V12" />
                                            <circle cx="3" cy="12" r="2" />
                                            <circle cx="21" cy="12" r="2" />
                                        </svg>
                                    </button>
                                </div>
                            )}
                        </div>
                    ))}
                    <button
                        className={`tool-button ${allElementsSelected ? "active" : ""}`}
                        onClick={() => {
                            selectAllElements();
                            setSelectedTool("select");
                            setShowLineModeMenu(false);
                        }}
                        title="Sélectionner tout (Ctrl+A)"
                    >
                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                            <line x1="9" y1="3" x2="9" y2="21" />
                            <line x1="15" y1="3" x2="15" y2="21" />
                            <line x1="3" y1="9" x2="21" y2="9" />
                            <line x1="3" y1="15" x2="21" y2="15" />
                        </svg>
                    </button>
                </div>
                <div className="toolbar-divider" />
                <div className="tool-section">
                    <button
                        className="tool-button"
                        onClick={handleDuplicateSelected}
                        disabled={!hasSelection}
                        title="Dupliquer (Ctrl+D)"
                    >
                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                    </button>
                    <button
                        className="tool-button delete-btn"
                        onClick={handleDeleteSelected}
                        disabled={!hasSelection}
                        title="Supprimer (Delete)"
                    >
                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="3,6 5,6 21,6" />
                            <path d="M19,6v14a2,2 0 0 1-2,2H7a2,2 0 0 1-2-2V6m3,0V4a2,2 0 0 1 2-2h4a2,2 0 0 1 2,2V6" />
                        </svg>
                    </button>
                </div>
                <div className="toolbar-divider" />
                <div className="tool-section">
                    <button className="tool-button" onClick={undo} disabled={!canUndo} title="Annuler (Ctrl+Z)">
                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 7v6h6" />
                            <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
                        </svg>
                    </button>
                    <button className="tool-button" onClick={redo} disabled={!canRedo} title="Refaire (Ctrl+Y)">
                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <path d="M21 7v6h-6" />
                            <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
                        </svg>
                    </button>
                </div>
                <div className="toolbar-divider" />
                <div className="tool-section">
                    <button className="tool-button" onClick={handleZoomOut} title="Zoom arrière (-)">
                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="8" />
                            <path d="M21 21l-4.35-4.35" />
                            <line x1="8" y1="11" x2="14" y2="11" />
                        </svg>
                    </button>
                    <div className="zoom-indicator">{Math.round(zoom * 100)}%</div>
                    <button className="tool-button" onClick={handleZoomIn} title="Zoom avant (+)">
                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="11" cy="11" r="8" />
                            <path d="M21 21l-4.35-4.35" />
                            <line x1="11" y1="8" x2="11" y2="14" />
                            <line x1="8" y1="11" x2="14" y2="11" />
                        </svg>
                    </button>
                    <button className="tool-button" onClick={resetView} title="Ajuster à la fenêtre (0)">
                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                        </svg>
                    </button>
                </div>
                <div className="info-section">
                    <div className="canvas-stats">
                        <span className="stat-item">{elements.length} éléments</span>
                        {hasSelection && selectedElements.length === 0 && <span className="stat-item selected">1 sélectionné</span>}
                        {selectedElements.length > 0 && <span className="stat-item selected">{selectedElements.length} sélectionnés</span>}
                    </div>
                </div>
                <div className="tool-section">
                    <button className="tool-button clear-btn" onClick={clearCanvas} title="Effacer tout">
                        <svg viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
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

export default BottomToolbar;