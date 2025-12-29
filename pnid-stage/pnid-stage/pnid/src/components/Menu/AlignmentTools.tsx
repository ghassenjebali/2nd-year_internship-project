import React from 'react';
import useCanvasStore from '../../store/canvasStore.tsx';
import '../styles/AlignmentTools.css';

interface AlignmentToolsProps {
    isVisible: boolean;
    onClose?: () => void;
}

const AlignmentTools: React.FC<AlignmentToolsProps> = ({ isVisible, onClose }) => {
    const {

        getSelectedElements,
        updateElement,
        saveToHistory,

    } = useCanvasStore();

    const selectedElements = getSelectedElements();
    const hasSelection = selectedElements.length > 1;

    // Fonctions d'alignement
    const alignLeft = () => {
        if (!hasSelection) return;

        const leftMost = Math.min(...selectedElements.map(el => el.x));
        selectedElements.forEach(el => {
            updateElement(el.id, { x: leftMost });
        });
        saveToHistory();
    };

    const alignRight = () => {
        if (!hasSelection) return;

        const rightMost = Math.max(...selectedElements.map(el => el.x + (el.width || 60)));
        selectedElements.forEach(el => {
            updateElement(el.id, { x: rightMost - (el.width || 60) });
        });
        saveToHistory();
    };

    const alignTop = () => {
        if (!hasSelection) return;

        const topMost = Math.min(...selectedElements.map(el => el.y));
        selectedElements.forEach(el => {
            updateElement(el.id, { y: topMost });
        });
        saveToHistory();
    };

    const alignBottom = () => {
        if (!hasSelection) return;

        const bottomMost = Math.max(...selectedElements.map(el => el.y + (el.height || 60)));
        selectedElements.forEach(el => {
            updateElement(el.id, { y: bottomMost - (el.height || 60) });
        });
        saveToHistory();
    };

    const alignCenterHorizontal = () => {
        if (!hasSelection) return;

        const centerY = selectedElements.reduce((sum, el) => sum + el.y + (el.height || 60) / 2, 0) / selectedElements.length;
        selectedElements.forEach(el => {
            updateElement(el.id, { y: centerY - (el.height || 60) / 2 });
        });
        saveToHistory();
    };

    const alignCenterVertical = () => {
        if (!hasSelection) return;

        const centerX = selectedElements.reduce((sum, el) => sum + el.x + (el.width || 60) / 2, 0) / selectedElements.length;
        selectedElements.forEach(el => {
            updateElement(el.id, { x: centerX - (el.width || 60) / 2 });
        });
        saveToHistory();
    };

    // Fonctions de distribution
    const distributeHorizontally = () => {
        if (selectedElements.length < 3) return;

        const sorted = [...selectedElements].sort((a, b) => a.x - b.x);
        const leftMost = sorted[0].x;
        const rightMost = sorted[sorted.length - 1].x + (sorted[sorted.length - 1].width || 60);
        const totalSpace = rightMost - leftMost;
        const spacing = totalSpace / (sorted.length - 1);

        sorted.forEach((el, index) => {
            if (index > 0 && index < sorted.length - 1) {
                updateElement(el.id, { x: leftMost + spacing * index });
            }
        });
        saveToHistory();
    };

    const distributeVertically = () => {
        if (selectedElements.length < 3) return;

        const sorted = [...selectedElements].sort((a, b) => a.y - b.y);
        const topMost = sorted[0].y;
        const bottomMost = sorted[sorted.length - 1].y + (sorted[sorted.length - 1].height || 60);
        const totalSpace = bottomMost - topMost;
        const spacing = totalSpace / (sorted.length - 1);

        sorted.forEach((el, index) => {
            if (index > 0 && index < sorted.length - 1) {
                updateElement(el.id, { y: topMost + spacing * index });
            }
        });
        saveToHistory();
    };

    // Fonction de snap à la grille
    const snapToGrid = (gridSize: number = 20) => {
        if (!hasSelection) return;

        selectedElements.forEach(el => {
            const snappedX = Math.round(el.x / gridSize) * gridSize;
            const snappedY = Math.round(el.y / gridSize) * gridSize;
            updateElement(el.id, { x: snappedX, y: snappedY });
        });
        saveToHistory();
    };

    if (!isVisible) return null;

    return (
        <div className="alignment-tools-overlay">
            <div className="alignment-tools-container">
                <div className="alignment-tools-header">
                    <h3>Outils d'Alignement</h3>
                    <button
                        onClick={onClose}
                        className="alignment-close-btn"
                        aria-label="Fermer les outils d'alignement"
                    >
                        ×
                    </button>
                </div>

                <div className="alignment-tools-content">
                    {!hasSelection && (
                        <div className="alignment-no-selection">
                            Sélectionnez au moins 2 éléments pour utiliser les outils d'alignement.
                        </div>
                    )}

                    {hasSelection && (
                        <>
                            <div className="alignment-section">
                                <h4>Alignement</h4>
                                <div className="alignment-buttons">
                                    <button
                                        onClick={alignLeft}
                                        className="alignment-btn"
                                        title="Aligner à gauche"
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <line x1="3" y1="6" x2="21" y2="6"/>
                                            <line x1="3" y1="12" x2="15" y2="12"/>
                                            <line x1="3" y1="18" x2="18" y2="18"/>
                                        </svg>
                                        Gauche
                                    </button>

                                    <button
                                        onClick={alignCenterVertical}
                                        className="alignment-btn"
                                        title="Centrer verticalement"
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <line x1="12" y1="2" x2="12" y2="22"/>
                                            <rect x="8" y="6" width="8" height="4"/>
                                            <rect x="6" y="14" width="12" height="4"/>
                                        </svg>
                                        Centre V
                                    </button>

                                    <button
                                        onClick={alignRight}
                                        className="alignment-btn"
                                        title="Aligner à droite"
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <line x1="3" y1="6" x2="21" y2="6"/>
                                            <line x1="9" y1="12" x2="21" y2="12"/>
                                            <line x1="6" y1="18" x2="21" y2="18"/>
                                        </svg>
                                        Droite
                                    </button>
                                </div>

                                <div className="alignment-buttons">
                                    <button
                                        onClick={alignTop}
                                        className="alignment-btn"
                                        title="Aligner en haut"
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <line x1="6" y1="3" x2="6" y2="21"/>
                                            <line x1="12" y1="3" x2="12" y2="15"/>
                                            <line x1="18" y1="3" x2="18" y2="18"/>
                                        </svg>
                                        Haut
                                    </button>

                                    <button
                                        onClick={alignCenterHorizontal}
                                        className="alignment-btn"
                                        title="Centrer horizontalement"
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <line x1="2" y1="12" x2="22" y2="12"/>
                                            <rect x="6" y="8" width="4" height="8"/>
                                            <rect x="14" y="6" width="4" height="12"/>
                                        </svg>
                                        Centre H
                                    </button>

                                    <button
                                        onClick={alignBottom}
                                        className="alignment-btn"
                                        title="Aligner en bas"
                                    >
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <line x1="6" y1="3" x2="6" y2="21"/>
                                            <line x1="12" y1="9" x2="12" y2="21"/>
                                            <line x1="18" y1="6" x2="18" y2="21"/>
                                        </svg>
                                        Bas
                                    </button>
                                </div>
                            </div>

                            {selectedElements.length >= 3 && (
                                <div className="alignment-section">
                                    <h4>Distribution</h4>
                                    <div className="alignment-buttons">
                                        <button
                                            onClick={distributeHorizontally}
                                            className="alignment-btn"
                                            title="Distribuer horizontalement"
                                        >
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <rect x="3" y="8" width="4" height="8"/>
                                                <rect x="10" y="8" width="4" height="8"/>
                                                <rect x="17" y="8" width="4" height="8"/>
                                            </svg>
                                            Horizontal
                                        </button>

                                        <button
                                            onClick={distributeVertically}
                                            className="alignment-btn"
                                            title="Distribuer verticalement"
                                        >
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <rect x="8" y="3" width="8" height="4"/>
                                                <rect x="8" y="10" width="8" height="4"/>
                                                <rect x="8" y="17" width="8" height="4"/>
                                            </svg>
                                            Vertical
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="alignment-section">
                                <h4>Grille</h4>
                                <div className="alignment-buttons">
                                    <button
                                        onClick={() => snapToGrid(10)}
                                        className="alignment-btn"
                                        title="Aligner sur grille 10px"
                                    >
                                        Grille 10px
                                    </button>

                                    <button
                                        onClick={() => snapToGrid(20)}
                                        className="alignment-btn"
                                        title="Aligner sur grille 20px"
                                    >
                                        Grille 20px
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="alignment-tools-footer">
                    <small>
                        {selectedElements.length} élément(s) sélectionné(s)
                    </small>
                </div>
            </div>
        </div>
    );
};

export default AlignmentTools;

