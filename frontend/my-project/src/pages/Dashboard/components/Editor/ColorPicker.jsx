import React, { useState } from 'react';

const ColorPicker = ({ editor }) => {
  const [showPicker, setShowPicker] = useState(false);

  const colors = [
    '#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#efefef', '#f3f3f3', '#ffffff',
    '#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff', '#9900ff', '#ff00ff',
  ];

  return (
    <div className="relative">
      <button 
        onClick={() => setShowPicker(!showPicker)}
        className="p-2 hover:bg-gray-200 rounded-lg flex flex-col items-center"
      >
        <span className="text-lg font-serif">A</span>
        <div 
          className="h-1 w-5 rounded-full" 
          style={{ backgroundColor: editor.getAttributes('textStyle').color || 'black' }} 
        />
      </button>

      {showPicker && (
        <div className="absolute top-full left-0 mt-2 p-3 bg-white border shadow-xl rounded-xl z-50 w-[250px]">
          <div className="grid grid-cols-10 gap-1 mb-4">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => {
                  editor.chain().focus().setColor(color).run();
                  setShowPicker(false);
                }}
                className="w-5 h-5 rounded-full border border-gray-200 hover:scale-125 transition-transform"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <div className="border-t pt-2">
            <button className="text-xs font-bold text-gray-500 hover:text-black flex items-center gap-2 uppercase tracking-tight">
              <Plus size={14} /> Custom
            </button>
          </div>
        </div>
      )}
    </div>
  );
};