import React from 'react';
import { useTranslation } from 'react-i18next';

const LoadingSpinner = ({ message, variant = 'default' }) => {
  const { t } = useTranslation();
  const displayMessage = message || t('common.processing');

  const content = (
    <>
      <div className="w-2 h-2 bg-orange-400 rounded-full animate-pulse" />
      <span>{displayMessage}</span>
    </>
  );

  return variant === 'inline' ? (
    <div className="inline-flex items-center gap-3 text-zinc-400">{content}</div>
  ) : (
    <div className="text-center mb-8">
      <div className="inline-flex items-center gap-3 text-zinc-400">{content}</div>
    </div>
  );
};

export default LoadingSpinner;
