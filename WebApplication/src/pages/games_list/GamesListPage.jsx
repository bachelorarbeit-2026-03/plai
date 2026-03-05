import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import SkeletonGameCard from './components/SkeletonGameCard.jsx';
import GameCard from './components/GameCard.jsx';
import GameDetailModal from './components/GameDetailModal.jsx';
import SearchBar from './components/SearchBar.jsx';
import SortToggle from './components/SortToggle.jsx';
import ErrorMessage from '../../components/shared/ErrorMessage.jsx';
import EmptyState from './components/EmptyState.jsx';
import { useGames } from './useGames.js';

const GamesListPage = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [selectedGame, setSelectedGame] = useState(null);
    const {
        games,
        loading,
        error,
        searchTerm,
        setSearchTerm,
        sortNewest,
        setSortNewest,
        totalGames,
        refreshGames
    } = useGames();

    return (
        <main className="max-w-6xl mx-auto px-6 py-16">
            {/* Header Section */}
            <div className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h2 className="text-3xl font-light text-slate-800 mb-2">{t('gamesList.title')}</h2>
                    <p className="text-slate-600">{t('gamesList.subtitle')}</p>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
                    <SearchBar value={searchTerm} onChange={setSearchTerm} />
                    <SortToggle isNewest={sortNewest} onToggle={() => setSortNewest(!sortNewest)} />
                </div>
            </div>

            {error && <ErrorMessage error={error} onAction={refreshGames} actionLabel={t('common.retry')} />}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {loading ? (
                    [...Array(8)].map((_, i) => <SkeletonGameCard key={i} />)
                ) : (
                    games.map(game => (
                        <GameCard
                            key={game.gameId}
                            game={game}
                            onClick={(game) => setSelectedGame(game)}
                        />
                    ))
                )}
            </div>

            {!loading && !error && games.length === 0 && (
                <EmptyState
                    searchTerm={searchTerm}
                    onClear={() => setSearchTerm('')}
                    onCreate={() => navigate('/')}
                />
            )}

            {!loading && !error && games.length > 0 && (
                <div className="mt-8 text-center text-slate-600">
                    <p>{t('gamesList.showingGames', { shown: games.length, total: totalGames })}</p>
                </div>
            )}
            {selectedGame && (
                <GameDetailModal
                    game={selectedGame}
                    onClose={() => setSelectedGame(null)}
                    onPlay={(gameId) => navigate(`/game/${gameId}`)}
                />
            )}
        </main>
    );
};

export default GamesListPage;
