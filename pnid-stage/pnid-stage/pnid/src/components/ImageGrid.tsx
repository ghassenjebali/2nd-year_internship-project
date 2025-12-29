import React from "react";
import useNavigationStore from "../store/navigationStore";
import useCanvasStore from "../store/canvasStore";

interface ImageItem {
    id: string;
    name: string;
    svg: string;
    elementCategory?: string;
}

interface ImageGridProps {
    images: Record<string, ImageItem>;
}

const ImageGrid: React.FC<ImageGridProps> = ({ images }) => {
    const { selectedImage, selectImage } = useNavigationStore();
    const { addElement } = useCanvasStore();

    const handleImageClick = (imageId: string, imageName: string, imageSvg: string) => {
        selectImage({ id: imageId, name: imageName, svg: imageSvg });
    };

    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, image: ImageItem) => {
        e.dataTransfer.setData(
            "application/json",
            JSON.stringify({
                type: "svg-element",
                id: image.id,
                name: image.name,
                svg: image.svg,
                elementCategory: image.elementCategory,
            })
        );
        e.dataTransfer.effectAllowed = "copy";
    };

    const handleAddToCanvas = (image: ImageItem) => {
        addElement({
            type: "svg",
            name: image.name,
            svg: image.svg,
            originalId: image.id,
            elementCategory: image.elementCategory,
            x: 200 + Math.random() * 200,
            y: 200 + Math.random() * 200,
        });
    };

    return (
        <div className="image-grid">
            {Object.values(images).map((image) => {
                const isSelected = selectedImage?.id === image.id;

                return (
                    <div
                        key={image.id}
                        className={`image-item ${isSelected ? "selected" : ""}`}
                        onClick={() => handleImageClick(image.id, image.name, image.svg)}
                        draggable
                        onDragStart={(e) => handleDragStart(e, image)}
                        onDoubleClick={() => handleAddToCanvas(image)}
                    >
                        <div className="image-svg">
                            <svg
                                width="40"
                                height="40"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                            >
                                <path d={image.svg} />
                            </svg>
                        </div>

                        {/* ✅ REMOVED name under the image */}

                        <div className="image-actions">
                            <button
                                className="add-to-canvas-btn"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleAddToCanvas(image);
                                }}
                                title="Ajouter directement au canvas"
                            >
                                <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                            </button>
                        </div>
                    </div>
                );
            })}

            {selectedImage && (
                <div className="selected-image-info">
                    <div className="selected-image-header">
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <polyline points="20,6 9,17 4,12" />
                        </svg>
                        <span>Sélectionné:</span>
                    </div>
                    <span className="selected-image-name">{selectedImage.name}</span>
                </div>
            )}
        </div>
    );
};

export default ImageGrid;