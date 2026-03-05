import React from 'react';
import { IconX } from '@tabler/icons-react';

const CloseButton = ({ onClick, className = '' }) => {
    return (
        <button onClick={onClick} className={`absolute top-6 right-6 z-10 w-14 h-14 flex items-center justify-center bg-zinc-900/80 backdrop-blur-xl rounded-full border border-zinc-700 text-white hover:bg-zinc-800 transition-all cursor-pointer hover:scale-105 shadow-xl ${className}`}>
            <IconX size={24} className="text-zinc-400" />
        </button>
    );
};

export default CloseButton;
