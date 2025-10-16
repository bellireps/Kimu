# Copiloto IA - OpenCut

El copiloto de IA es una funcionalidad experimental que permite controlar el editor de video mediante comandos en lenguaje natural.

## Características

- **Control del timeline**: Añadir, recortar, dividir y eliminar elementos
- **Navegación**: Mover el playhead a momentos específicos
- **Lenguaje natural**: Comandos en español e inglés
- **Ejecución automática**: Las acciones se ejecutan automáticamente

## Ejemplos de uso

### Añadir media al timeline
- "Añade este video al timeline"
- "Agrega el video example.mp4 en el segundo 5"
- "Pon el archivo de video desde el segundo 10"

### Recortar elementos
- "Recorta el video desde el segundo 3"
- "Recorta hasta el segundo 8"
- "Recorta el video desde 2 hasta 10 segundos"

### Dividir elementos
- "Divide el video en el segundo 5"
- "Corta el clip en 10 segundos"
- "Split at 7.5 seconds"

### Eliminar elementos
- "Elimina el video del timeline"
- "Borra el elemento seleccionado"
- "Delete the current clip"

### Navegar en el timeline
- "Ve al segundo 15"
- "Mueve el playhead a 30 segundos"
- "Go to 1:30"

## Configuración

### Variables de entorno

Para habilitar el copiloto con IA avanzada, añade la siguiente variable de entorno:

```bash
ANTHROPIC_API_KEY=sk-ant-...
```

Si no se configura, el copiloto funcionará con un sistema de fallback básico que procesa comandos simples.

### Obtener una API key de Anthropic

1. Ve a https://console.anthropic.com/
2. Crea una cuenta o inicia sesión
3. Ve a "API Keys" en el menú
4. Crea una nueva API key
5. Copia la key y añádela a tu archivo `.env.local`

## Arquitectura

### Componentes principales

1. **CopilotButton**: Botón flotante para abrir el panel
2. **CopilotPanel**: Interfaz de chat
3. **CopilotStore**: Zustand store para el estado
4. **API Route** (`/api/copilot`): Endpoint que se comunica con el LLM
5. **CopilotExecutor**: Ejecuta las acciones en el editor

### Flujo de ejecución

```
Usuario escribe comando
    ↓
CopilotPanel envía request a /api/copilot
    ↓
API llama a Anthropic Claude (o fallback)
    ↓
LLM devuelve acciones estructuradas (tool calls)
    ↓
CopilotExecutor ejecuta las acciones en los stores
    ↓
Editor se actualiza automáticamente
```

### Tools disponibles

El copiloto tiene acceso a las siguientes acciones:

- `add_media_to_timeline`: Añadir archivos multimedia
- `trim_timeline_element`: Recortar elementos
- `split_timeline_element`: Dividir elementos
- `delete_timeline_element`: Eliminar elementos
- `move_playhead`: Mover la línea de tiempo

## Limitaciones

- El copiloto no puede crear nuevos archivos multimedia
- No puede modificar propiedades de texto o efectos
- Requiere que haya archivos en el panel de media para añadirlos
- La precisión depende de la claridad del comando

## Mejoras futuras

- [ ] Soporte para comandos más complejos
- [ ] Historial de comandos
- [ ] Deshacer acciones del copiloto
- [ ] Transcripción de voz
- [ ] Acceso a más funcionalidades del editor
- [ ] Sugerencias proactivas
- [ ] Múltiples idiomas
- [ ] Modo de confirmación antes de ejecutar

## Solución de problemas

### El copiloto no responde
- Verifica que la API key esté configurada correctamente
- Revisa la consola del navegador para errores
- Asegúrate de que el proyecto esté cargado

### Las acciones no se ejecutan
- Verifica que haya archivos en el panel de media
- Asegúrate de que los comandos sean claros y específicos
- Revisa la consola para ver mensajes de error

### Errores de API
- Verifica que tu API key sea válida
- Comprueba que tengas créditos en tu cuenta de Anthropic
- El sistema fallará a modo básico si hay problemas con la API

## Contribuir

Si quieres mejorar el copiloto:

1. Añade nuevas tools en `copilot-executor.ts`
2. Define las herramientas en `/api/copilot/route.ts`
3. Actualiza los tipos en `types/copilot.ts`
4. Documenta los cambios aquí
