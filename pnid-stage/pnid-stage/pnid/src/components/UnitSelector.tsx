import React from 'react';
import useCanvasStore, {type UnitType } from '../store/canvasStore';

const UnitSelector: React.FC = () => {
    const { unit, setUnit, scale } = useCanvasStore();

    const unitOptions: { value: UnitType; label: string }[] = [
        { value: 'px', label: 'Pixels (px)' },
        { value: 'cm', label: 'Centimètres (cm)' },
        { value: 'm', label: 'Mètres (m)' },
    ];

    const handleUnitChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const newUnit = event.target.value as UnitType;
        setUnit(newUnit, scale);
    };

    return (
        <div className="unit-selector">
            <label htmlFor="unit-select" className="unit-label">
                Unité:
            </label>
            <select
                id="unit-select"
                value={unit}
                onChange={handleUnitChange}
                className="unit-select"
            >
                {unitOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
};

export default UnitSelector;
