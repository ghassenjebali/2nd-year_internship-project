import React from 'react';
import useCanvasStore from '../store/canvasStore';

const ScaleSelector: React.FC = () => {
    const { scale, setScale } = useCanvasStore();

    const scaleOptions = [
        { value: 0.1, label: '1:10' },
        { value: 0.2, label: '1:5' },
        { value: 0.5, label: '1:2' },
        { value: 1, label: '1:1' },
        { value: 2, label: '2:1' },
        { value: 5, label: '5:1' },
        { value: 10, label: '10:1' },
    ];

    const handleScaleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const newScale = parseFloat(event.target.value);
        setScale(newScale);
    };

    return (
        <div className="scale-selector">
            <label htmlFor="scale-select" className="scale-label">
                Échelle:
            </label>
            <select
                id="scale-select"
                value={scale}
                onChange={handleScaleChange}
                className="scale-select"
            >
                {scaleOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
};

export default ScaleSelector;
