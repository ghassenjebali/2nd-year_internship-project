import React, { useState, useEffect } from 'react';
import useCanvasStore, { type UnitType } from '../store/canvasStore';
import type { ElementKind, Element } from '../store/canvasStore';
import { getElementProperties, isRequiredProperty, cleanPropertyName, getDefaultPropertyValue } from './propertiesData';
import ScaleSelector from './ScaleSelector';
import UnitSelector from './UnitSelector';
import '../components/styles/PositionControls.css';

interface Properties {
    name: string;
    type: ElementKind;
    pressure: number;
    temperature: number;
    flow: number;
    material: string;
    description: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    scaleX: number;
    scaleY: number;
    fontSize?: number;
    color?: string;
    fontWeight?: 'normal' | 'bold';
    fontStyle?: 'normal' | 'italic';
    fontFamily?: string;
}

const DEFAULT_PROPERTIES: Properties = {
    name: '',
    type: '' as ElementKind,
    pressure: 0,
    temperature: 20,
    flow: 0,
    material: '',
    description: '',
    x: 0,
    y: 0,
    width: 60,
    height: 60,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    fontSize: 16,
    fontFamily: 'Helvetica',
    color: '#000000',
    fontWeight: 'normal',
    fontStyle: 'normal',
};

const PX_TO_CM = 0.0264583333;
const CM_TO_M = 0.01;

type ElementPropertyValue = string | number;

const PropertiesPanel: React.FC = () => {
    const {
        updateElement,
        updateElementPositionWithScale,
        getSelectedElements,
        getSelectedElementPosition,
        selectedLine,
        lines,
        elements,
        areAllElementsSelected,
        unit,
        scale,
        toUnit,
    } = useCanvasStore();

    const selectedElements = getSelectedElements();
    const isMultipleSelection = selectedElements.length > 1;
    areAllElementsSelected();
    const element = selectedElements.length === 1 ? selectedElements[0] : null;
    const selectedLineData = lines.find((line) => line.id === selectedLine);

    const [localProperties, setLocalProperties] = useState<Properties>(
        element
            ? {
                name: element.name || '',
                type: element.type || ('' as ElementKind),
                pressure: element.pressure || 0,
                temperature: element.temperature || 20,
                flow: element.flow || 0,
                material: element.material || '',
                description: element.description || '',
                x: toUnit(element.x || 0),
                y: toUnit(element.y || 0),
                width: toUnit(element.width || 60),
                height: toUnit(element.height || 60),
                rotation: element.rotation || 0,
                scaleX: element.scaleX || 1,
                scaleY: element.scaleY || 1,
                fontSize: typeof element.fontSize === 'number' ? element.fontSize : 16,
                fontFamily: typeof element.fontFamily === 'string' ? element.fontFamily : 'Helvetica',
                color: typeof element.color === 'string' ? element.color : '#000000',
                fontWeight: element.fontWeight === 'bold' ? 'bold' : 'normal',
                fontStyle: element.fontStyle === 'italic' ? 'italic' : 'normal',
            }
            : DEFAULT_PROPERTIES
    );
    const [elementProperties, setElementProperties] = useState<Record<string, ElementPropertyValue>>({});

    // Update local properties and position when element or unit changes
    useEffect(() => {
        if (element) {
            const positionInfo = getSelectedElementPosition();
            setLocalProperties({
                name: element.name || '',
                type: element.type || ('' as ElementKind),
                pressure: element.pressure || 0,
                temperature: element.temperature || 20,
                flow: element.flow || 0,
                material: element.material || '',
                description: element.description || '',
                x: positionInfo ? positionInfo.x : toUnit(element.x || 0),
                y: positionInfo ? positionInfo.y : toUnit(element.y || 0),
                width: toUnit(element.width || 60),
                height: toUnit(element.height || 60),
                rotation: element.rotation || 0,
                scaleX: element.scaleX || 1,
                scaleY: element.scaleY || 1,
                fontSize: typeof element.fontSize === 'number' ? element.fontSize : 16,
                fontFamily: typeof element.fontFamily === 'string' ? element.fontFamily : 'Helvetica',
                color: typeof element.color === 'string' ? element.color : '#000000',
                fontWeight: element.fontWeight === 'bold' ? 'bold' : 'normal',
                fontStyle: element.fontStyle === 'italic' ? 'italic' : 'normal',
            });
        }
    }, [element?.id, unit, scale, toUnit, getSelectedElementPosition]);

    // Initialize element properties
    useEffect(() => {
        if (element && element.elementCategory) {
            const properties = getElementProperties(element.elementCategory);
            const initialProps: Record<string, ElementPropertyValue> = {};

            properties.input.forEach((prop) => {
                const cleanName = cleanPropertyName(prop);
                const propertyKey = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '_');
                const val = element[propertyKey] ?? getDefaultPropertyValue(prop);
                initialProps[propertyKey] = typeof val === 'boolean' ? String(val) : val;
            });

            properties.output.forEach((prop) => {
                const cleanName = cleanPropertyName(prop);
                const propertyKey = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '_');
                const val = element[propertyKey] ?? getDefaultPropertyValue(prop);
                initialProps[propertyKey] = typeof val === 'boolean' ? String(val) : val;
            });

            setElementProperties(initialProps);
        }
    }, [element?.id, element?.elementCategory]);

    const fromUnit = (value: number, currentUnit: UnitType): number => {
        switch (currentUnit) {
            case 'px':
                return value;
            case 'cm':
                return value / PX_TO_CM;
            case 'm':
                return value / (PX_TO_CM * CM_TO_M);
            default:
                return value;
        }
    };

    const handlePropertyChange = (property: keyof Properties, value: string | number) => {
        const numericProps: (keyof Properties)[] = [
            'x',
            'y',
            'width',
            'height',
            'rotation',
            'scaleX',
            'scaleY',
            'pressure',
            'temperature',
            'flow',
            'fontSize',
        ];
        let parsedValue: string | number = value;

        if (numericProps.includes(property)) {
            if (value === '' || value === null || value === undefined) {
                parsedValue = property === 'fontSize' ? 16 : 0;
            } else {
                parsedValue = parseFloat(value as string);
                if (isNaN(parsedValue)) {
                    parsedValue = property === 'fontSize' ? 16 : 0;
                }
            }
        }

        let newValue: number | string = parsedValue;
        if (['x', 'y', 'width', 'height'].includes(property)) {
            newValue = fromUnit(parsedValue as number, unit);
        }
        if (property === 'fontSize' && typeof parsedValue === 'number') {
            newValue = Math.max(1, parsedValue);
        }
        if (property === 'fontWeight') {
            newValue = value === 'bold' ? 'bold' : 'normal';
        }
        if (property === 'fontStyle') {
            newValue = value === 'italic' ? 'italic' : 'normal';
        }

        setLocalProperties((prev) => ({
            ...prev,
            [property]: parsedValue,
        }));

        if (element) {
            if (property === 'x' || property === 'y') {
                updateElementPositionWithScale(
                    element.id,
                    property === 'x' ? (parsedValue as number) : localProperties.x,
                    property === 'y' ? (parsedValue as number) : localProperties.y,
                    unit
                );
            } else {
                updateElement(element.id, {
                    [property]: newValue,
                } as Partial<Element>);
            }
        }
    };

    const handleDynamicPropertyChange = (propertyKey: string, value: string | number) => {
        const numericValue = typeof value === 'string' ? parseFloat(value) : value;
        const finalValue = isNaN(numericValue) ? value : numericValue;

        setElementProperties((prev) => ({
            ...prev,
            [propertyKey]: finalValue,
        }));

        if (element) {
            updateElement(element.id, {
                [propertyKey]: finalValue,
            } as Partial<Element>);
        }
    };

    const renderPropertyInput = (prop: string, isOutput: boolean) => {
        const cleanName = cleanPropertyName(prop);
        // Exclude X-Coordinate and Y-Coordinate from dynamic input properties
        if (cleanName === 'X-Coordinate' || cleanName === 'Y-Coordinate') {
            return null;
        }
        const propertyKey = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '_');
        const isRequired = isRequiredProperty(prop);
        const value = elementProperties[propertyKey] ?? '';

        return (
            <div key={propertyKey} className="input-group">
                <label>{cleanName}:</label>
                <input
                    type={typeof value === 'number' ? 'number' : 'text'}
                    value={value}
                    onChange={(e) => handleDynamicPropertyChange(propertyKey, e.target.value)}
                    readOnly={isOutput}
                    className={isOutput ? 'readonly' : ''}
                    placeholder={isRequired ? 'Obligatoire' : 'Optionnel'}
                />
                {getUnitForProperty(cleanName) && (
                    <span className="unit">{getUnitForProperty(cleanName)}</span>
                )}
            </div>
        );
    };

    const getUnitForProperty = (propertyName: string): string => {
        const units: { [key: string]: string } = {
            'X-Coordinate': unit,
            'Y-Coordinate': unit,
            'Elevation': 'm',
            'Diameter': 'mm',
            'Length': 'm',
            'Pressure': 'bar',
            'Flow': 'L/min',
            'Temperature': '°C',
            'Total Head': 'm',
            'Base Demand': 'L/s',
            'Initial Level': 'm',
            'Minimum Level': 'm',
            'Maximum Level': 'm',
            'Minimum Volume': 'L',
            'Power': 'kW',
            'Speed': 'rpm',
            'Energy Price': '€/kWh',
        };
        return units[propertyName] || '';
    };

    if (!element && !isMultipleSelection && !selectedLineData) {
        return (
            <div className="properties-panel">
                <div className="properties-header">
                    <h3>Propriétés</h3>
                </div>
                <div className="properties-content">
                    <div className="property-section">
                        <h4>Contrôles globaux</h4>
                        <div className="property-group">
                            <UnitSelector />
                            <ScaleSelector />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (selectedLineData) {
        const startElement = elements.find((el) => el.id === selectedLineData.startElementId);
        const endElement = elements.find((el) => el.id === selectedLineData.endElementId);

        return (
            <div className="properties-panel">
                <div className="properties-header">
                    <h3>Propriétés de la connexion</h3>
                </div>
                <div className="properties-content">
                    <div className="property-section connected">
                        <h4>Départ</h4>
                        {startElement ? (
                            <div className="property-group connected-element">
                                <div className="element-info">
                                    <span className="element-name">{startElement.name || 'Élément de départ'}</span>
                                    <span className="element-type">{startElement.type || 'Non défini'}</span>
                                </div>
                            </div>
                        ) : (
                            <p>Aucun élément de départ</p>
                        )}
                    </div>

                    <div className="property-section connected">
                        <h4>Arrivée</h4>
                        {endElement ? (
                            <div className="property-group connected-element">
                                <div className="element-info">
                                    <span className="element-name">{endElement.name || "Élément d'arrivée"}</span>
                                    <span className="element-type">{endElement.type || 'Non défini'}</span>
                                </div>
                            </div>
                        ) : (
                            <p>Aucun élément d'arrivée</p>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    if (isMultipleSelection) {
        return (
            <div className="properties-panel">
                <div className="properties-header">
                    <h3>Propriétés multiples</h3>
                    <span className="selection-count">{selectedElements.length} éléments sélectionnés</span>
                </div>
                <div className="properties-content">
                    <div className="property-section">
                        <h4>Éléments sélectionnés</h4>
                        <div className="property-group">
                            <ul className="element-list">
                                {selectedElements.map((el) => (
                                    <li key={el.id} className="element-item">
                                        <span className="element-name">{el.name || 'Sans nom'}</span>
                                        <span className="element-type">({el.elementCategory || el.type || 'Non défini'})</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (element) {
        const elementPropsDef = element.elementCategory ? getElementProperties(element.elementCategory) : { input: [], output: [] };
        const isTextElement = element.elementCategory === 'Texte';

        return (
            <div className="properties-panel">
                <div className="properties-header">
                    <h3>Propriétés de l'élément</h3>
                    <span className="element-type">{element.elementCategory || element.type || 'Non défini'}</span>
                </div>
                <div className="properties-content">
                    <div className="property-section">
                        <h4>Contrôles de position</h4>
                        <div className="property-group">
                            <UnitSelector />
                            <ScaleSelector />
                            <div className="position-info">
                                <div className="input-group">
                                    <label>X-Coordinate:</label>
                                    <input
                                        type="number"
                                        value={localProperties.x.toFixed(2)}
                                        onChange={(e) => handlePropertyChange('x', e.target.value)}
                                        className="coordinate-input"
                                        placeholder="X"
                                    />
                                    <span className="unit">{unit}</span>
                                </div>
                                <div className="input-group">
                                    <label>Y-Coordinate:</label>
                                    <input
                                        type="number"
                                        value={localProperties.y.toFixed(2)}
                                        onChange={(e) => handlePropertyChange('y', e.target.value)}
                                        className="coordinate-input"
                                        placeholder="Y"
                                    />
                                    <span className="unit">{unit}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {isTextElement && (
                        <div className="property-group">
                            {elementPropsDef.input.map((prop) => renderPropertyInput(prop, false))}
                        </div>
                    )}

                    {!isTextElement && elementPropsDef.input.length > 0 && (
                        <div className="property-section">
                            <h4>Propriétés d'entrée</h4>
                            <div className="property-group">
                                {elementPropsDef.input.map((prop) => renderPropertyInput(prop, false))}
                            </div>
                        </div>
                    )}

                    {!isTextElement && elementPropsDef.output.length > 0 && (
                        <div className="property-section">
                            <h4>Propriétés de sortie</h4>
                            <div className="property-group">
                                {elementPropsDef.output.map((prop) => renderPropertyInput(prop, true))}
                            </div>
                        </div>
                    )}

                    {!isTextElement && elementPropsDef.input.length === 0 && elementPropsDef.output.length === 0 && (
                        <div className="property-section">
                            <h4>Propriétés générales</h4>
                            <div className="property-group">
                                <div className="input-row">
                                    <div className="input-group">
                                        <label>Nom:</label>
                                        <input
                                            type="text"
                                            value={localProperties.name}
                                            onChange={(e) => handlePropertyChange('name', e.target.value)}
                                            placeholder="Nom de l'élément"
                                        />
                                    </div>
                                    <div className="input-group">
                                        <label>Description:</label>
                                        <input
                                            type="text"
                                            value={localProperties.description}
                                            onChange={(e) => handlePropertyChange('description', e.target.value)}
                                            placeholder="Description"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        );
    }

    return null;
};

export default PropertiesPanel;