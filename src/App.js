import React, { useEffect, useState } from 'react';
import { useGameStore } from './services/GameStateManager';
import GameConfigService from './services/GameConfigService';
import ConnectionLobby from './components/ConnectionLobby';
import GameBoard from './components/GameBoard';
import { GAME_PHASES } from './constants/gameConstants';
import './App.css';

/**
 * Componente principal de la aplicación Balatro
 */
function App() {
  const [isInitializing, setIsInitializing] = useState(true);
  const [initError, setInitError] = useState(null);
  
  const { game, isConfigLoaded } = useGameStore();

  // Inicializar la configuración del juego al cargar
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('🚀 Inicializando Balatro...');
        
        // Cargar configuración del juego (cache local)
        await GameConfigService.initialize();
        
        // Marcar como configuración cargada en el store
        useGameStore.setState({ isConfigLoaded: true });
        
        console.log('✅ Balatro inicializado correctamente');
        setIsInitializing(false);
        
      } catch (error) {
        console.error('❌ Error inicializando Balatro:', error);
        setInitError(error.message);
        setIsInitializing(false);
      }
    };

    initializeApp();
  }, []);

  // Pantalla de carga
  if (isInitializing) {
    return (
      <div className="app-loading">
        <div className="loading-content">
          <h1>🎮 Balatro Multijugador</h1>
          <div className="loading-spinner">
            <div className="spinner"></div>
          </div>
          <p>Cargando configuración del juego...</p>
          <div className="loading-steps">
            <div className="step">📡 Conectando al servidor</div>
            <div className="step">🃏 Cargando cartas</div>
            <div className="step">🎯 Configurando reglas</div>
          </div>
        </div>
      </div>
    );
  }

  // Pantalla de error
  if (initError) {
    return (
      <div className="app-error">
        <div className="error-content">
          <h1>❌ Error de Inicialización</h1>
          <p>No se pudo cargar la configuración del juego:</p>
          <div className="error-message">{initError}</div>
          <button 
            className="retry-button"
            onClick={() => window.location.reload()}
          >
            🔄 Reintentar
          </button>
          <div className="error-help">
            <h3>💡 Posibles soluciones:</h3>
            <ul>
              <li>Verifica que el servidor esté ejecutándose</li>
              <li>Revisa tu conexión a internet</li>
              <li>Limpia el cache del navegador</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // Renderizar la aplicación según la fase del juego
  const renderCurrentPhase = () => {
    switch (game.phase) {
      case GAME_PHASES.LOBBY:
        return <ConnectionLobby />;
      
      case GAME_PHASES.PLAYING:
        return <GameBoard />;
      
      case GAME_PHASES.SHOP:
        return (
          <div className="shop-placeholder">
            <h2>🛒 Tienda</h2>
            <p>La tienda será implementada próximamente...</p>
            <button onClick={() => {
              // Simular regreso al juego
              useGameStore.setState(state => ({
                game: { ...state.game, phase: GAME_PHASES.PLAYING }
              }));
            }}>
              ▶️ Continuar Juego
            </button>
          </div>
        );
      
      case GAME_PHASES.GAME_OVER:
        return (
          <div className="game-over-placeholder">
            <h2>🏁 Juego Terminado</h2>
            <p>¡Gracias por jugar!</p>
            <button onClick={() => {
              useGameStore.getState().resetGame();
            }}>
              🔄 Jugar de Nuevo
            </button>
          </div>
        );
      
      default:
        return <ConnectionLobby />;
    }
  };

  return (
    <div className="app">
      {renderCurrentPhase()}
      
      {/* Debug info en desarrollo */}
      {process.env.NODE_ENV === 'development' && (
        <div className="debug-info">
          <div className="debug-toggle">
            <button onClick={() => {
              const debugPanel = document.querySelector('.debug-panel');
              debugPanel.style.display = debugPanel.style.display === 'none' ? 'block' : 'none';
            }}>
              🐛 Debug
            </button>
          </div>
          <div className="debug-panel" style={{ display: 'none' }}>
            <h4>Debug Info</h4>
            <div><strong>Fase:</strong> {game.phase}</div>
            <div><strong>Sala:</strong> {game.roomId || 'N/A'}</div>
            <div><strong>Config Cargada:</strong> {isConfigLoaded ? '✅' : '❌'}</div>
            <div><strong>Cartas Seleccionadas:</strong> {game.selectedCards.size}</div>
            <div><strong>Ronda:</strong> {game.round}</div>
            <button onClick={() => {
              console.log('📊 Estado completo:', useGameStore.getState());
            }}>
              📊 Log Estado
            </button>
            <button onClick={() => {
              GameConfigService.clearCache();
              window.location.reload();
            }}>
              🗑️ Limpiar Cache
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
