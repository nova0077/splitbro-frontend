import React from 'react';
const Card = ({ children, className = '', hover = false, padding = 'default', ...props }) => {
  const baseClasses = 'mobile-card';
  const hoverClasses = hover ? 'hover:shadow-md hover:border-green-300 active:shadow-sm transition-all duration-200' : '';
  const paddingClasses = {
    default: 'mobile-card-padding',
    sm: 'p-3 sm:p-4',
    lg: 'p-6 sm:p-8',
    none: 'p-0'
  };
  return (
    <div className={`${baseClasses} ${hoverClasses} ${paddingClasses[padding]} ${className}`} {...props}>
      {children}
    </div>
  );
};
export default Card;
