import React, { useEffect, useState } from 'react';

const CollaborativeCursor = ({ provider }) => {
  const [remoteCursors, setRemoteCursors] = useState([]);

  useEffect(() => {
    if (!provider) return;

    const updateCursors = () => {
      if (!provider || !provider.awareness || !provider.doc) return;
      const states = provider.awareness.getStates();
      const cursors = [];

      states.forEach((state) => {
        if (state?.user) {
          cursors.push({
            name: state.user.name || 'Unknown',
            color: state.user.color || '#64748b',
          });
        }
      });

      setRemoteCursors(cursors);
    };

    updateCursors();
    provider.awareness.on('change', updateCursors);
    return () => provider.awareness.off('change', updateCursors);
  }, [provider]);

  useEffect(() => {
    if (remoteCursors.length === 0) return;

    const updateCursorDisplay = () => {
      const editorContent = document.querySelector('.ProseMirror');
      if (!editorContent) return;

      // Find all Tiptap collaboration cursors
      const tiptapCursors = document.querySelectorAll('.ProseMirror-yjs-cursor');

      tiptapCursors.forEach((cursorEl, idx) => {
        if (idx >= remoteCursors.length) return;

        const cursor = remoteCursors[idx];
        const rect = cursorEl.getBoundingClientRect();

        if (!rect) return;

        // Create wrapper for cursor indicator
        let wrapper = document.getElementById(`cursor-indicator-${idx}`);
        if (!wrapper) {
          wrapper = document.createElement('div');
          wrapper.id = `cursor-indicator-${idx}`;
          wrapper.style.position = 'fixed';
          wrapper.style.pointerEvents = 'none';
          wrapper.style.zIndex = '1000';
          document.body.appendChild(wrapper);
        }

        wrapper.style.left = `${rect.left - 1}px`;
        wrapper.style.top = `${rect.top}px`;

        wrapper.innerHTML = `
          <div style="
            position: absolute;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 4px;
          ">
            <!-- Colored cursor line (modern look) -->
            <div style="
              width: 3px;
              height: 24px;
              background-color: ${cursor.color};
              border-radius: 2px;
              box-shadow: 
                0 0 0 2px rgba(255,255,255,0.8),
                0 2px 8px ${cursor.color}60,
                inset 0 0 0 1px ${cursor.color}40;
              animation: cursor-pulse 1.2s ease-in-out infinite;
            "></div>
            
            <!-- User name badge with tail -->
            <div style="
              position: relative;
              background-color: ${cursor.color};
              color: white;
              padding: 6px 12px;
              border-radius: 6px;
              font-size: 12px;
              font-weight: 700;
              white-space: nowrap;
              box-shadow: 0 3px 12px ${cursor.color}50;
              letter-spacing: 0.3px;
              margin-top: 4px;
            ">
              ${cursor.name}
              <!-- Small tail pointing to cursor -->
              <div style="
                position: absolute;
                bottom: -5px;
                left: 50%;
                transform: translateX(-50%);
                width: 0;
                height: 0;
                border-left: 5px solid transparent;
                border-right: 5px solid transparent;
                border-top: 6px solid ${cursor.color};
              "></div>
            </div>
          </div>
          
          <style>
            @keyframes cursor-pulse {
              0%, 100% { opacity: 1; }
              50% { opacity: 0.4; }
            }
          </style>
        `;
      });
    };

    updateCursorDisplay();
    const interval = setInterval(updateCursorDisplay, 50);

    return () => clearInterval(interval);
  }, [remoteCursors]);

  // Cleanup
  useEffect(() => {
    return () => {
      for (let i = 0; i < 10; i++) {
        const wrapper = document.getElementById(`cursor-indicator-${i}`);
        if (wrapper) wrapper.remove();
      }
    };
  }, []);

  return null;
};

export default CollaborativeCursor;