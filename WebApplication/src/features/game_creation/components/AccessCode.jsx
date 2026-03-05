import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconKey } from '@tabler/icons-react';
import CardModal from '../../../components/shared/CardModal.jsx';

const AccessCode = ({ onSubmit, onClose, onBack }) => {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);
  const [isValidating, setIsValidating] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (code.length !== 4) return;

    setIsValidating(true);
    setError(null);

    try {
      const res = await fetch('/api/access-codes/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid code');

      await onSubmit();
    } catch (err) {
      setError(err.message);
      setIsValidating(false);
    }
  };

  const handleChange = (e) => {
    const val = e.target.value.toUpperCase();
    if (val.length <= 4 && /^[A-Z0-9]*$/.test(val)) {
      setCode(val);
      setError(null);
    }
  };

  return (
    <CardModal
      title={<>{t('accessCode.enter')} <span className="text-orange-500">{t('accessCode.title')}</span></>}
      icon={IconKey}
      onClose={onClose}
      onBack={onBack}
    >
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          value={code}
          onChange={handleChange}
          maxLength={4}
          placeholder={t('accessCode.placeholder')}
          className="w-full px-6 py-4 bg-zinc-800 text-white text-2xl font-mono tracking-widest text-center rounded-xl border border-zinc-700 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all uppercase mb-3"
          autoFocus
          disabled={isValidating}
        />

        {error && (
          <div className="mb-3 text-red-400 text-sm flex items-center gap-2">
            <div className="w-1.5 h-1.5 bg-red-400 rounded-full" />
            {error}
          </div>
        )}

        <div className="text-zinc-500 text-xs mb-6">{t('accessCode.instruction')}</div>

        <button
          type="submit"
          disabled={isValidating || code.length !== 4}
          className="w-full px-6 py-3 bg-gradient-to-r from-orange-500 to-pink-400 text-white font-medium rounded-xl transition-all hover:shadow-xl hover:shadow-orange-500/20 hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          {isValidating ? t('accessCode.validating') : t('common.continue')}
        </button>
      </form>
    </CardModal>
  );
};

export default AccessCode;
