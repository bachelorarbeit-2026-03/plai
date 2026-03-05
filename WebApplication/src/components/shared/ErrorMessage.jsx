import React from 'react';
import { useTranslation } from 'react-i18next';

const ErrorMessage = ({ error, onAction, actionLabel }) => {
    const { t } = useTranslation();
    const displayLabel = actionLabel || t('common.dismiss');

    return (
        <div className="bg-red-500/20 border-2 border-red-500 rounded-2xl text-red-200 px-6 py-4 max-w-md mx-auto text-center mb-8 font-bold text-lg animate-bounce">
            {t('common.error')} {error}
            {onAction && (
                <button onClick={onAction} className="ml-4 text-sm underline hover:text-white">
                    {displayLabel}
                </button>
            )}
        </div>
    );
};

export default ErrorMessage;
