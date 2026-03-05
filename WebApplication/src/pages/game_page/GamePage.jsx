import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import CloseButton from '../../components/shared/CloseButton.jsx';

const GamePage = () => {
    const { t } = useTranslation();
    const { gameId } = useParams();
    const navigate = useNavigate();

    const iframeUrl = gameId
        ? `/godot-game/index.html?gameId=${gameId}`
        : '/godot-game/index.html';

    return (
        <div className="fixed inset-0 z-50 bg-black flex items-center justify-center">
            {/* Close Button */}
            <CloseButton onClick={() => navigate('/')} />

            {/* Game Iframe */}
            <div className="w-full max-w-md h-full bg-black">
                <iframe
                    src={iframeUrl}
                    className="w-full h-full border-0"
                    title={t('gamePage.iframeTitle')}
                    allow="fullscreen"
                />
            </div>

            {/* Game ID Display */}
            {gameId && (
                <div className="absolute bottom-4 left-4 bg-zinc-900/60 backdrop-blur-xl rounded-lg px-3 py-1.5 border border-zinc-800/50">
                    <p className="text-zinc-400 text-xs tracking-wider">
                        {t('gamePage.plaiId')} <span className="text-white font-mono ml-1 text-sm">{gameId}</span>
                    </p>
                </div>
            )}
        </div>
    );
};

export default GamePage;