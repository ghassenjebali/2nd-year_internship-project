import type { ReactNode } from "react";

export type ContextMenuItem = {
    id: string;
    label: string;
    icon?: ReactNode;
    onClick: () => void;
    disabled?: boolean;
    separator?: boolean;
};

export interface ElementProperty {
    name: string;
    value: string | number;
    type: 'input' | 'output';
    editable: boolean;
    required?: boolean;
}

export interface ElementPropertiesConfig {
    input: string[];
    output: string[];
}

export interface ElementType {
    id: string;
    type?: 'text' | 'svg';
    x: number;
    y: number;
    width?: number;
    height?: number;
    scaleX: number;
    scaleY: number;
    rotation: number;
    text?: string;
    fontSize?: number;
    fontFamily?: string;
    color?: string;
    svg?: string;
    elementCategory?: string;
    properties?: ElementProperty[];
    // Propriétés dynamiques basées sur le type d'élément
    [key: string]: any;
}

export type TransformUpdates = Partial<Pick<ElementType,
    'x' | 'y' | 'rotation' | 'scaleX' | 'scaleY' | 'width' | 'height'
>>;
