import React from 'react';
import useNavigationStore from '../store/navigationStore';

interface CategoryType {
    id: string;
    name: string;
    icon?: React.ReactNode;  // assuming icon is a React element
}

interface CategoryItemProps {
    category: CategoryType;
    isOpen: boolean;
}

const CategoryItem: React.FC<CategoryItemProps> = ({ category, isOpen }) => {
    const { toggleCategory } = useNavigationStore();

    const handleClick = () => {
        toggleCategory(category.id);
    };

    return (
        <div className="category-item">
            <div
                className={`category-header ${isOpen ? 'open' : ''}`}
                onClick={handleClick}
            >
                <div className="category-icon">
                    {category.icon}
                </div>
                <span className="category-name">{category.name}</span>
                <div className={`category-arrow ${isOpen ? 'rotated' : ''}`}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="6,9 12,15 18,9" />
                    </svg>
                </div>
            </div>
        </div>
    );
};

export default CategoryItem;