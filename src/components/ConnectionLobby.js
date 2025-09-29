import React, { useState, useEffect } from 'react';
import { useGameStore, useConnectionState } from '../services/GameStateManager';
import { GAME_PHASES } from '../constants/gameConstants';
import './ConnectionLobby.css';

/**
 * Componente ConnectionLobby - Maneja la conexión y el lobby
 */
const ConnectionLobby = () => {
  const [roomId, setRoomId] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const { 
    connectWebSocket, 
    disconnectWebSocket,
    joinRoom,
    setPlayerReady,
    resetGame,
    player,
    game,
    otherPlayers
  } = useGameStore();

  const connectionState = useConnectionState();

  // Generar ID de jugador único al cargar
  useEffect(() => {
    if (!playerId) {
      setPlayerId(`player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
    }
  }, [playerId]);

  const handleConnect = async () => {
    try {
      await connectWebSocket();
    } catch (error) {
      alert(`Error conectando: ${error.message}`);
    }
  };

  const handleDisconnect = () => {
    disconnectWebSocket();
    resetGame();
  };

  const handleJoinRoom = async () => {
    if (!roomId.trim() || !playerName.trim()) {
      alert('Por favor ingresa el ID de la sala y tu nombre');
      return;
    }

    setIsJoining(true);
    try {
      joinRoom(roomId.trim(), playerId, playerName.trim());
      // El cambio de fase será manejado por el WebSocket response
    } catch (error) {
      alert(`Error uniéndose a la sala: ${error.message}`);
    } finally {
      setIsJoining(false);
    }
  };

  const handleToggleReady = () => {
    setPlayerReady(!player.isReady);
  };

  const generateRoomId = () => {
    const newRoomId = Math.random().toString(36).substr(2, 6).toUpperCase();
    setRoomId(newRoomId);
  };

  // Si no está conectado, mostrar pantalla de conexión
  if (!connectionState.connected) {
    return (
      <div className="connection-lobby">
        <div className="connection-panel">
          <h1>🎮 Balatro Multijugador</h1>
          
          <div className="connection-status">
            {connectionState.connecting ? (
              <div className="status connecting">
                🔄 Conectando al servidor...
              </div>
            ) : connectionState.error ? (
              <div className="status error">
                ❌ Error: {connectionState.error}
              </div>
            ) : (
              <div className="status disconnected">
                🔌 Desconectado del servidor
              </div>
            )}
          </div>

          <div className="connection-controls">
            <button 
              className="connect-button"
              onClick={handleConnect}
              disabled={connectionState.connecting}
            >
              {connectionState.connecting ? 'Conectando...' : '🚀 Conectar al Servidor'}
            </button>
          </div>

          <div className="server-info">
            <p>🌐 Servidor: {process.env.REACT_APP_WS_URL || 'ws://localhost:8080/game'}</p>
            <p>📝 Asegúrate de que el servidor esté ejecutándose</p>
          </div>
        </div>
      </div>
    );
  }

  // Si está conectado pero no en una sala, mostrar lobby
  if (game.phase === GAME_PHASES.LOBBY) {
    return (
      <div className="connection-lobby">
        <div className="lobby-panel">
          <h1>🎮 Balatro Multijugador</h1>
          
          <div className="connection-status">
            <div className="status connected">
              ✅ Conectado al servidor
            </div>
          </div>

          <div className="room-controls">
            <div className="input-group">
              <label htmlFor="playerName">Tu Nombre:</label>
              <input
                id="playerName"
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Ingresa tu nombre"
                maxLength={20}
              />
              <small>Tu ID: {playerId}</small>
            </div>

            <div className="input-group">
              <label htmlFor="roomId">ID de la Sala:</label>
              <div className="room-input-container">
                <input
                  id="roomId"
                  type="text"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                  placeholder="Ejemplo: ABC123"
                  maxLength={10}
                />
                <button 
                  className="generate-room-btn"
                  onClick={generateRoomId}
                  type="button"
                >
                  🎲
                </button>
              </div>
              <small>Crea una nueva sala o únete a una existente</small>
            </div>

            <button 
              className="join-button"
              onClick={handleJoinRoom}
              disabled={isJoining || !roomId.trim() || !playerName.trim()}
            >
              {isJoining ? '🔄 Uniéndose...' : '🚪 Unirse a la Sala'}
            </button>
          </div>

          <div className="lobby-controls">
            <button 
              className="disconnect-button"
              onClick={handleDisconnect}
            >
              🔌 Desconectar
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Si está en una sala, mostrar sala de espera
  return (
    <div className="connection-lobby">
      <div className="room-panel">
        <h1>🏠 Sala: {game.roomId}</h1>
        
        <div className="room-info">
          <div className="player-info">
            <h3>👤 Tu Información</h3>
            <div className="player-card current-player">
              <span className="player-name">{player.name}</span>
              <span className="player-id">({player.id})</span>
              <span className={`ready-status ${player.isReady ? 'ready' : 'not-ready'}`}>
                {player.isReady ? '✅ Listo' : '⏳ No listo'}
              </span>
            </div>
          </div>

          <div className="other-players">
            <h3>👥 Otros Jugadores</h3>
            <div className="players-list">
              {Object.entries(otherPlayers).length === 0 ? (
                <div className="no-players">
                  😴 Esperando otros jugadores...
                </div>
              ) : (
                Object.entries(otherPlayers).map(([id, playerInfo]) => (
                  <div key={id} className="player-card">
                    <span className="player-name">{playerInfo.name}</span>
                    <span className="player-id">({id})</span>
                    <span className={`ready-status ${playerInfo.isReady ? 'ready' : 'not-ready'}`}>
                      {playerInfo.isReady ? '✅ Listo' : '⏳ No listo'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="room-controls">
          <button 
            className={`ready-button ${player.isReady ? 'ready' : 'not-ready'}`}
            onClick={handleToggleReady}
          >
            {player.isReady ? '⏳ Marcar como No Listo' : '✅ Marcar como Listo'}
          </button>

          <button 
            className="leave-button"
            onClick={handleDisconnect}
          >
            🚪 Salir de la Sala
          </button>
        </div>

        <div className="game-start-info">
          <p>🎯 El juego comenzará cuando todos los jugadores estén listos</p>
          <p>🎴 Objetivo: Alcanzar {game.targetScore} chips para ganar la ronda</p>
        </div>
      </div>
    </div>
  );
};

export default ConnectionLobby;