// NavigationPanel.tsx
import React from 'react';
import useNavigationStore from '../store/navigationStore';
import { categoriesData } from '../Data/categoriesData';
import CategoryItem from './CategoryItem';
import SubcategoryList from './SubcategoryList';

// --- Types ---

interface Image {
    id: string;
    name: string;
    svg: string;
}

interface Subcategory {
    id: string;
    name: string;
    images: Record<string, Image>;
}

interface Category {
    id: string;
    name: string;
    icon: React.ReactElement;
    subcategories?: Record<string, Subcategory>;
}

type CategoriesData = Record<string, Category>;

// Explicitly type categoriesData to avoid TS7053
const categoriesDataTyped: CategoriesData = categoriesData;

// --- Type Guards ---

const isCategoryKey = (key: string): key is keyof CategoriesData =>
    key in categoriesDataTyped;

const isSubcategoryKey = (
    category: Category,
    key: string
): key is keyof NonNullable<Category['subcategories']> =>
    !!category.subcategories && key in category.subcategories;

// --- Component ---

const NavigationPanel: React.FC = () => {
    const { openCategory, openSubcategory } = useNavigationStore();

    // Get the current subcategory based on openCategory and openSubcategory
    const getCurrentSubcategory = (categoryId: string | null, subcategoryId: string | null): Subcategory | null => {
        if (!categoryId || !subcategoryId) return null;
        if (!isCategoryKey(categoryId)) {
            console.warn(`Invalid categoryId: ${categoryId}`);
            return null;
        }

        const category = categoriesDataTyped[categoryId]; // TypeScript now knows categoryId is valid
        if (!category?.subcategories) {
            console.warn(`No subcategories found for categoryId: ${categoryId}`);
            return null;
        }
        if (!isSubcategoryKey(category, subcategoryId)) {
            console.warn(`Invalid subcategoryId: ${subcategoryId} in categoryId: ${categoryId}`);
            return null;
        }

        return category.subcategories[subcategoryId];
    };

    // Handle empty or undefined categoriesData
    if (!categoriesDataTyped || Object.keys(categoriesDataTyped).length === 0) {
        console.warn('categoriesData is empty or undefined');
        return <div className="navigation-panel">No categories available</div>;
    }

    return (
        <div className="navigation-panel">
            <div className="categories-container">
                {Object.values(categoriesDataTyped).map((category: Category) => {
                    const isOpen = openCategory === category.id;
                    const currentSubcategory = isOpen ? getCurrentSubcategory(category.id, openSubcategory) : null;

                    return (
                        <div key={category.id} className="category-container">
                            <CategoryItem category={category} isOpen={isOpen} />
                            {isOpen && category.subcategories && Object.keys(category.subcategories).length > 0 && (
                                <div className="subcategories-container">
                                    <SubcategoryList
                                        subcategories={category.subcategories}
                                        categoryId={category.id}
                                        openSubcategory={openSubcategory}
                                        currentSubcategory={currentSubcategory}
                                    />
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default NavigationPanel;