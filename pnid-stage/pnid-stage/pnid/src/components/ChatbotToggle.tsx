import React, { useState, useRef } from 'react';
import '../components/styles/ChatbotToggle.css';

const ChatbotToggle: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const chatRef = useRef<HTMLDivElement>(null);

    const toggleChatbot = () => {
        setIsOpen(!isOpen);
    };

    // Drag functionality
    const handleDrag = (e: React.MouseEvent<HTMLDivElement, MouseEvent>) => {
        const chat = chatRef.current;
        if (!chat) return;

        const shiftX = e.clientX - chat.getBoundingClientRect().left;
        const shiftY = e.clientY - chat.getBoundingClientRect().top;

        const moveAt = (pageX: number, pageY: number) => {
            chat.style.left = pageX - shiftX + 'px';
            chat.style.top = pageY - shiftY + 'px';
        };

        const onMouseMove = (e: MouseEvent) => {
            moveAt(e.pageX, e.pageY);
        };

        document.addEventListener('mousemove', onMouseMove);

        document.onmouseup = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.onmouseup = null;
        };
    };

    return (
        <div className="chatbot-toggle-container">
            {isOpen && (
                <div
                    className="chatbot-wrapper"
                    ref={chatRef}
                    style={{
                        position: 'fixed',
                        bottom: '80px', // moved higher
                        right: '40px',
                        width: '800px',
                        height: '600px',
                        zIndex: 1000,
                        borderRadius: '12px',
                        overflow: 'hidden',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.4)',
                        cursor: 'move',
                        backgroundColor: '#fff',
                        transition: 'all 0.3s ease-in-out',
                    }}
                    onMouseDown={handleDrag}
                >
                    <iframe
                        src="http://localhost:3000" // your Next.js chatbot URL
                        title="Chatbot"
                        style={{
                            width: '100%',
                            height: '100%',
                            border: 'none',
                        }}
                    />
                </div>
            )}

            <button
                className={`chatbot-toggle-button ${isOpen ? 'open' : ''}`}
                onClick={toggleChatbot}
                title={isOpen ? 'Fermer l\'assistant P&ID' : 'Ouvrir l\'assistant P&ID'}
                style={{
                    position: 'fixed',
                    bottom: '20px',
                    right: '20px',
                    zIndex: 1100,
                    width: '70px',
                    height: '70px',
                    borderRadius: '50%',
                    fontSize: '28px',
                    background: 'linear-gradient(135deg, #4f9cff, #4fc1ff)',
                    color: '#fff',
                    border: 'none',
                    boxShadow: '0 6px 15px rgba(0,0,0,0.25)',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease-in-out',
                }}
            >
                {isOpen ? '✕' : '💬'}
            </button>
        </div>
    );
};

export default ChatbotToggle;
