import React, { useState, useEffect, useRef } from 'react'; // Add useRef
import '../styles/SearchBar.css';
import type { FlattenedElement } from '../../Data/flattenCategoryData.tsx';
import useCanvasStore from '../../store/canvasStore.tsx';
import useNavigationStore from '../../store/navigationStore';
import { flattenCategoryData } from '../../Data/flattenCategoryData.tsx';
import type { ElementKind } from '../../store/canvasStore.tsx';

interface SearchBarProps {
    onClose?: () => void;
    isVisible: boolean;
}

const SearchBar: React.FC<SearchBarProps> = ({ onClose, isVisible }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState<FlattenedElement[]>([]);
    const inputRef = useRef<HTMLInputElement>(null); // Add ref for input

    const { addElement, zoom, panX, panY } = useCanvasStore();
    const { setNavigationState } = useNavigationStore();

    useEffect(() => {
        if (searchTerm.trim() === '') {
            setSearchResults([]);
            return;
        }

        const allElements = flattenCategoryData();
        const filtered = allElements.filter(el =>
            el.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
        setSearchResults(filtered);
    }, [searchTerm]);

    // Ensure input focus when visible
    useEffect(() => {
        if (isVisible && inputRef.current) {
            inputRef.current.focus();
        }
    }, [isVisible]);

    const handleSelect = (element: FlattenedElement) => {
        const centerX = window.innerWidth / 2 / zoom - panX;
        const centerY = window.innerHeight / 2 / zoom - panY;

        const newElement = {
            id: `element_${Date.now()}`,
            type: 'custom' as ElementKind,
            name: element.name,
            x: centerX,
            y: centerY,
            svgPath: element.svg,
        };

        addElement(newElement);
        setNavigationState(
            element.categoryId,
            element.subcategoryId,
            {
                id: element.id,
                name: element.name,
                svg: element.svg,
            }
        );

        setSearchTerm('');
        setSearchResults([]);
        onClose?.();
    };

    const handleClearSearch = () => {
        setSearchTerm('');
        setSearchResults([]);
        if (inputRef.current) {
            inputRef.current.focus(); // Restore focus after clearing
        }
    };

    const handleOverlayClick = (e: React.MouseEvent) => {
        if (e.target === e.currentTarget) {
            onClose?.();
        }
    };

    // Add keydown handler for input to ensure Backspace/Delete work
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            setSearchTerm('');
            setSearchResults([]);
            onClose?.();
        }
        // Explicitly allow Backspace and Delete to avoid interference
        if (e.key === 'Backspace' || e.key === 'Delete') {
            e.stopPropagation(); // Prevent parent listeners from blocking
        }
    };

    if (!isVisible) return null;

    return (
        <div className="search-overlay" onClick={handleOverlayClick}>
            <div className="search-container">
                <div className="search-header">
                    <input
                        ref={inputRef}
                        type="text"
                        className="search-input"
                        placeholder="Rechercher un élément..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={handleKeyDown} // Add keydown handler
                        autoFocus
                    />
                    {searchTerm && (
                        <button
                            className="search-clear-btn"
                            onClick={handleClearSearch}
                            title="Effacer"
                        >
                            ×
                        </button>
                    )}
                    <button
                        className="search-close-btn"
                        onClick={onClose}
                        title="Fermer"
                    >
                        ×
                    </button>
                </div>

                <div className="search-results">
                    {searchTerm && (
                        <div className="search-results-header">
                            {searchResults.length} résultat{searchResults.length !== 1 ? 's' : ''} trouvé{searchResults.length !== 1 ? 's' : ''}
                        </div>
                    )}

                    {searchResults.length > 0 ? (
                        <ul className="search-results-list">
                            {searchResults.map((result) => (
                                <li
                                    key={result.id}
                                    className="search-result-item"
                                    onClick={() => handleSelect(result)}
                                >
                                    <div className="search-result-content">
                                        <div className="search-result-name">{result.name}</div>
                                        <div className="search-result-details">
                                            <span className="search-result-type">{result.categoryName}</span>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    ) : searchTerm ? (
                        <div className="search-no-results">
                            Aucun élément trouvé pour "{searchTerm}"
                        </div>
                    ) : null}
                </div>

                <div className="search-help">
                    <kbd>Échap</kbd> pour fermer • <kbd>Ctrl+F</kbd> pour ouvrir
                </div>
            </div>
        </div>
    );
};

export default SearchBar;