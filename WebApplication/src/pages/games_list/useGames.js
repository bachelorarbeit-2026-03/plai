import { useState, useEffect, useMemo, useCallback } from 'react';
import { createLogger } from '../../utils/logger.js';
import * as serverApi from '../../services/serverApi.js';

const logger = createLogger('useGames');

export const useGames = () => {
    const [games, setGames] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [sortNewest, setSortNewest] = useState(true);

    const loadGames = useCallback(async () => {
        try {
            setLoading(true);
            const data = await serverApi.listGames();
            setGames(data.games || []);
            setError(null);
        } catch (err) {
            logger.error('Failed to load games:', err);
            setError('Failed to load games');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadGames();
    }, [loadGames]);

    const filteredGames = useMemo(() => {
        const term = searchTerm.toLowerCase();
        return games
            .filter(game =>
                game.gameId.toLowerCase().includes(term) ||
                (game.gameName && game.gameName.toLowerCase().includes(term))
            )
            .sort((a, b) => {
                const dateA = new Date(a.createdAt);
                const dateB = new Date(b.createdAt);
                return sortNewest ? dateB - dateA : dateA - dateB;
            });
    }, [games, searchTerm, sortNewest]);

    return {
        games: filteredGames,
        totalGames: games.length,
        loading,
        error,
        searchTerm,
        setSearchTerm,
        sortNewest,
        setSortNewest,
        refreshGames: loadGames
    };
};
