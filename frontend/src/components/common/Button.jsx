import React from 'react';

// Энд Button биш, жижиг <button> (html tag) ашиглах ёстой!
export const Button = ({ children, onClick, type = "button", className = "" }) => {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`bg-blue-600 text-white text-xs font-bold py-3 px-11 rounded-full uppercase tracking-wider mt-2 active:scale-95 transition-transform duration-100 cursor-pointer hover:bg-blue-700 ${className}`}
    >
      {children}
    </button>
  );
};