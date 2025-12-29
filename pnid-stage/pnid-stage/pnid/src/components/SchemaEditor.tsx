import React, { useEffect } from 'react';
import BottomToolbar from './BottomToolbar';
import InteractiveCanvasWithContextMenu from '../canvas/InteractiveCanvas.tsx';
import RightBar from './RightBar';
import useCanvasStore from '../store/canvasStore';
import './styles/CanvasStyles.css';
import './styles/BottomToolbar.css';

const SchemaEditor: React.FC = () => {
    const {
        initializeHistory,
    } = useCanvasStore();

    // Initialize history on component mount
    useEffect(() => {
        initializeHistory();
    }, [initializeHistory]);

    // Handle keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const {
                selectedElement,
                selectedLine,
                isDrawingMode,
                isLineMode,
                lineDrawingState,
                deleteElement,
                deleteLine,
                duplicateElement,
                undo,
                redo,
                setSelectedTool,
                clearDrawingElement,
                cancelLineDrawing,
            } = useCanvasStore.getState();

            // Skip shortcuts if typing in an input field
            const activeElement = document.activeElement;
            const isInputField = activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement;

            // Prevent default actions for shortcuts
            if (e.ctrlKey || e.metaKey) {
                switch (e.key.toLowerCase()) {
                    case 'z':
                        e.preventDefault();
                        if (e.shiftKey) {
                            redo();
                        } else {
                            undo();
                        }
                        break;
                    case 'y':
                        e.preventDefault();
                        redo();
                        break;
                    case 'd':
                        e.preventDefault();
                        if (selectedElement) {
                            duplicateElement(selectedElement);
                        }
                        break;
                }
            } else if (!isInputField) { // Only process non-input-related shortcuts
                switch (e.key) {
                    case 'Delete':
                    case 'Backspace':
                        e.preventDefault();
                        if (selectedElement) {
                            deleteElement(selectedElement);
                        } else if (selectedLine) {
                            deleteLine(selectedLine);
                        }
                        break;
                    case 'v':
                    case 'V':
                        setSelectedTool('select');
                        break;
                    case 'h':
                    case 'H':
                        setSelectedTool('move');
                        break;
                    case 'd':
                    case 'D':
                        setSelectedTool('draw');
                        break;
                    case 'l':
                    case 'L':
                        setSelectedTool('line');
                        break;
                    case 'Escape':
                        if (isDrawingMode) {
                            clearDrawingElement();
                        } else if (isLineMode || lineDrawingState.isDrawing) {
                            cancelLineDrawing();
                        } else {
                            setSelectedTool('select');
                        }
                        break;
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    return (
        <div className="schema-editor-container">
            <div className="canvas-wrapper">
                <InteractiveCanvasWithContextMenu />
            </div>

            <RightBar />

            <BottomToolbar />

            <div className="keyboard-shortcuts" id="keyboard-shortcuts">
                <div className="shortcut-item">
                    <span>Sélectionner</span>
                    <span className="shortcut-key">V</span>
                </div>
                <div className="shortcut-item">
                    <span>Déplacer canvas</span>
                    <span className="shortcut-key">H</span>
                </div>
                <div className="shortcut-item">
                    <span>Mode dessin</span>
                    <span className="shortcut-key">D</span>
                </div>
                <div className="shortcut-item">
                    <span>Mode ligne</span>
                    <span className="shortcut-key">L</span>
                </div>
                <div className="shortcut-item">
                    <span>Dupliquer</span>
                    <span className="shortcut-key">Ctrl+D</span>
                </div>
                <div className="shortcut-item">
                    <span>Supprimer</span>
                    <span className="shortcut-key">Del</span>
                </div>
                <div className="shortcut-item">
                    <span>Annuler</span>
                    <span className="shortcut-key">Ctrl+Z</span>
                </div>
                <div className="shortcut-item">
                    <span>Refaire</span>
                    <span className="shortcut-key">Ctrl+Y</span>
                </div>
                <div className="shortcut-item">
                    <span>Quitter mode</span>
                    <span className="shortcut-key">Esc</span>
                </div>
            </div>
        </div>
    );
};

export default SchemaEditor;