import React from 'react';

const SkeletonGameCard = () => {
    return (
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl border border-slate-200 overflow-hidden animate-pulse shadow-md">
            {/* Thumbnail Skeleton */}
            <div className="w-full aspect-[9/16] bg-slate-200"></div>

            {/* Footer Skeleton */}
            <div className="p-4 border-t border-slate-200 bg-white/60">
                <div className="h-5 bg-slate-300 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-slate-200 rounded w-1/2"></div>
            </div>
        </div>
    );
};

export default SkeletonGameCard;
