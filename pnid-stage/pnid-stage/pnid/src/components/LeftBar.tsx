import React, { useState, useCallback } from "react";
import NavigationPanel from './NavigationPanel';
import ContextMenu from "./Menu/ContextMenu.tsx";
import type { ContextMenuItem } from "./Menu/ContextMenu.tsx";

import { UserIcon, SettingsIcon, LogoutIcon } from './Types/Icons.tsx';

import './styles/NavigationPanel.css';
import './styles/ContextMenu.css';

export default function LeftBar() {
    // Context menu state
    const [menuVisible, setMenuVisible] = useState(false);
    const [menuPosition, setMenuPosition] = useState({ x: 0, y: 0 });

    // Define context menu items for left bar, now with icons
    const contextMenuItems: ContextMenuItem[] = [
        {
            id: "profile",
            label: "Voir le profil",
            icon: <UserIcon />,
            onClick: () => {
                alert("Profil utilisateur affiché");
                setMenuVisible(false);
            },
        },
        {
            id: "settings",
            label: "Paramètres de navigation",
            icon: <SettingsIcon />,
            onClick: () => {
                alert("Ouvrir les paramètres de navigation");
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
            id: "logout",
            label: "Déconnexion",
            icon: <LogoutIcon />,
            onClick: () => {
                alert("Déconnexion en cours...");
                setMenuVisible(false);
            },
        },
    ];

    // Right-click handler with viewport boundary check
    const handleContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();

        const clickX = e.clientX;
        const clickY = e.clientY;
        const screenW = window.innerWidth;
        const screenH = window.innerHeight;

        const menuWidth = 180;
        const menuHeight = 150;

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
            className="left-bar"
            onContextMenu={handleContextMenu}
            style={{ position: "relative", userSelect: "none" }}
            tabIndex={0}
        >
            <div className="profile-section">
                <div className="profile-picture" />
                <span className="username">Nom d'utilisateur</span>
            </div>

            <NavigationPanel />

            <ContextMenu
                items={contextMenuItems}
                visible={menuVisible}
                position={menuPosition}
                onClose={() => setMenuVisible(false)}
            />
        </aside>
    );
}
