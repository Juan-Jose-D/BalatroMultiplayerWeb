import { CACHE_KEYS } from '../constants/gameConstants.js';

/**
 * GameConfigService - Maneja el cache local de la configuración del juego
 * Cachea cartas, tipos de manos y reglas para cálculos instantáneos
 */
class GameConfigService {
  constructor() {
    this.baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:8080';
    this.isInitialized = false;
    this.config = {
      cards: null,
      handTypes: null,
      gameRules: null
    };
  }

  /**
   * Inicializa el servicio cargando la configuración del cache o del servidor
   */
  async initialize() {
    try {
      // Intentar cargar desde cache primero
      if (this.loadFromCache()) {
        console.log('✅ Configuración cargada desde cache local');
        this.isInitialized = true;
        return this.config;
      }

      // Si no hay cache, cargar desde el servidor
      console.log('📡 Cargando configuración desde servidor...');
      await this.loadFromServer();
      
      this.isInitialized = true;
      return this.config;
    } catch (error) {
      console.error('❌ Error inicializando GameConfigService:', error);
      throw error;
    }
  }

  /**
   * Carga la configuración desde el cache local
   */
  loadFromCache() {
    try {
      const cachedCards = localStorage.getItem(CACHE_KEYS.BALATRO_CARDS);
      const cachedHandTypes = localStorage.getItem(CACHE_KEYS.BALATRO_HAND_TYPES);
      const cachedRules = localStorage.getItem(CACHE_KEYS.BALATRO_RULES);

      if (cachedCards && cachedHandTypes && cachedRules) {
        this.config = {
          cards: JSON.parse(cachedCards),
          handTypes: JSON.parse(cachedHandTypes),
          gameRules: JSON.parse(cachedRules)
        };
        return true;
      }
      return false;
    } catch (error) {
      console.warn('⚠️ Error cargando cache local:', error);
      return false;
    }
  }

  /**
   * Carga la configuración desde el servidor y la cachea
   */
  async loadFromServer() {
    try {
      const response = await fetch(`${this.baseUrl}/api/game/config`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const gameConfig = await response.json();
      
      // Validar que la respuesta tenga la estructura esperada
      if (!gameConfig.cards || !gameConfig.handTypes || !gameConfig.gameRules) {
        throw new Error('Configuración del servidor incompleta');
      }

      this.config = gameConfig;
      
      // Cachear los datos
      this.saveToCache();
      
      console.log('✅ Configuración cargada y cacheada exitosamente');
      console.log(`📊 Cartas: ${Object.keys(gameConfig.cards).length}`);
      console.log(`🃏 Tipos de manos: ${Object.keys(gameConfig.handTypes).length}`);
      
    } catch (error) {
      console.error('❌ Error cargando desde servidor:', error);
      
      // Si falla, intentar usar configuración por defecto
      this.loadDefaultConfig();
    }
  }

  /**
   * Guarda la configuración en el cache local
   */
  saveToCache() {
    try {
      localStorage.setItem(CACHE_KEYS.BALATRO_CARDS, JSON.stringify(this.config.cards));
      localStorage.setItem(CACHE_KEYS.BALATRO_HAND_TYPES, JSON.stringify(this.config.handTypes));
      localStorage.setItem(CACHE_KEYS.BALATRO_RULES, JSON.stringify(this.config.gameRules));
      localStorage.setItem(CACHE_KEYS.BALATRO_CONFIG_VERSION, Date.now().toString());
      
      console.log('💾 Configuración guardada en cache local');
    } catch (error) {
      console.warn('⚠️ Error guardando en cache:', error);
    }
  }

  /**
   * Carga una configuración por defecto en caso de fallo
   */
  loadDefaultConfig() {
    console.log('🔄 Cargando configuración por defecto...');
    
    this.config = {
      cards: this.getDefaultCards(),
      handTypes: this.getDefaultHandTypes(),
      gameRules: this.getDefaultGameRules()
    };
  }

  /**
   * Obtiene las cartas por defecto
   */
  getDefaultCards() {
    const suits = ['HEARTS', 'DIAMONDS', 'CLUBS', 'SPADES'];
    const ranks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
    const cards = {};

    suits.forEach(suit => {
      ranks.forEach(rank => {
        const key = `${suit}_${rank}`;
        cards[key] = {
          suit,
          rank,
          baseValue: this.getCardValue(rank),
          baseChips: this.getCardChips(rank),
          baseMultiplier: 0
        };
      });
    });

    return cards;
  }

  /**
   * Obtiene los tipos de manos por defecto
   */
  getDefaultHandTypes() {
    return {
      HIGH_CARD: { name: 'High Card', baseChips: 5, baseMultiplier: 1, level: 1 },
      PAIR: { name: 'Pair', baseChips: 10, baseMultiplier: 2, level: 1 },
      TWO_PAIR: { name: 'Two Pair', baseChips: 20, baseMultiplier: 2, level: 1 },
      THREE_OF_A_KIND: { name: 'Three of a Kind', baseChips: 30, baseMultiplier: 3, level: 1 },
      STRAIGHT: { name: 'Straight', baseChips: 30, baseMultiplier: 4, level: 1 },
      FLUSH: { name: 'Flush', baseChips: 35, baseMultiplier: 4, level: 1 },
      FULL_HOUSE: { name: 'Full House', baseChips: 40, baseMultiplier: 4, level: 1 },
      FOUR_OF_A_KIND: { name: 'Four of a Kind', baseChips: 60, baseMultiplier: 7, level: 1 },
      STRAIGHT_FLUSH: { name: 'Straight Flush', baseChips: 100, baseMultiplier: 8, level: 1 },
      ROYAL_FLUSH: { name: 'Royal Flush', baseChips: 100, baseMultiplier: 8, level: 1 }
    };
  }

  /**
   * Obtiene las reglas del juego por defecto
   */
  getDefaultGameRules() {
    return {
      initialHands: 4,
      initialDiscards: 3,
      initialDollars: 4,
      maxHandSize: 8,
      cardsPerHand: 5,
      targetScore: 300
    };
  }

  /**
   * Obtiene el valor numérico de una carta
   */
  getCardValue(rank) {
    const values = {
      '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
      'J': 11, 'Q': 12, 'K': 13, 'A': 14
    };
    return values[rank] || 0;
  }

  /**
   * Obtiene los chips base de una carta
   */
  getCardChips(rank) {
    const chips = {
      '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
      'J': 10, 'Q': 10, 'K': 10, 'A': 11
    };
    return chips[rank] || 0;
  }

  /**
   * Limpia el cache local
   */
  clearCache() {
    localStorage.removeItem(CACHE_KEYS.BALATRO_CARDS);
    localStorage.removeItem(CACHE_KEYS.BALATRO_HAND_TYPES);
    localStorage.removeItem(CACHE_KEYS.BALATRO_RULES);
    localStorage.removeItem(CACHE_KEYS.BALATRO_CONFIG_VERSION);
    console.log('🗑️ Cache limpiado');
  }

  /**
   * Getters para acceder a la configuración
   */
  getCards() {
    return this.config.cards;
  }

  getHandTypes() {
    return this.config.handTypes;
  }

  getGameRules() {
    return this.config.gameRules;
  }

  getCard(cardKey) {
    return this.config.cards?.[cardKey];
  }

  getHandType(handTypeKey) {
    return this.config.handTypes?.[handTypeKey];
  }

  isReady() {
    return this.isInitialized && 
           this.config.cards && 
           this.config.handTypes && 
           this.config.gameRules;
  }
}

// Exportar una instancia singleton
export default new GameConfigService();