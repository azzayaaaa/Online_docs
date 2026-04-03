import React from 'react';

export const Input = ({ name, type = "text", placeholder, value, onChange, required = false }) => {
  return (
    <div className="w-full">
      <input
        name={name}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full bg-gray-100 border border-transparent rounded-lg py-3 px-4 my-2 text-sm outline-none focus:border-blue-300 focus:bg-white transition-all placeholder:text-gray-400 text-gray-800"
      />
    </div>
  );
};