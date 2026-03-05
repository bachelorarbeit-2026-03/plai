import React, { useEffect } from 'react';
import { IconX, IconArrowLeft } from '@tabler/icons-react';

const CardModal = ({ title, icon: Icon, onClose, onBack, children, maxWidth = 'max-w-md', scrollable = false }) => {
  // Disable body scroll when modal is open
  useEffect(() => {
    const originalStyle = window.getComputedStyle(document.body).overflow;
    document.body.style.overflow = 'hidden';
    
    return () => {
      document.body.style.overflow = originalStyle;
    };
  }, []);

  const card = (
    <div className={`${maxWidth} w-full bg-zinc-900/90 ${scrollable ? 'backdrop-blur-xl my-4' : ''} rounded-3xl border border-zinc-800 shadow-2xl`}>
      <div className="flex items-center justify-between p-6 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          {onBack && (
            <button onClick={onBack} className="w-10 h-10 min-w-[2.5rem] bg-zinc-800/50 rounded-full border border-zinc-700 text-white hover:bg-zinc-800 transition-all cursor-pointer hover:scale-105 flex items-center justify-center flex-shrink-0">
              <IconArrowLeft size={20} className="text-zinc-400" />
            </button>
          )}
          {Icon && (
            <div className="p-3 bg-orange-500/10 rounded-xl">
              <Icon size={24} className="text-orange-500" />
            </div>
          )}
          <h2 className="text-2xl font-light text-white">{title}</h2>
        </div>
        <button onClick={onClose} className="w-10 h-10 min-w-[2.5rem] bg-zinc-800/50 rounded-full border border-zinc-700 text-white hover:bg-zinc-800 transition-all cursor-pointer hover:scale-105 flex items-center justify-center flex-shrink-0">
          <IconX size={20} className="text-zinc-400" />
        </button>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );

  return (
    <div className={`fixed inset-0 z-50 bg-black/95 backdrop-blur-xl p-4 pt-[90px] ${scrollable ? 'overflow-y-auto' : 'flex items-start justify-center'}`}>
      {scrollable ? <div className="min-h-full flex items-start justify-center">{card}</div> : card}
    </div>
  );
};

export default CardModal;
