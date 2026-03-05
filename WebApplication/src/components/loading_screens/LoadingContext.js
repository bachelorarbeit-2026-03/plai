import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

const LoadingContext = createContext(null);

export const LOADING_TYPES = {
    STANDARD: 'STANDARD',
    AI: 'AI'
};

export const LoadingProvider = ({ children }) => {
    const [state, setState] = useState({
        isActive: false,
        message: '',
        type: LOADING_TYPES.STANDARD,
        gameId: null
    });

    const showLoading = useCallback((message = 'Loading...', type = LOADING_TYPES.STANDARD, gameId = null) => {
        setState({
            isActive: true,
            message,
            type,
            gameId
        });
    }, []);

    const hideLoading = useCallback(() => {
        setState(prev => ({ ...prev, isActive: false }));
    }, []);

    const updateLoading = useCallback((updates) => {
        setState(prev => ({ ...prev, ...updates }));
    }, []);

    const value = useMemo(() => ({
        isLoading: state.isActive,
        loadingMessage: state.message,
        isAiLoading: state.type === LOADING_TYPES.AI,
        loadingGameId: state.gameId,
        showLoading,
        hideLoading,
        updateLoading
    }), [state, showLoading, hideLoading, updateLoading]);

    return (
        <LoadingContext.Provider value={value}>
            {children}
        </LoadingContext.Provider>
    );
};

export const useLoading = () => {
    const context = useContext(LoadingContext);
    if (!context) {
        throw new Error('useLoading must be used within a LoadingProvider');
    }
    return context;
};