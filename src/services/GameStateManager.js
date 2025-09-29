import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { GAME_PHASES, WS_EVENTS } from '../constants/gameConstants.js';
import WebSocketManager from './WebSocketManager.js';
import BalatroGameEngine from './BalatroGameEngine.js';

/**
 * Store principal del juego usando Zustand
 * Maneja optimistic updates y reconciliación con el servidor
 */
export const useGameStore = create(
  subscribeWithSelector((set, get) => ({
    // Estado de conexión
    connectionState: {
      connected: false,
      connecting: false,
      error: null
    },

    // Estado del jugador local
    player: {
      id: null,
      name: null,
      currentChips: 0,
      currentDollars: 4,
      handsUsed: 0,
      discardsUsed: 0,
      maxHands: 4,
      maxDiscards: 3,
      isReady: false
    },

    // Estado del juego
    game: {
      roomId: null,
      phase: GAME_PHASES.LOBBY,
      targetScore: 300,
      round: 1,
      currentHand: [],
      selectedCards: new Set(),
      lastPlayedScore: null
    },

    // Estado de otros jugadores
    otherPlayers: {},

    // Estado de la tienda
    shop: {
      items: [],
      isOpen: false
    },

    // Configuración cacheada
    isConfigLoaded: false,

    // Estado temporal para optimistic updates
    optimisticState: null,

    /**
     * Acciones para manejar la conexión
     */
    connectWebSocket: async () => {
      set(state => ({
        connectionState: { ...state.connectionState, connecting: true }
      }));

      try {
        await WebSocketManager.connect();
        
        set(state => ({
          connectionState: { 
            connected: true, 
            connecting: false, 
            error: null 
          }
        }));

        // Configurar listeners
        get().setupWebSocketListeners();

      } catch (error) {
        set(state => ({
          connectionState: { 
            connected: false, 
            connecting: false, 
            error: error.message 
          }
        }));
      }
    },

    disconnectWebSocket: () => {
      WebSocketManager.disconnect();
      set(state => ({
        connectionState: { 
          connected: false, 
          connecting: false, 
          error: null 
        }
      }));
    },

    /**
     * Configura los listeners del WebSocket
     */
    setupWebSocketListeners: () => {
      // Conexión establecida
      WebSocketManager.on('connection_established', () => {
        console.log('🟢 WebSocket listener: conexión establecida');
      });

      // Jugador se unió
      WebSocketManager.on(WS_EVENTS.PLAYER_JOINED, (data) => {
        set(state => ({
          otherPlayers: {
            ...state.otherPlayers,
            [data.playerId]: data.playerInfo
          }
        }));
      });

      // Jugador se fue
      WebSocketManager.on(WS_EVENTS.PLAYER_LEFT, (data) => {
        set(state => {
          const newOtherPlayers = { ...state.otherPlayers };
          delete newOtherPlayers[data.playerId];
          return { otherPlayers: newOtherPlayers };
        });
      });

      // Ronda terminada (reconciliación)
      WebSocketManager.on(WS_EVENTS.ROUND_ENDED, (data) => {
        get().reconcileWithServer(data);
      });

      // Estado del juego actualizado
      WebSocketManager.on(WS_EVENTS.GAME_STATE, (data) => {
        get().updateGameState(data);
      });

      // Resultado de compra
      WebSocketManager.on(WS_EVENTS.PURCHASE_RESULT, (data) => {
        get().handlePurchaseResult(data);
      });

      // Desconexión
      WebSocketManager.on('disconnected', (data) => {
        set(state => ({
          connectionState: { 
            ...state.connectionState, 
            connected: false 
          }
        }));
      });
    },

    /**
     * Acciones del juego
     */
    joinRoom: (roomId, playerId, playerName) => {
      WebSocketManager.joinRoom(roomId, playerId, playerName);
      
      set(state => ({
        player: { 
          ...state.player, 
          id: playerId, 
          name: playerName 
        },
        game: { 
          ...state.game, 
          roomId 
        }
      }));
    },

    setPlayerReady: (isReady) => {
      const { player, game } = get();
      
      // Optimistic update
      set(state => ({
        player: { ...state.player, isReady }
      }));

      WebSocketManager.setPlayerReady(game.roomId, player.id, isReady);
    },

    /**
     * Acciones de gameplay (con optimistic updates)
     */
    selectCard: (cardKey) => {
      set(state => {
        const newSelectedCards = new Set(state.game.selectedCards);
        
        if (newSelectedCards.has(cardKey)) {
          newSelectedCards.delete(cardKey);
        } else {
          newSelectedCards.add(cardKey);
        }

        return {
          game: {
            ...state.game,
            selectedCards: newSelectedCards
          }
        };
      });
    },

    playHand: () => {
      const { game, player } = get();
      const selectedCardsArray = Array.from(game.selectedCards);

      // Validar mano
      const validation = BalatroGameEngine.validateHand(selectedCardsArray);
      if (!validation.isValid) {
        console.warn('❌ Mano inválida:', validation.reason);
        return;
      }

      // Optimistic update
      const simulatedResult = BalatroGameEngine.simulatePlayHand(selectedCardsArray, player);
      const scoreResult = BalatroGameEngine.calculateScore(selectedCardsArray);

      set(state => ({
        player: simulatedResult,
        game: {
          ...state.game,
          selectedCards: new Set(),
          lastPlayedScore: scoreResult
        },
        optimisticState: {
          type: 'PLAY_HAND',
          timestamp: Date.now(),
          data: { selectedCardsArray, scoreResult }
        }
      }));

      // Verificar si la ronda terminó
      const rules = BalatroGameEngine.configService.getGameRules();
      if (simulatedResult.handsUsed >= (simulatedResult.maxHands || rules.initialHands) ||
          BalatroGameEngine.hasReachedTarget(simulatedResult.currentChips, game.targetScore)) {
        get().endRound();
      }
    },

    discardCards: () => {
      const { game, player } = get();
      const selectedCardsArray = Array.from(game.selectedCards);

      // Optimistic update
      const simulatedResult = BalatroGameEngine.simulateDiscard(selectedCardsArray, player);

      set(state => ({
        player: simulatedResult,
        game: {
          ...state.game,
          selectedCards: new Set()
        },
        optimisticState: {
          type: 'DISCARD',
          timestamp: Date.now(),
          data: { selectedCardsArray }
        }
      }));
    },

    endRound: () => {
      const { player, game } = get();
      
      // Enviar estado final al servidor
      const roundData = {
        finalChips: player.currentChips,
        handsUsed: player.handsUsed,
        discardsUsed: player.discardsUsed,
        targetReached: BalatroGameEngine.hasReachedTarget(player.currentChips, game.targetScore)
      };

      WebSocketManager.endRound(game.roomId, player.id, roundData);

      // Cambiar fase localmente
      set(state => ({
        game: {
          ...state.game,
          phase: GAME_PHASES.SHOP
        }
      }));
    },

    /**
     * Reconciliación con el servidor
     */
    reconcileWithServer: (serverData) => {
      const { player, optimisticState } = get();
      
      console.log('🔄 Reconciliando con servidor:', { local: player, server: serverData });

      // Verificar diferencias
      const differences = [];
      
      if (player.currentChips !== serverData.currentChips) {
        differences.push({
          field: 'currentChips',
          local: player.currentChips,
          server: serverData.currentChips
        });
      }

      if (player.currentDollars !== serverData.currentDollars) {
        differences.push({
          field: 'currentDollars',
          local: player.currentDollars,
          server: serverData.currentDollars
        });
      }

      if (differences.length > 0) {
        console.warn('⚠️ Diferencias encontradas:', differences);
      }

      // El servidor siempre gana
      set(state => ({
        player: {
          ...state.player,
          currentChips: serverData.currentChips,
          currentDollars: serverData.currentDollars,
          handsUsed: 0,
          discardsUsed: 0
        },
        game: {
          ...state.game,
          phase: serverData.nextPhase || GAME_PHASES.SHOP,
          round: serverData.round || state.game.round + 1,
          targetScore: serverData.nextTargetScore || state.game.targetScore
        },
        optimisticState: null
      }));
    },

    updateGameState: (gameState) => {
      set(state => ({
        game: { ...state.game, ...gameState.gameInfo },
        otherPlayers: gameState.players || state.otherPlayers
      }));
    },

    handlePurchaseResult: (result) => {
      if (result.success) {
        set(state => ({
          player: {
            ...state.player,
            currentDollars: result.newDollars
          }
        }));
      } else {
        console.warn('❌ Compra fallida:', result.reason);
      }
    },

    /**
     * Utilidades
     */
    getCurrentScore: () => {
      const { game } = get();
      if (game.selectedCards.size === 0) {
        return { handType: null, chips: 0, multiplier: 1, totalScore: 0 };
      }
      
      return BalatroGameEngine.calculateScore(Array.from(game.selectedCards));
    },

    getGameStatistics: () => {
      const { player, game } = get();
      return {
        ...player,
        selectedCardsCount: game.selectedCards.size,
        handsRemaining: player.maxHands - player.handsUsed,
        discardsRemaining: player.maxDiscards - player.discardsUsed,
        progressToTarget: player.currentChips / game.targetScore
      };
    },

    resetGame: () => {
      set(() => ({
        player: {
          id: null,
          name: null,
          currentChips: 0,
          currentDollars: 4,
          handsUsed: 0,
          discardsUsed: 0,
          maxHands: 4,
          maxDiscards: 3,
          isReady: false
        },
        game: {
          roomId: null,
          phase: GAME_PHASES.LOBBY,
          targetScore: 300,
          round: 1,
          currentHand: [],
          selectedCards: new Set(),
          lastPlayedScore: null
        },
        otherPlayers: {},
        optimisticState: null
      }));
    }
  }))
);

/**
 * Hook personalizado para acceso fácil a las estadísticas del juego
 */
export const useGameStatistics = () => {
  return useGameStore(state => state.getGameStatistics());
};

/**
 * Hook personalizado para el score actual
 */
export const useCurrentScore = () => {
  return useGameStore(state => state.getCurrentScore());
};

/**
 * Selector para el estado de conexión
 */
export const useConnectionState = () => {
  return useGameStore(state => state.connectionState);
};