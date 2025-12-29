import React, { useState, useEffect, useRef } from "react";
import type { ReactNode } from "react";

import "../styles/ContextMenu.css";

export interface ContextMenuItem {
    id: string;
    label: string;
    icon?: ReactNode;
    onClick: () => void;
    disabled?: boolean;
    separator?: boolean;
}

interface Position {
    x: number;
    y: number;
}

interface ContextMenuProps {
    children?: ReactNode;
    items: ContextMenuItem[];
    className?: string;
    position?: Position;
    visible?: boolean;
    onClose?: () => void;
    onPositionChange?: (newPosition: Position) => void;
}

const ContextMenu: React.FC<ContextMenuProps> = ({
                                                     children,
                                                     items,
                                                     className = "",
                                                     position,
                                                     visible,
                                                     onClose,
                                                     onPositionChange,
                                                 }) => {
    const [internalVisible, setInternalVisible] = useState(false);
    const [internalPosition, setInternalPosition] = useState<Position>({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [dragOffset, setDragOffset] = useState<Position>({ x: 0, y: 0 });
    const [isMouseDown, setIsMouseDown] = useState(false);
    const [ignoreClickUntil, setIgnoreClickUntil] = useState(0);

    const menuRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const isControlled = visible !== undefined && position !== undefined;

    const isVisible = isControlled ? visible : internalVisible;
    const menuPosition = isControlled ? position! : internalPosition;

    const handleContextMenu = (e: React.MouseEvent) => {
        if (isControlled) return;

        e.preventDefault();
        e.stopPropagation();
        console.log("Context menu opened at", e.clientX, e.clientY);

        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
            setInternalPosition({ x: e.clientX, y: e.clientY });
            setInternalVisible(true);
        }
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        if (menuRef.current) {
            e.preventDefault();
            e.stopPropagation();
            console.log("Mouse down on menu, starting drag at", e.clientX, e.clientY);
            setIsMouseDown(true);
            setIsDragging(true);
            const rect = menuRef.current.getBoundingClientRect();
            setDragOffset({
                x: e.clientX - rect.left,
                y: e.clientY - rect.top,
            });
        }
    };

    const handleMouseMove = (e: MouseEvent) => {
        if (isDragging && menuRef.current) {
            e.preventDefault();
            e.stopPropagation();
            console.log("Dragging menu to", e.clientX, e.clientY);
            const newX = e.clientX - dragOffset.x;
            const newY = e.clientY - dragOffset.y;

            // Keep menu within viewport
            const menuRect = menuRef.current.getBoundingClientRect();
            const windowWidth = window.innerWidth;
            const windowHeight = window.innerHeight;

            const boundedX = Math.max(10, Math.min(newX, windowWidth - menuRect.width - 10));
            const boundedY = Math.max(10, Math.min(newY, windowHeight - menuRect.height - 10));

            const newPosition = { x: boundedX, y: boundedY };
            if (isControlled) {
                onPositionChange?.(newPosition);
            } else {
                setInternalPosition(newPosition);
            }
        }
    };

    const handleMouseUp = (e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        console.log("Mouse up, ending drag at", e.clientX, e.clientY);
        setIsDragging(false);
        setIsMouseDown(false);
        setIgnoreClickUntil(Date.now() + 100);
    };

    const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        console.log("Click on menu, isMouseDown:", isMouseDown, "ignoreClickUntil:", ignoreClickUntil);
    };

    useEffect(() => {
        if (isDragging) {
            document.addEventListener("mousemove", handleMouseMove);
            document.addEventListener("mouseup", handleMouseUp);
        }
        return () => {
            document.removeEventListener("mousemove", handleMouseMove);
            document.removeEventListener("mouseup", handleMouseUp);
        };
    }, [isDragging, dragOffset, isControlled, onPositionChange]);

    useEffect(() => {
        if (!isVisible) return;

        const handleClickOutside = (e: MouseEvent) => {
            if (Date.now() < ignoreClickUntil) {
                console.log("Ignoring click outside due to recent mouseup, time:", Date.now());
                return;
            }
            if (isDragging || isMouseDown) {
                console.log("Ignoring click outside due to dragging or mouse down");
                return;
            }
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                console.log("Click outside detected, closing menu");
                if (isControlled) {
                    onClose?.();
                } else {
                    setInternalVisible(false);
                }
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                console.log("Escape key pressed, closing menu");
                if (isControlled) {
                    onClose?.();
                } else {
                    setInternalVisible(false);
                }
            }
        };

        document.addEventListener("click", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("click", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [isVisible, isControlled, onClose, isDragging, isMouseDown, ignoreClickUntil]);

    useEffect(() => {
        if (!menuRef.current || !isVisible || isControlled) return;

        const menu = menuRef.current;
        const menuRect = menu.getBoundingClientRect();
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;

        let newX = menuPosition.x;
        let newY = menuPosition.y;

        if (menuPosition.x + menuRect.width > windowWidth) {
            newX = windowWidth - menuRect.width - 10;
        }
        if (menuPosition.y + menuRect.height > windowHeight) {
            newY = windowHeight - menuRect.height - 10;
        }

        newX = Math.max(10, newX);
        newY = Math.max(10, newY);

        if (newX !== menuPosition.x || newY !== menuPosition.y) {
            setInternalPosition({ x: newX, y: newY });
        }
    }, [menuPosition, isVisible, isControlled]);

    const handleItemClick = (item: ContextMenuItem) => {
        if (!item.disabled) {
            console.log("Menu item clicked:", item.id);
            item.onClick();
            if (isControlled && item.id !== "copy-paste") {
                onClose?.();
            } else if (!isControlled && item.id !== "copy-paste") {
                setInternalVisible(false);
            }
        }
    };

    return (
        <div
            ref={containerRef}
            className={`context-menu-container ${className}`}
            onContextMenu={handleContextMenu}
            style={{ userSelect: "none" }}
        >
            {children}

            {isVisible && (
                <div
                    ref={menuRef}
                    className="context-menu"
                    onMouseDown={handleMouseDown}
                    onClick={handleClick}
                    style={{
                        position: "fixed",
                        left: menuPosition.x,
                        top: menuPosition.y,
                        zIndex: 10000,
                        backgroundColor: "white",
                        boxShadow: "0 2px 10px rgba(0,0,0,0.2)",
                        borderRadius: 4,
                        minWidth: 150,
                        padding: "4px 0",
                        cursor: isDragging ? "grabbing" : "grab",
                    }}
                >
                    <ul className="context-menu-list" style={{ margin: 0, padding: 0, listStyle: "none" }}>
                        {items.map((item, index) => (
                            <React.Fragment key={item.id}>
                                {item.separator && index > 0 && (
                                    <li
                                        className="context-menu-separator"
                                        style={{
                                            borderTop: "1px solid #ccc",
                                            margin: "4px 0",
                                        }}
                                    />
                                )}
                                <li
                                    className={`context-menu-item ${item.disabled ? "disabled" : ""}`}
                                    onClick={() => handleItemClick(item)}
                                    style={{
                                        padding: "6px 16px",
                                        cursor: item.disabled ? "not-allowed" : "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        opacity: item.disabled ? 0.5 : 1,
                                        userSelect: "none",
                                    }}
                                >
                                    {item.icon && (
                                        <span
                                            className="context-menu-icon"
                                            style={{ marginRight: 8, display: "inline-flex", alignItems: "center" }}
                                        >
                                            {item.icon}
                                        </span>
                                    )}
                                    <span className="context-menu-label">{item.label}</span>
                                </li>
                            </React.Fragment>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default ContextMenu;