import React from 'react';
const SkeletonLoader = ({ className = '', ...props }) => {
  return (
    <div
      className={`animate-pulse bg-gray-200 rounded ${className}`}
      {...props}
    />
  );
};
const CardSkeleton = () => (
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="animate-pulse">
      <div className="flex items-center justify-between mb-4">
        <SkeletonLoader className="h-6 w-3/4" />
        <SkeletonLoader className="h-8 w-8 rounded-full" />
      </div>
      <SkeletonLoader className="h-4 w-full mb-2" />
      <SkeletonLoader className="h-4 w-2/3 mb-4" />
      <div className="flex justify-between">
        <SkeletonLoader className="h-4 w-20" />
        <SkeletonLoader className="h-4 w-24" />
      </div>
    </div>
  </div>
);
const ListSkeleton = ({ items = 3 }) => (
  <div className="bg-white shadow overflow-hidden sm:rounded-md">
    <div className="px-4 py-5 sm:px-6">
      <SkeletonLoader className="h-6 w-32" />
    </div>
    <ul className="divide-y divide-gray-200">
      {Array.from({ length: items }).map((_, index) => (
        <li key={index}>
          <div className="px-4 py-4 sm:px-6">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <SkeletonLoader className="h-5 w-48 mb-2" />
                <SkeletonLoader className="h-4 w-32" />
              </div>
              <div className="ml-4 flex-shrink-0 flex items-center space-x-4">
                <SkeletonLoader className="h-6 w-16" />
                <SkeletonLoader className="h-8 w-20" />
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  </div>
);
export { SkeletonLoader, CardSkeleton, ListSkeleton };
export default SkeletonLoader;
