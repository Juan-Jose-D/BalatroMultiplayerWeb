import React from 'react';
import './Card.css';

/**
 * Componente Card - Representa una carta individual
 */
const Card = ({ 
  card, 
  isSelected = false, 
  onClick, 
  isPlayable = true,
  showDetails = true 
}) => {
  if (!card) return null;

  const handleClick = () => {
    if (isPlayable && onClick) {
      onClick(card);
    }
  };

  const getSuitSymbol = (suit) => {
    const symbols = {
      HEARTS: '♥',
      DIAMONDS: '♦',
      CLUBS: '♣',
      SPADES: '♠'
    };
    return symbols[suit] || '?';
  };

  const getSuitColor = (suit) => {
    return suit === 'HEARTS' || suit === 'DIAMONDS' ? 'red' : 'black';
  };

  const cardKey = `${card.suit}_${card.rank}`;

  return (
    <div 
      className={`card ${isSelected ? 'selected' : ''} ${!isPlayable ? 'disabled' : ''}`}
      onClick={handleClick}
      data-card={cardKey}
    >
      <div className="card-content">
        <div className="card-rank-top">
          <span className={`rank ${getSuitColor(card.suit)}`}>{card.rank}</span>
          <span className={`suit ${getSuitColor(card.suit)}`}>
            {getSuitSymbol(card.suit)}
          </span>
        </div>
        
        <div className="card-center">
          <span className={`suit-large ${getSuitColor(card.suit)}`}>
            {getSuitSymbol(card.suit)}
          </span>
        </div>
        
        <div className="card-rank-bottom">
          <span className={`rank ${getSuitColor(card.suit)}`}>{card.rank}</span>
          <span className={`suit ${getSuitColor(card.suit)}`}>
            {getSuitSymbol(card.suit)}
          </span>
        </div>
        
        {showDetails && (
          <div className="card-stats">
            <div className="chip-value">
              {card.baseChips}
            </div>
            {card.baseMultiplier > 0 && (
              <div className="multiplier-value">
                +{card.baseMultiplier}
              </div>
            )}
          </div>
        )}
      </div>
      
      {isSelected && <div className="selection-overlay" />}
    </div>
  );
};

export default Card;