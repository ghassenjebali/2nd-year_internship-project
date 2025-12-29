import React from 'react';
import useNavigationStore from '../store/navigationStore';
import ImageGrid from './ImageGrid';

interface Image {
    id: string;
    name: string;
    svg: string;
}

interface Subcategory {
    id: string;
    name: string;
    images?: Record<string, Image>;
}

interface SubcategoryListProps {
    subcategories: Record<string, Subcategory>;
    categoryId: string;
    openSubcategory: string | null;
    currentSubcategory: Subcategory | null;
}

const SubcategoryList: React.FC<SubcategoryListProps> = ({
                                                             subcategories,
                                                             openSubcategory,
                                                             currentSubcategory,
                                                         }) => {
    const { toggleSubcategory } = useNavigationStore();

    const handleSubcategoryClick = (subcategoryId: string) => {
        toggleSubcategory(subcategoryId);
    };

    return (
        <div className="subcategory-list">
            {Object.values(subcategories).map((subcategory) => {
                const isOpen = openSubcategory === subcategory.id;
                return (
                    <div key={subcategory.id} className="subcategory-item">
                        <div
                            className={`subcategory-header ${isOpen ? 'open' : ''}`}
                            onClick={() => handleSubcategoryClick(subcategory.id)}
                        >
                            <span className="subcategory-name">{subcategory.name}</span>
                            <div className={`subcategory-arrow ${isOpen ? 'rotated' : ''}`}>
                                <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <polyline points="6,9 12,15 18,9" />
                                </svg>
                            </div>
                        </div>

                        {/* ✅ Show images directly below the selected subcategory */}
                        {isOpen && currentSubcategory?.id === subcategory.id && currentSubcategory.images && (
                            <div className="images-container">
                                <div className="images-header">
                                    <h4>Images disponibles:</h4>
                                </div>
                                <ImageGrid images={currentSubcategory.images} />
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default SubcategoryList;
