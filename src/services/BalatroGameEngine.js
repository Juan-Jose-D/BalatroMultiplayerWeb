import GameConfigService from './GameConfigService.js';
import { HAND_TYPES } from '../constants/gameConstants.js';

/**
 * BalatroGameEngine - Motor de juego local para cálculos instantáneos
 * Maneja la lógica del juego sin latencia usando el cache local
 */
class BalatroGameEngine {
  constructor() {
    this.configService = GameConfigService;
  }

  /**
   * Calcula el score de una mano de cartas instantáneamente
   * @param {Array} cardKeys - Array de keys de cartas seleccionadas
   * @returns {Object} - {handType, chips, multiplier, totalScore}
   */
  calculateScore(cardKeys) {
    if (!cardKeys || cardKeys.length === 0) {
      return { handType: null, chips: 0, multiplier: 1, totalScore: 0 };
    }

    // Obtener cartas desde el cache
    const cards = cardKeys.map(key => this.configService.getCard(key)).filter(Boolean);
    
    if (cards.length !== cardKeys.length) {
      console.warn('⚠️ Algunas cartas no se encontraron en el cache');
    }

    // Identificar el tipo de mano
    const handType = this.identifyHandType(cards);
    
    // Calcular chips base de las cartas
    const cardChips = cards.reduce((total, card) => total + (card.baseChips || 0), 0);
    
    // Obtener info del tipo de mano
    const handTypeInfo = this.configService.getHandType(handType);
    const handChips = handTypeInfo?.baseChips || 0;
    const handMultiplier = handTypeInfo?.baseMultiplier || 1;
    
    // Calcular multiplicador total (cartas + mano)
    const cardMultiplier = cards.reduce((total, card) => total + (card.baseMultiplier || 0), 0);
    const totalMultiplier = Math.max(1, handMultiplier + cardMultiplier);
    
    // Calcular score total
    const totalChips = cardChips + handChips;
    const totalScore = totalChips * totalMultiplier;

    return {
      handType,
      handTypeName: handTypeInfo?.name || 'Unknown',
      chips: totalChips,
      multiplier: totalMultiplier,
      totalScore,
      breakdown: {
        cardChips,
        handChips,
        cardMultiplier,
        handMultiplier
      }
    };
  }

  /**
   * Identifica el tipo de mano basado en las cartas
   * @param {Array} cards - Array de objetos carta
   * @returns {String} - Tipo de mano
   */
  identifyHandType(cards) {
    if (!cards || cards.length === 0) return HAND_TYPES.HIGH_CARD;

    // Agrupar cartas por rango y palo
    const rankCounts = {};
    const suitCounts = {};
    const ranks = [];

    cards.forEach(card => {
      rankCounts[card.rank] = (rankCounts[card.rank] || 0) + 1;
      suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
      ranks.push(this.getCardValue(card.rank));
    });

    const rankCountValues = Object.values(rankCounts).sort((a, b) => b - a);
    const isFlush = Object.values(suitCounts).some(count => count >= 5);
    const isStraight = this.isStraight(ranks);

    // Evaluar tipos de mano (de mayor a menor)
    if (isStraight && isFlush && this.isRoyalStraight(ranks)) {
      return HAND_TYPES.ROYAL_FLUSH;
    }
    
    if (isStraight && isFlush) {
      return HAND_TYPES.STRAIGHT_FLUSH;
    }
    
    if (rankCountValues[0] >= 4) {
      return HAND_TYPES.FOUR_OF_A_KIND;
    }
    
    if (rankCountValues[0] >= 3 && rankCountValues[1] >= 2) {
      return HAND_TYPES.FULL_HOUSE;
    }
    
    if (isFlush) {
      return HAND_TYPES.FLUSH;
    }
    
    if (isStraight) {
      return HAND_TYPES.STRAIGHT;
    }
    
    if (rankCountValues[0] >= 3) {
      return HAND_TYPES.THREE_OF_A_KIND;
    }
    
    if (rankCountValues[0] >= 2 && rankCountValues[1] >= 2) {
      return HAND_TYPES.TWO_PAIR;
    }
    
    if (rankCountValues[0] >= 2) {
      return HAND_TYPES.PAIR;
    }
    
    return HAND_TYPES.HIGH_CARD;
  }

  /**
   * Verifica si las cartas forman una escalera
   * @param {Array} ranks - Array de valores numéricos de cartas
   * @returns {Boolean}
   */
  isStraight(ranks) {
    if (ranks.length < 5) return false;

    const uniqueRanks = [...new Set(ranks)].sort((a, b) => a - b);
    
    // Verificar escalera normal
    for (let i = 0; i <= uniqueRanks.length - 5; i++) {
      let consecutive = true;
      for (let j = 1; j < 5; j++) {
        if (uniqueRanks[i + j] !== uniqueRanks[i] + j) {
          consecutive = false;
          break;
        }
      }
      if (consecutive) return true;
    }

    // Verificar escalera baja (A-2-3-4-5)
    if (uniqueRanks.includes(14) && uniqueRanks.includes(2) && 
        uniqueRanks.includes(3) && uniqueRanks.includes(4) && 
        uniqueRanks.includes(5)) {
      return true;
    }

    return false;
  }

  /**
   * Verifica si es escalera real (10-J-Q-K-A)
   * @param {Array} ranks - Array de valores numéricos de cartas
   * @returns {Boolean}
   */
  isRoyalStraight(ranks) {
    const royalRanks = [10, 11, 12, 13, 14];
    return royalRanks.every(rank => ranks.includes(rank));
  }

  /**
   * Obtiene el valor numérico de una carta
   * @param {String} rank - Rango de la carta
   * @returns {Number}
   */
  getCardValue(rank) {
    const values = {
      '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, '10': 10,
      'J': 11, 'Q': 12, 'K': 13, 'A': 14
    };
    return values[rank] || 0;
  }

  /**
   * Valida si una mano es jugable
   * @param {Array} cardKeys - Array de keys de cartas
   * @returns {Object} - {isValid, reason, maxCards}
   */
  validateHand(cardKeys) {
    const rules = this.configService.getGameRules();
    const maxCards = rules?.cardsPerHand || 5;

    if (!cardKeys || cardKeys.length === 0) {
      return { isValid: false, reason: 'Selecciona al menos una carta', maxCards };
    }

    if (cardKeys.length > maxCards) {
      return { isValid: false, reason: `Máximo ${maxCards} cartas por mano`, maxCards };
    }

    // Verificar que todas las cartas existan en el cache
    const missingCards = cardKeys.filter(key => !this.configService.getCard(key));
    if (missingCards.length > 0) {
      return { isValid: false, reason: 'Cartas inválidas seleccionadas', maxCards };
    }

    return { isValid: true, reason: null, maxCards };
  }

  /**
   * Simula el resultado de jugar una mano (para optimistic updates)
   * @param {Array} cardKeys - Cartas a jugar
   * @param {Object} currentState - Estado actual del jugador
   * @returns {Object} - Nuevo estado simulado
   */
  simulatePlayHand(cardKeys, currentState) {
    const validation = this.validateHand(cardKeys);
    if (!validation.isValid) {
      return { 
        ...currentState, 
        error: validation.reason 
      };
    }

    const scoreResult = this.calculateScore(cardKeys);
    
    return {
      ...currentState,
      currentChips: currentState.currentChips + scoreResult.totalScore,
      handsUsed: currentState.handsUsed + 1,
      lastPlayedScore: scoreResult,
      error: null
    };
  }

  /**
   * Simula el descarte de cartas
   * @param {Array} cardKeys - Cartas a descartar
   * @param {Object} currentState - Estado actual del jugador
   * @returns {Object} - Nuevo estado simulado
   */
  simulateDiscard(cardKeys, currentState) {
    if (!cardKeys || cardKeys.length === 0) {
      return { ...currentState, error: 'Selecciona cartas para descartar' };
    }

    const rules = this.configService.getGameRules();
    if (currentState.discardsUsed >= (currentState.maxDiscards || rules.initialDiscards)) {
      return { ...currentState, error: 'No tienes más descartes disponibles' };
    }

    return {
      ...currentState,
      discardsUsed: currentState.discardsUsed + 1,
      error: null
    };
  }

  /**
   * Verifica si el jugador ha alcanzado el objetivo de la ronda
   * @param {Number} currentChips - Chips actuales
   * @param {Number} targetScore - Objetivo de la ronda
   * @returns {Boolean}
   */
  hasReachedTarget(currentChips, targetScore) {
    return currentChips >= targetScore;
  }

  /**
   * Calcula estadísticas de la mano para mostrar al jugador
   * @param {Array} cardKeys - Cartas seleccionadas
   * @returns {Object} - Estadísticas detalladas
   */
  getHandStatistics(cardKeys) {
    const scoreResult = this.calculateScore(cardKeys);
    const validation = this.validateHand(cardKeys);

    return {
      ...scoreResult,
      ...validation,
      cardCount: cardKeys.length,
      timestamp: Date.now()
    };
  }
}

// Exportar una instancia singleton
export default new BalatroGameEngine();