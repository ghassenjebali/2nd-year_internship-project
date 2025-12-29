import React, { useState, useCallback } from "react";
import PropertiesPanel from './PropertiesPanel';
import ContextMenu from "./Menu/ContextMenu.tsx";
import type { ContextMenuItem } from "./Menu/ContextMenu.tsx";

import { PropertiesIcon, DeleteIcon } from './Types/Icons.tsx';

import './styles/PropertiesPanel.css';
import './styles/ContextMenu.css';

export default function RightBar() {
    const [menuVisible, setMenuVisible] = useState(false);
    const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });

    // Context menu items
    const contextMenuItems: ContextMenuItem[] = [
        {
            id: "settings",
            label: "Paramètres du panneau",
            icon: <PropertiesIcon />,
            onClick: () => {
                alert("Ouvrir les paramètres du panneau latéral");
                setMenuVisible(false);
            },
        },
        {
            id: "refresh",
            label: "Rafraîchir",
            icon: <PropertiesIcon />,
            onClick: () => {
                alert("Contenu du panneau rafraîchi !");
                setMenuVisible(false);
            },
        },
        {
            id: "separator",
            label: "",
            separator: true,
            onClick: () => {},
        },
        {
            id: "close",
            label: "Fermer le menu",
            icon: <DeleteIcon />,
            onClick: () => setMenuVisible(false),
        },
    ];

    const handleContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();

        // Get viewport size to avoid menu overflow (optional)
        const clickX = e.clientX;
        const clickY = e.clientY;
        const screenW = window.innerWidth;
        const screenH = window.innerHeight;

        const menuWidth = 180; // estimate or get from ContextMenu ref
        const menuHeight = 200; // estimate or get from ContextMenu ref

        let x = clickX;
        let y = clickY;

        if (clickX + menuWidth > screenW) {
            x = screenW - menuWidth - 10;
        }
        if (clickY + menuHeight > screenH) {
            y = screenH - menuHeight - 10;
        }

        setMenuPosition({ x, y });
        setMenuVisible(true);
    }, []);

    return (
        <aside
            className="right-bar"
            onContextMenu={handleContextMenu}
            style={{ position: "relative", userSelect: "none" }}
            tabIndex={0} // to allow keyboard focus (optional)
        >
            <PropertiesPanel />

            <ContextMenu
                items={contextMenuItems}
                visible={menuVisible}
                position={menuPosition}
                onClose={() => setMenuVisible(false)}
            />
        </aside>
    );

}