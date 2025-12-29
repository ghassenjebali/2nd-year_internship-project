// navigationStore.tsx
import { create } from 'zustand';

interface SelectedImage {
    id: string;
    name: string;
    svg: string;
}

interface NavigationState {
    openCategory: string | null;
    openSubcategory: string | null;
    selectedImage: SelectedImage | null;

    toggleCategory: (categoryId: string) => void;
    toggleSubcategory: (subcategoryId: string) => void;
    selectImage: (image: SelectedImage) => void;
    setNavigationState: (categoryId: string, subcategoryId: string, image: SelectedImage) => void; // New action
    closeAll: () => void;
}

const useNavigationStore = create<NavigationState>((set) => ({
    openCategory: null,
    openSubcategory: null,
    selectedImage: null,

    toggleCategory: (categoryId) =>
        set((state) => ({
            openCategory: state.openCategory === categoryId ? null : categoryId,
            openSubcategory: null,
            selectedImage: null,
        })),

    toggleSubcategory: (subcategoryId) =>
        set((state) => ({
            openSubcategory: state.openSubcategory === subcategoryId ? null : subcategoryId,
            selectedImage: null,
        })),

    selectImage: (image) =>
        set(() => ({
            selectedImage: image,
        })),

    setNavigationState: (categoryId, subcategoryId, image) =>
        set(() => ({
            openCategory: categoryId,
            openSubcategory: subcategoryId,
            selectedImage: image,
        })),

    closeAll: () =>
        set(() => ({
            openCategory: null,
            openSubcategory: null,
            selectedImage: null,
        })),
}));

export default useNavigationStore;