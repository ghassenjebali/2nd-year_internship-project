// flattenCategoryData.tsx
import { categoriesData } from './categoriesData';
import type { JSX } from 'react';

export interface FlattenedElement {
    id: string;
    name: string;
    svg: string;
    categoryId: string;
    categoryName: string;
    subcategoryId: string;
    subcategoryName: string;
}

interface ImageType {
    id: string;
    name: string;
    svg: string;
}

interface SubcategoryType {
    id: string;
    name: string;
    images: Record<string, ImageType>;
}

interface CategoryType {
    id: string;
    name: string;
    icon: JSX.Element;
    subcategories: Record<string, SubcategoryType>;
}

export const flattenCategoryData = (): FlattenedElement[] => {
    const result: FlattenedElement[] = [];

    // Ensure categoriesData exists
    if (!categoriesData) {
        console.warn('categoriesData is undefined or null');
        return result;
    }

    const categories = categoriesData as Record<string, CategoryType>;

    for (const [categoryId, category] of Object.entries(categories)) {
        // Validate category
        if (!category?.id || !category?.name || !category?.subcategories) {
            console.warn(`Invalid category data for categoryId: ${categoryId}`);
            continue;
        }

        for (const [subcategoryId, subcategory] of Object.entries(category.subcategories)) {
            // Validate subcategory
            if (!subcategory?.id || !subcategory?.name || !subcategory?.images) {
                console.warn(`Invalid subcategory data for subcategoryId: ${subcategoryId} in categoryId: ${categoryId}`);
                continue;
            }

            for (const [, image] of Object.entries(subcategory.images)) {
                // Validate image
                if (!image?.id || !image?.name || !image?.svg) {
                    console.warn(`Invalid image data in subcategoryId: ${subcategoryId}, categoryId: ${categoryId}`);
                    continue;
                }

                result.push({
                    id: image.id,
                    name: image.name,
                    svg: image.svg,
                    categoryId,
                    categoryName: category.name,
                    subcategoryId,
                    subcategoryName: subcategory.name,
                });
            }
        }
    }

    return result;
};