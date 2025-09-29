import React from 'react';
import Card from './Card';
import { useGameStore, useCurrentScore } from '../services/GameStateManager';
import './GameBoard.css';

/**
 * Componente GameBoard - Tablero principal del juego
 */
const GameBoard = () => {
  const { 
    player, 
    game, 
    selectCard, 
    playHand, 
    discardCards,
    getGameStatistics 
  } = useGameStore();
  
  const currentScore = useCurrentScore();
  const stats = getGameStatistics();

  // Generar una mano temporal para demostración
  // En un juego real, esto vendría del estado del juego
  const generateTemporaryHand = () => {
    const suits = ['HEARTS', 'DIAMONDS', 'CLUBS', 'SPADES'];
    const ranks = ['A', 'K', 'Q', 'J', '10', '9', '8', '7'];
    const hand = [];
    
    for (let i = 0; i < 8; i++) {
      const suit = suits[i % suits.length];
      const rank = ranks[i % ranks.length];
      hand.push({
        suit,
        rank,
        baseChips: rank === 'A' ? 11 : rank === 'K' || rank === 'Q' || rank === 'J' ? 10 : parseInt(rank) || 10,
        baseMultiplier: 0
      });
    }
    
    return hand;
  };

  const currentHand = game.currentHand.length > 0 ? game.currentHand : generateTemporaryHand();

  const handleCardClick = (card) => {
    const cardKey = `${card.suit}_${card.rank}`;
    selectCard(cardKey);
  };

  const handlePlayHand = () => {
    if (game.selectedCards.size === 0) {
      alert('Selecciona al menos una carta');
      return;
    }
    playHand();
  };

  const handleDiscard = () => {
    if (game.selectedCards.size === 0) {
      alert('Selecciona cartas para descartar');
      return;
    }
    discardCards();
  };

  const isCardSelected = (card) => {
    const cardKey = `${card.suit}_${card.rank}`;
    return game.selectedCards.has(cardKey);
  };

  const canPlayMore = stats.handsRemaining > 0;
  const canDiscardMore = stats.discardsRemaining > 0;

  return (
    <div className="game-board">
      {/* Header con estadísticas */}
      <div className="game-header">
        <div className="player-stats">
          <div className="stat-item">
            <span className="stat-label">Chips:</span>
            <span className="stat-value">{player.currentChips}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Objetivo:</span>
            <span className="stat-value">{game.targetScore}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Dólares:</span>
            <span className="stat-value">${player.currentDollars}</span>
          </div>
        </div>
        
        <div className="round-info">
          <h2>Ronda {game.round}</h2>
          <div className="phase-indicator">{game.phase}</div>
        </div>
        
        <div className="actions-remaining">
          <div className="stat-item">
            <span className="stat-label">Manos:</span>
            <span className="stat-value">{stats.handsRemaining}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Descartes:</span>
            <span className="stat-value">{stats.discardsRemaining}</span>
          </div>
        </div>
      </div>

      {/* Área de score actual */}
      <div className="score-display">
        <div className="current-score">
          <div className="score-section">
            <span className="score-label">Tipo de Mano:</span>
            <span className="hand-type">{currentScore.handTypeName || 'Selecciona cartas'}</span>
          </div>
          <div className="score-section">
            <span className="score-label">Chips:</span>
            <span className="chips-value">{currentScore.chips}</span>
          </div>
          <div className="score-section">
            <span className="score-label">Multiplicador:</span>
            <span className="multiplier-value">x{currentScore.multiplier}</span>
          </div>
          <div className="score-section total">
            <span className="score-label">Score:</span>
            <span className="total-score">{currentScore.totalScore}</span>
          </div>
        </div>
      </div>

      {/* Mano actual */}
      <div className="hand-area">
        <h3>Tu Mano</h3>
        <div className="cards-container">
          {currentHand.map((card, index) => (
            <Card
              key={`${card.suit}_${card.rank}_${index}`}
              card={card}
              isSelected={isCardSelected(card)}
              onClick={handleCardClick}
              isPlayable={canPlayMore || canDiscardMore}
            />
          ))}
        </div>
      </div>

      {/* Controles del juego */}
      <div className="game-controls">
        <button 
          className="play-button" 
          onClick={handlePlayHand}
          disabled={!canPlayMore || game.selectedCards.size === 0}
        >
          Jugar Mano ({game.selectedCards.size} cartas)
        </button>
        
        <button 
          className="discard-button" 
          onClick={handleDiscard}
          disabled={!canDiscardMore || game.selectedCards.size === 0}
        >
          Descartar ({game.selectedCards.size} cartas)
        </button>
      </div>

      {/* Última jugada */}
      {game.lastPlayedScore && (
        <div className="last-played">
          <h4>Última Jugada:</h4>
          <div className="last-play-info">
            <span>{game.lastPlayedScore.handTypeName}</span>
            <span>+{game.lastPlayedScore.totalScore} chips</span>
          </div>
        </div>
      )}

      {/* Progreso hacia el objetivo */}
      <div className="progress-bar">
        <div className="progress-label">
          Progreso: {player.currentChips} / {game.targetScore}
        </div>
        <div className="progress-track">
          <div 
            className="progress-fill"
            style={{ width: `${Math.min(100, (player.currentChips / game.targetScore) * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
};

export default GameBoard;