import { WS_EVENTS } from '../constants/gameConstants.js';

/**
 * WebSocketManager - Maneja la conexión WebSocket con el backend
 * Incluye reconexión automática y cola de mensajes
 */
class WebSocketManager {
  constructor() {
    this.ws = null;
    this.url = process.env.REACT_APP_WS_URL || 'ws://localhost:8080/game';
    this.isConnected = false;
    this.isConnecting = false;
    this.eventHandlers = new Map();
    this.messageQueue = [];
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 1000;
    this.heartbeatInterval = null;
    this.heartbeatTimeout = null;
  }

  /**
   * Conecta al WebSocket
   * @returns {Promise} - Promesa que se resuelve cuando se conecta
   */
  connect() {
    return new Promise((resolve, reject) => {
      if (this.isConnected || this.isConnecting) {
        resolve();
        return;
      }

      this.isConnecting = true;
      console.log('📡 Conectando al WebSocket:', this.url);

      try {
        this.ws = new WebSocket(this.url);
        
        this.ws.onopen = () => {
          console.log('✅ WebSocket conectado');
          this.isConnected = true;
          this.isConnecting = false;
          this.reconnectAttempts = 0;
          
          // Procesar cola de mensajes pendientes
          this.processMessageQueue();
          
          // Iniciar heartbeat
          this.startHeartbeat();
          
          // Notificar a los handlers
          this.emit('connection_established', { timestamp: Date.now() });
          
          resolve();
        };

        this.ws.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            console.log('📨 Mensaje recibido:', message);
            
            // Manejar heartbeat
            if (message.type === 'heartbeat') {
              this.handleHeartbeat(message);
              return;
            }
            
            // Emitir evento a los handlers
            this.emit(message.type, message.data || message);
          } catch (error) {
            console.error('❌ Error procesando mensaje WebSocket:', error);
          }
        };

        this.ws.onclose = (event) => {
          console.log('🔌 WebSocket desconectado:', event.code, event.reason);
          this.handleDisconnect();
        };

        this.ws.onerror = (error) => {
          console.error('❌ Error WebSocket:', error);
          this.isConnecting = false;
          
          if (this.reconnectAttempts === 0) {
            reject(new Error('Error conectando al WebSocket'));
          }
        };

      } catch (error) {
        this.isConnecting = false;
        console.error('❌ Error creando WebSocket:', error);
        reject(error);
      }
    });
  }

  /**
   * Maneja la desconexión y intenta reconectar
   */
  handleDisconnect() {
    this.isConnected = false;
    this.isConnecting = false;
    this.stopHeartbeat();
    
    // Emitir evento de desconexión
    this.emit('disconnected', { 
      timestamp: Date.now(),
      willReconnect: this.reconnectAttempts < this.maxReconnectAttempts 
    });

    // Intentar reconectar
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectInterval * Math.pow(2, this.reconnectAttempts - 1);
      
      console.log(`🔄 Reintentando conexión en ${delay}ms (intento ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect().catch(console.error);
      }, delay);
    } else {
      console.error('❌ Máximo número de intentos de reconexión alcanzado');
      this.emit('connection_failed', { 
        maxAttemptsReached: true,
        timestamp: Date.now() 
      });
    }
  }

  /**
   * Envía un mensaje al servidor
   * @param {String} type - Tipo de mensaje
   * @param {Object} data - Datos del mensaje
   */
  send(type, data = {}) {
    const message = { type, data, timestamp: Date.now() };
    
    if (this.isConnected && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(message));
        console.log('📤 Mensaje enviado:', message);
      } catch (error) {
        console.error('❌ Error enviando mensaje:', error);
        // Agregar a la cola para reenvío
        this.messageQueue.push(message);
      }
    } else {
      console.log('📬 Mensaje agregado a la cola (desconectado):', message);
      this.messageQueue.push(message);
    }
  }

  /**
   * Procesa la cola de mensajes pendientes
   */
  processMessageQueue() {
    while (this.messageQueue.length > 0 && this.isConnected) {
      const message = this.messageQueue.shift();
      try {
        this.ws.send(JSON.stringify(message));
        console.log('📤 Mensaje de cola enviado:', message);
      } catch (error) {
        console.error('❌ Error enviando mensaje de cola:', error);
        // Volver a agregar a la cola
        this.messageQueue.unshift(message);
        break;
      }
    }
  }

  /**
   * Registra un handler para un tipo de evento
   * @param {String} eventType - Tipo de evento
   * @param {Function} handler - Función handler
   */
  on(eventType, handler) {
    if (!this.eventHandlers.has(eventType)) {
      this.eventHandlers.set(eventType, []);
    }
    this.eventHandlers.get(eventType).push(handler);
  }

  /**
   * Desregistra un handler
   * @param {String} eventType - Tipo de evento
   * @param {Function} handler - Función handler
   */
  off(eventType, handler) {
    if (this.eventHandlers.has(eventType)) {
      const handlers = this.eventHandlers.get(eventType);
      const index = handlers.indexOf(handler);
      if (index > -1) {
        handlers.splice(index, 1);
      }
    }
  }

  /**
   * Emite un evento a todos los handlers registrados
   * @param {String} eventType - Tipo de evento
   * @param {Object} data - Datos del evento
   */
  emit(eventType, data) {
    if (this.eventHandlers.has(eventType)) {
      this.eventHandlers.get(eventType).forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error(`❌ Error en handler de ${eventType}:`, error);
        }
      });
    }
  }

  /**
   * Inicia el sistema de heartbeat
   */
  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.isConnected) {
        this.send('heartbeat', { timestamp: Date.now() });
        
        // Timeout para heartbeat response
        this.heartbeatTimeout = setTimeout(() => {
          console.warn('⚠️ Heartbeat timeout - reconectando...');
          this.ws.close();
        }, 5000);
      }
    }, 30000); // Cada 30 segundos
  }

  /**
   * Detiene el sistema de heartbeat
   */
  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout);
      this.heartbeatTimeout = null;
    }
  }

  /**
   * Maneja la respuesta del heartbeat
   * @param {Object} message - Mensaje de heartbeat
   */
  handleHeartbeat(message) {
    if (this.heartbeatTimeout) {
      clearTimeout(this.heartbeatTimeout);
      this.heartbeatTimeout = null;
    }
  }

  /**
   * Desconecta el WebSocket
   */
  disconnect() {
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close();
    }
    this.isConnected = false;
    this.isConnecting = false;
    this.reconnectAttempts = this.maxReconnectAttempts; // Prevenir reconexión
  }

  /**
   * Métodos específicos del juego
   */
  
  joinRoom(roomId, playerId, playerName) {
    this.send(WS_EVENTS.JOIN_ROOM, {
      roomId,
      playerId,
      playerName
    });
  }

  leaveRoom(roomId, playerId) {
    this.send(WS_EVENTS.LEAVE_ROOM, {
      roomId,
      playerId
    });
  }

  setPlayerReady(roomId, playerId, isReady) {
    this.send(WS_EVENTS.PLAYER_READY, {
      roomId,
      playerId,
      isReady
    });
  }

  endRound(roomId, playerId, roundData) {
    this.send(WS_EVENTS.END_ROUND, {
      roomId,
      playerId,
      ...roundData
    });
  }

  purchaseItem(roomId, playerId, itemId, cost) {
    this.send(WS_EVENTS.SHOP_PURCHASE, {
      roomId,
      playerId,
      itemId,
      cost
    });
  }

  requestGameState(roomId, playerId) {
    this.send(WS_EVENTS.GAME_STATE_REQUEST, {
      roomId,
      playerId
    });
  }

  /**
   * Getters de estado
   */
  isWebSocketConnected() {
    return this.isConnected;
  }

  getConnectionState() {
    return {
      connected: this.isConnected,
      connecting: this.isConnecting,
      reconnectAttempts: this.reconnectAttempts,
      queuedMessages: this.messageQueue.length
    };
  }
}

// Exportar una instancia singleton
export default new WebSocketManager();