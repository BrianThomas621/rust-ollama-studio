# Ollama Web Client - Project Requirements Document

## Project Overview

Create a web-based application that provides an intuitive interface for interacting with a local Ollama installation. The application will allow users to select models, configure parameters, and engage in conversations through a modern web interface.

## Technology Stack

### Backend (Rust)
- **Framework**: Axum web framework
- **Async Runtime**: Tokio
- **HTTP Client**: Reqwest for Ollama API communication
- **Serialization**: Serde for JSON handling
- **Middleware**: Tower for CORS, logging, and other middleware
- **Error Handling**: anyhow for error management

### Frontend
- **Core**: HTML5, CSS3, vanilla JavaScript (or modern framework like React/Svelte)
- **Styling**: Modern CSS with flexbox/grid, possibly Tailwind CSS
- **Real-time Updates**: Server-Sent Events (SSE) for streaming responses
- **HTTP Client**: Fetch API for backend communication

## Project Structure

```
ollama-web-client/
├── Cargo.toml
├── src/
│   ├── main.rs
│   ├── lib.rs
│   ├── handlers/
│   │   ├── mod.rs
│   │   ├── models.rs
│   │   ├── chat.rs
│   │   └── static_files.rs
│   ├── ollama/
│   │   ├── mod.rs
│   │   ├── client.rs
│   │   └── types.rs
│   ├── config.rs
│   └── error.rs
├── static/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   └── assets/
└── README.md
```

## Core Requirements

### 1. Ollama Integration
- **Model Discovery**: List all locally available Ollama models via `/api/tags`
- **Chat Interface**: Support both `/api/chat` and `/api/generate` endpoints
- **Parameter Configuration**: Support for:
  - temperature (0.0 - 2.0)
  - top_k (1 - 100)
  - top_p (0.0 - 1.0)
  - num_predict (max tokens)
  - repeat_penalty (0.0 - 2.0)
  - seed (optional)
  - system prompt customization

### 2. Web Interface Features
- **Model Selection**: Dropdown to select from available models
- **Chat Interface**: 
  - Message input field with send button
  - Chat history display with user/assistant distinction
  - Loading indicators during response generation
  - Clear chat functionality
- **Parameter Controls**:
  - Sliders/inputs for numerical parameters
  - Text area for system prompt
  - Reset to defaults button
  - Parameter presets (Creative, Balanced, Precise)
- **Responsive Design**: Works on desktop and mobile devices

### 3. Real-time Features
- **Streaming Responses**: Display tokens as they're generated
- **WebSocket or SSE**: For real-time communication
- **Progress Indicators**: Show generation progress
- **Cancellation**: Ability to stop generation mid-stream

## Implementation Steps (Development Phases)

### Step 1: Basic Axum Server Setup
**Objective**: Create foundational web server

**Requirements**:
- Set up Axum server on port 3000
- Implement basic routing structure
- Create "Hello World" endpoint at `/`
- Add CORS middleware for frontend integration
- Include basic error handling and logging

**Dependencies needed**:
```toml
axum = "0.8.4"
tokio = { version = "1.47", features = ["full"] }
tower = "0.5.2"
tower-http = { version = "0.6".6, features = ["fs", "cors"] }
tracing = "0.1.41"
tracing-subscriber = "0.3.19"
```

### Step 2: Ollama Client Module
**Objective**: Create HTTP client for Ollama API communication

**Requirements**:
- Implement `OllamaClient` struct with reqwest
- Create data structures for Ollama API requests/responses
- Implement `/api/tags` endpoint to list models
- Add proper error handling for network failures
- Create test endpoint `/api/models` that returns available models
- Handle Ollama connection errors gracefully

**Key functions**:
```rust
pub struct OllamaClient {
    base_url: String,
    client: reqwest::Client,
}

impl OllamaClient {
    pub async fn list_models(&self) -> Result<Vec<Model>, OllamaError>
    pub async fn generate(&self, request: GenerateRequest) -> Result<GenerateResponse, OllamaError>
}
```

### Step 3: Simple Frontend Implementation
**Objective**: Create basic web interface

**Requirements**:
- Static HTML file served by Axum
- Model selection dropdown populated via API call
- Basic styling with modern CSS
- JavaScript to fetch and display available models
- Simple form for user input
- Display area for responses
- Error handling for API failures

**Files to create**:
- `static/index.html`: Main HTML structure
- `static/style.css`: Styling and responsive design
- `static/script.js`: Frontend logic and API communication

**Frontend features**:
- Responsive layout with header, main content, and sidebar
- Model selection dropdown
- Chat message display area
- Input field with send button
- Basic loading states

### Step 4: Basic Chat Functionality
**Objective**: Implement core chat features

**Requirements**:
- Chat endpoint: `POST /api/chat`
- Handle chat requests with selected model
- Store conversation context for multi-turn conversations
- Display chat history with proper formatting
- Implement basic parameter passing (temperature, top_k, top_p)
- Error handling for invalid models or API failures
- Clear chat history functionality

**API Endpoints**:
```
POST /api/chat
{
  "model": "llama2",
  "messages": [{"role": "user", "content": "Hello"}],
  "parameters": {
    "temperature": 0.7,
    "top_k": 40,
    "top_p": 0.9
  }
}
```

### Step 5: Parameter Controls Implementation
**Objective**: Add comprehensive parameter configuration

**Requirements**:
- Parameter control panel in sidebar
- Sliders for numerical parameters with real-time value display
- Text area for system prompt configuration
- Parameter presets dropdown:
  - Creative: temp=1.2, top_k=40, top_p=0.9
  - Balanced: temp=0.7, top_k=40, top_p=0.95
  - Precise: temp=0.1, top_k=10, top_p=0.8
- Save/load custom parameter sets
- Reset to defaults functionality
- Parameter validation on both frontend and backend

**Parameter Controls**:
- Temperature: 0.0 - 2.0 (slider + input)
- Top-K: 1 - 100 (slider + input)
- Top-P: 0.0 - 1.0 (slider + input)
- Max Tokens: 1 - 4096 (input field)
- System Prompt: (textarea)

### Step 6: Streaming and Enhanced UI
**Objective**: Add real-time streaming and polish the interface

**Requirements**:
- Implement Server-Sent Events (SSE) for streaming responses
- Real-time token display as model generates response
- Enhanced UI with smooth animations and transitions
- Message timestamps and character/token counts
- Copy message functionality
- Export chat history (JSON/Markdown)
- Keyboard shortcuts (Enter to send, Ctrl+K to clear)
- Auto-scroll to latest messages
- Connection status indicator
- Rate limiting and request queuing

**Advanced Features**:
- Message editing and regeneration
- Multiple conversation tabs
- Dark/light theme toggle
- Model information display (size, parameters, etc.)
- Performance metrics (tokens/second, response time)

## Technical Specifications

### Error Handling
- Comprehensive error types for different failure scenarios
- Graceful degradation when Ollama is unavailable
- User-friendly error messages in the UI
- Proper HTTP status codes and error responses

### Security Considerations
- CORS configuration for localhost development
- Input validation and sanitization
- Rate limiting on API endpoints
- No authentication required (local-only application)

### Performance Requirements
- Response time < 100ms for model listing
- Streaming latency < 50ms for token display
- Support for concurrent chat sessions
- Efficient memory management for chat history

### Configuration
- Configurable Ollama base URL (default: http://localhost:11434)
- Configurable server port (default: 3000)
- Environment variable support
- Configuration file support (optional)

## Testing Requirements

### Unit Tests
- Ollama client functionality
- Parameter validation
- Error handling scenarios
- API endpoint responses

### Integration Tests
- Full request/response cycle
- Streaming functionality
- Frontend-backend integration

### Manual Testing Checklist
- [ ] Model selection works correctly
- [ ] Chat functionality with various models
- [ ] Parameter changes affect responses
- [ ] Streaming displays correctly
- [ ] Error handling works properly
- [ ] UI is responsive on different screen sizes
- [ ] All buttons and controls function properly

## Deployment and Documentation

### Documentation Requirements
- README.md with setup instructions
- API documentation for endpoints
- Architecture overview
- Troubleshooting guide
- Contributing guidelines

### Build and Deployment
- Cargo build configuration for release
- Static file embedding for single binary distribution
- Cross-platform compatibility (Windows, macOS, Linux)
- Docker containerization (optional)

## Success Criteria

1. **Functional**: All core features work reliably
2. **User Experience**: Intuitive and responsive interface
3. **Performance**: Fast response times and smooth streaming
4. **Reliability**: Proper error handling and graceful failures
5. **Code Quality**: Well-structured, documented, and maintainable Rust code
6. **Documentation**: Clear setup and usage instructions

## Future Enhancement Ideas

- Model management (download, delete models)
- Chat history persistence with SQLite
- Plugin system for custom model providers
- Advanced prompt templates and management
- Model comparison interface
- Performance benchmarking tools
- REST API for external integrations

---

This document serves as a comprehensive guide for implementing the Ollama Web Client. Each development step builds upon the previous one, ensuring a systematic approach to building a robust and user-friendly application.