import React, { useState } from 'react';
const Search = ({
  placeholder = 'Search...',
  value = '',
  onChange,
  className = '',
  ...props
}) => {
  const [searchValue, setSearchValue] = useState(value);
  const handleChange = (e) => {
    const newValue = e.target.value;
    setSearchValue(newValue);
    if (onChange) {
      onChange(newValue);
    }
  };
  return (
    <div className={`relative ${className}`}>
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>
      <input
        type="text"
        value={searchValue}
        onChange={handleChange}
        className="mobile-form-input pl-10 pr-10 text-base sm:text-sm"
        placeholder={placeholder}
        {...props}
      />
      {searchValue && (
        <button
          type="button"
          onClick={() => {
            setSearchValue('');
            if (onChange) onChange('');
          }}
          className="absolute inset-y-0 right-0 pr-3 flex items-center"
        >
          <svg className="h-5 w-5 text-gray-400 hover:text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
};
export default Search;
