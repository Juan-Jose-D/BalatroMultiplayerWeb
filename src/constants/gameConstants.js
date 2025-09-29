// Palos de cartas
export const SUITS = {
  HEARTS: 'HEARTS',
  DIAMONDS: 'DIAMONDS',
  CLUBS: 'CLUBS',
  SPADES: 'SPADES'
};

// Rangos de cartas
export const RANKS = {
  TWO: '2',
  THREE: '3',
  FOUR: '4',
  FIVE: '5',
  SIX: '6',
  SEVEN: '7',
  EIGHT: '8',
  NINE: '9',
  TEN: '10',
  JACK: 'J',
  QUEEN: 'Q',
  KING: 'K',
  ACE: 'A'
};

// Tipos de manos
export const HAND_TYPES = {
  HIGH_CARD: 'HIGH_CARD',
  PAIR: 'PAIR',
  TWO_PAIR: 'TWO_PAIR',
  THREE_OF_A_KIND: 'THREE_OF_A_KIND',
  STRAIGHT: 'STRAIGHT',
  FLUSH: 'FLUSH',
  FULL_HOUSE: 'FULL_HOUSE',
  FOUR_OF_A_KIND: 'FOUR_OF_A_KIND',
  STRAIGHT_FLUSH: 'STRAIGHT_FLUSH',
  ROYAL_FLUSH: 'ROYAL_FLUSH'
};

// Fases del juego
export const GAME_PHASES = {
  LOBBY: 'LOBBY',
  PLAYING: 'PLAYING',
  SHOP: 'SHOP',
  GAME_OVER: 'GAME_OVER'
};

// Eventos WebSocket
export const WS_EVENTS = {
  // Enviados por el frontend
  JOIN_ROOM: 'JOIN_ROOM',
  LEAVE_ROOM: 'LEAVE_ROOM',
  PLAYER_READY: 'PLAYER_READY',
  END_ROUND: 'END_ROUND',
  SHOP_PURCHASE: 'SHOP_PURCHASE',
  GAME_STATE_REQUEST: 'GAME_STATE_REQUEST',
  
  // Enviados por el backend
  CONNECTION_ESTABLISHED: 'CONNECTION_ESTABLISHED',
  PLAYER_JOINED: 'PLAYER_JOINED',
  PLAYER_LEFT: 'PLAYER_LEFT',
  PLAYER_READY_RESPONSE: 'PLAYER_READY',
  ROUND_ENDED: 'ROUND_ENDED',
  PURCHASE_RESULT: 'PURCHASE_RESULT',
  GAME_STATE: 'GAME_STATE'
};

// Cache keys
export const CACHE_KEYS = {
  BALATRO_CARDS: 'balatro_cards',
  BALATRO_HAND_TYPES: 'balatro_handTypes',
  BALATRO_RULES: 'balatro_rules',
  BALATRO_CONFIG_VERSION: 'balatro_config_version'
};