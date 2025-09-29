# 🎮 Balatro Multijugador - Frontend

Frontend React para el juego de cartas Balatro multijugador en tiempo real.

## 🏗️ Arquitectura

Este frontend implementa la arquitectura de **latencia mínima** descrita en la guía del backend:

### ⚡ Características Principales

- **Cache Local**: Cartas y reglas cacheadas para cálculos instantáneos
- **Optimistic Updates**: Feedback inmediato en la UI sin esperar el servidor
- **WebSocket**: Comunicación en tiempo real solo para eventos críticos
- **Reconciliación**: El servidor siempre tiene la última palabra

### 🎯 Flujo de Trabajo

1. **Inicialización**: Carga configuración del servidor y la cachea localmente
2. **Gameplay**: Toda la interacción es local (0ms de latencia)
3. **Sincronización**: Solo al final de ronda se comunica con el servidor
4. **Reconciliación**: Cualquier diferencia se resuelve a favor del servidor

## 🚀 Instalación y Uso

### Prerrequisitos

- Node.js 16+ 
- npm o yarn
- Servidor backend ejecutándose en `localhost:8080`

### Instalación

```bash
# Instalar dependencias
npm install

# Configurar variables de entorno (opcional)
cp .env.example .env
```

### Desarrollo

```bash
# Iniciar en modo desarrollo
npm start

# La aplicación se abrirá en http://localhost:3000
```

### Producción

```bash
# Crear build de producción
npm run build

# Servir archivos estáticos
npm install -g serve
serve -s build
```

## 🛠️ Configuración

### Variables de Entorno

Crea un archivo `.env` con:

```env
REACT_APP_API_URL=http://localhost:8080
REACT_APP_WS_URL=ws://localhost:8080/game
```

Para producción, cambia las URLs por tu servidor real.

## 📁 Estructura del Proyecto

```
src/
├── components/          # Componentes UI
│   ├── Card.js         # Componente de carta individual
│   ├── GameBoard.js    # Tablero principal del juego
│   └── ConnectionLobby.js # Lobby y conexión
├── services/           # Lógica de negocio
│   ├── GameConfigService.js    # Cache de configuración
│   ├── BalatroGameEngine.js    # Motor de juego local
│   ├── WebSocketManager.js     # Manejo de WebSocket
│   └── GameStateManager.js     # Estado global (Zustand)
├── constants/          # Constantes del juego
│   └── gameConstants.js
├── utils/             # Utilidades
├── hooks/             # Hooks personalizados
└── App.js             # Componente principal
```

## 🎮 Cómo Jugar

### 1. Conectar al Servidor
- La aplicación se conectará automáticamente al servidor
- Si no hay conexión, se mostrará un error con instrucciones

### 2. Unirse a una Sala
- Ingresa tu nombre de jugador
- Crea una nueva sala o únete a una existente con su ID
- Espera a que otros jugadores se unan

### 3. Marcar como Listo
- Todos los jugadores deben marcar como "Listo"
- El juego comenzará automáticamente

### 4. Jugar
- Selecciona cartas haciendo clic en ellas
- Usa "Jugar Mano" para jugar las cartas seleccionadas
- Usa "Descartar" para descartar cartas y obtener nuevas
- Alcanza el objetivo de chips para ganar la ronda

## 🔧 Desarrollo

### Servicios Principales

#### GameConfigService
- Maneja el cache local de cartas, tipos de manos y reglas
- Carga datos del servidor una sola vez al iniciar
- Proporciona acceso instantáneo a la configuración

#### BalatroGameEngine
- Calcula scores de manos instantáneamente usando el cache
- Valida jugadas sin latencia
- Simula resultados para optimistic updates

#### WebSocketManager
- Maneja conexión, reconexión y heartbeat
- Cola de mensajes para casos de desconexión
- Emite eventos a los componentes

#### GameStateManager (Zustand)
- Estado global de la aplicación
- Optimistic updates con reconciliación
- Hooks para componentes

### Debug Mode

En desarrollo, hay un panel de debug disponible:
- Botón "🐛 Debug" en la esquina superior derecha
- Muestra estado actual, logs, y controles de debug
- Permite limpiar cache y reiniciar

### Testing Local

Para probar localmente sin servidor:
1. El GameConfigService tiene datos por defecto
2. El WebSocket mostrará error de conexión pero el juego funcionará en modo local
3. Usa el panel de debug para simular diferentes estados

## 🎯 Próximas Características

- [ ] Implementar componente de Tienda
- [ ] Añadir animaciones de cartas con CSS/JS
- [ ] Integrar animaciones de Godot
- [ ] Mejoras de UI/UX
- [ ] Sistema de chat entre jugadores
- [ ] Historial de partidas
- [ ] Diferentes modos de juego

## 🐛 Troubleshooting

### Error de Conexión WebSocket
- Verifica que el servidor backend esté ejecutándose
- Revisa las URLs en el archivo `.env`
- Comprueba firewall/antivirus

### Cartas no se Cargan
- Limpia el cache del navegador
- Usa el botón "🗑️ Limpiar Cache" en debug mode
- Verifica que el endpoint `/api/game/config` responda

### Performance Issues
- El juego debe correr a 60fps sin lag
- Si hay problemas, revisa la consola del navegador
- Considera reducir animaciones CSS en dispositivos lentos

## 📚 Documentación Técnica

### Comunicación con Backend

El frontend se comunica con el backend principalmente a través de:

1. **HTTP REST** (una sola vez al iniciar):
   ```
   GET /api/game/config
   ```

2. **WebSocket** (eventos críticos):
   ```
   ws://localhost:8080/game
   ```

### Eventos WebSocket

**Enviados por Frontend:**
- `JOIN_ROOM` - Unirse a sala
- `PLAYER_READY` - Marcar como listo
- `END_ROUND` - Resultado de ronda
- `SHOP_PURCHASE` - Compras en tienda

**Recibidos del Backend:**
- `PLAYER_JOINED/LEFT` - Cambios de jugadores
- `ROUND_ENDED` - Reconciliación de estado
- `GAME_STATE` - Estado actual del juego

### Cache Local

Los datos se almacenan en `localStorage`:
- `balatro_cards` - Configuración de cartas
- `balatro_handTypes` - Tipos de manos y puntuación
- `balatro_rules` - Reglas del juego
- `balatro_config_version` - Timestamp de cache

## 🤝 Contribuir

1. Fork del repositorio
2. Crea una rama para tu feature: `git checkout -b feature/mi-feature`
3. Commit tus cambios: `git commit -am 'Añadir mi feature'`
4. Push a la rama: `git push origin feature/mi-feature`
5. Crea un Pull Request

## 📄 Licencia

Este proyecto está bajo la licencia MIT. Ver `LICENSE` para más detalles.

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
