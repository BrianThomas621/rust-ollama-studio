# Ollama Web Client

A modern, feature-rich web-based interface for interacting with local Ollama installations. Built with Rust (Axum) backend and enhanced JavaScript frontend.

## ✨ Features

- 🤖 **Model Management** - Automatic discovery and selection of Ollama models
- 💬 **Real-time Streaming Chat** - Live token streaming with Server-Sent Events  
- 🎛️ **Advanced Parameter Controls** - Temperature, Top-P, Top-K, repeat penalty with presets
- 📊 **Performance Metrics** - Real-time tokens/sec, response time, and usage tracking
- 🎨 **Dark/Light Themes** - Complete theme switching system
- ⌨️ **Keyboard Shortcuts** - Power user features (Ctrl+K, Ctrl+D, Ctrl+S, etc.)
- 💾 **Conversation Management** - Save, load, and export chat history
- ✏️ **Message Editing** - Edit and regenerate messages
- 📱 **Responsive Design** - Works perfectly on desktop and mobile
- 🔄 **Auto-scroll & Animations** - Smooth user experience
- ⚡ **Large Model Support** - Optimized timeouts for 20B+ parameter models
- 🔧 **Robust Error Handling** - Detailed debugging and graceful error recovery
- 🌐 **Multiple Access Routes** - `/app` and `/static/` endpoints for flexibility
- 📡 **CORS Enabled** - Full cross-origin resource sharing support

## 🦀 Perfect for Learning Rust

### Why This Project is Ideal for Rust Beginners

This project serves as an excellent **real-world introduction to Rust** because it demonstrates practical patterns and concepts that every Rust developer should know, while building something genuinely useful.

### 🎯 Core Rust Concepts You'll Learn

**1. Modern Web Development with Axum**
```rust
// Clean, type-safe routing
Router::new()
    .route("/api/chat", post(chat::chat))
    .route("/api/models", get(models::list_models))
    .with_state(ollama_client)
```

**2. Async/Await and Tokio Ecosystem**
```rust
// Real async programming with proper error handling
pub async fn chat(
    State(ollama_client): State<Arc<OllamaClient>>,
    Json(payload): Json<ChatRequestPayload>,
) -> Result<Json<Value>> {
    // Async operations with proper error propagation
}
```

**3. Advanced Error Handling**
```rust
// Custom error types with From implementations
#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("Ollama connection failed: {0}")]
    OllamaConnection(String),
    
    #[error("Bad request: {0}")]
    BadRequest(String),
}
```

**4. Memory Safety and Ownership**
- **Arc<T>** for shared ownership across async tasks
- **Borrowing** patterns in HTTP handlers
- **Lifetimes** in configuration and client structs
- **Move semantics** in async closures and streams

**5. Serialization/Deserialization with Serde**
```rust
#[derive(Debug, Deserialize)]
pub struct ChatRequestPayload {
    pub model: String,
    pub messages: Vec<ChatMessagePayload>,
    pub parameters: Option<ChatParameters>,
}
```

**6. Streaming and Real-time Communication**
```rust
// Server-Sent Events with async streams
pub async fn chat_stream(
    // ...
) -> Result<Sse<impl Stream<Item = Result<Event, axum::Error>>>> {
    let stream = ollama_client.chat_stream(chat_request).await?;
    // Transform stream types safely
}
```

### 🏗️ Project Structure Benefits for Learning

**Clean Architecture:**
- **Separation of Concerns**: Handlers, clients, types in different modules
- **Configuration Management**: Environment-based config with defaults
- **Error Propagation**: Consistent error handling throughout the stack

**Real-world Patterns:**
- **HTTP Client**: Using `reqwest` with proper timeout handling
- **JSON Processing**: Handling complex nested JSON responses
- **State Management**: Shared application state with `Arc<T>`
- **Middleware**: CORS, logging, and error handling layers

**Testing-Friendly Design:**
- **Dependency Injection**: Easy to mock Ollama client for tests
- **Modular Functions**: Each handler can be tested independently
- **Clear Interfaces**: Well-defined request/response types

### 📚 Learning Path Recommendations

**1. Start with the Basics (src/main.rs)**
- Understand the application setup and server initialization
- See how Axum routing works
- Learn about tokio's async runtime

**2. Explore Type Safety (src/ollama/types.rs)**
- Study how Rust's type system prevents runtime errors
- Learn about Option<T> and Result<T, E> patterns
- Understand serialize/deserialize with Serde

**3. Dive into Async Programming (src/ollama/client.rs)**
- Real HTTP client implementation with error handling
- Stream processing for real-time responses
- Timeout and connection management

**4. Master Error Handling (src/error.rs)**
- Custom error types with thiserror
- Error conversion and propagation
- Graceful failure handling

**5. Study Web Handlers (src/handlers/)**
- HTTP request/response patterns
- JSON processing and validation
- State extraction and dependency injection

### 🎓 Skills You'll Develop

| Skill Area | What You'll Learn | Real-world Application |
|------------|-------------------|------------------------|
| **Memory Management** | Ownership, borrowing, lifetimes | Building safe, fast applications |
| **Async Programming** | Tokio, futures, streams | Scalable web services |
| **Error Handling** | Result types, custom errors | Robust production code |
| **HTTP/Web** | Axum framework, REST APIs | Modern web development |
| **JSON/Serialization** | Serde, type-safe parsing | API integration |
| **Project Structure** | Modules, crates, dependencies | Large-scale development |

### 💡 Why This Project vs. Tutorials

**Real Complexity:** Unlike toy examples, this handles actual challenges:
- Network timeouts and connection failures
- Large data processing (multi-gigabyte models)
- Real-time streaming responses
- Browser compatibility and CORS

**Production Patterns:** You'll see patterns used in real applications:
- Configuration management with environment variables
- Comprehensive logging and debugging
- Graceful error recovery
- Performance monitoring

**Modern Rust:** Uses current best practices:
- Latest async/await patterns
- Modern HTTP framework (Axum)
- Type-safe JSON handling
- Modular architecture

### 🚀 Getting Started as a Rust Learner

1. **Clone and Run**: Get it working first to see the end goal
2. **Read the Code**: Start with `main.rs` and follow the flow
3. **Make Small Changes**: Try modifying response messages or adding logs
4. **Add Features**: Implement new endpoints or parameter validation
5. **Refactor**: Try different approaches to the same problems

This project bridges the gap between "Hello World" and production Rust, giving you practical experience with the tools and patterns you'll use in real Rust development!

## 🚀 Quick Start

### Prerequisites

- **Rust 1.70+** installed ([rustup.rs](https://rustup.rs/))
- **Ollama** running locally at `http://localhost:11434` 
  - Download from [ollama.ai](https://ollama.ai/)
  - Pull at least one model: `ollama pull llama3.2:latest`

### Installation & Running

```bash
# Clone the repository
git clone <your-repo-url>
cd rust-ollama-studio

# Start the server
cargo run

# You should see:
# "✅ Ollama connection verified"
# "Server listening on 127.0.0.1:3000"
```

### Access the Application

**Primary (Recommended):**
- Open http://localhost:3000/app

**Alternative:**  
- Open http://localhost:3000/static/index.html

The interface should load your available models automatically. If you see "Failed to load models", check the troubleshooting section below.
## 🎯 Usage

### Prerequisites Setup

1. **Install and Start Ollama:**
   ```bash
   # Download Ollama from https://ollama.ai/
   # After installation, pull some models:
   ollama pull llama3.2:latest        # Small, fast model (2GB)
   ollama pull gpt-oss:20b           # Large, high-quality model (13GB)
   ollama pull deepseek-r1:latest    # Alternative model
   
   # Verify Ollama is running:
   ollama list
   ```

2. **Start the Rust Server:**
   ```bash
   cargo run
   # Server will start on http://localhost:3000
   # Look for: "✅ Ollama connection verified"
   ```

### Accessing the Web Interface

**Primary Method (Recommended):**
- Open http://localhost:3000/app in your browser

**Alternative Method:**
- Open http://localhost:3000/static/index.html

**Root Endpoint:**
- http://localhost:3000/ (basic handler)

### Using the Chat Interface

1. **Model Selection:**
   - The interface will automatically load available models
   - Select a model from the dropdown (starts with fastest models)
   - **Note:** Large models (20B+) may take 2-5 minutes for first response

2. **Parameter Configuration:**
   - **Temperature** (0.1-2.0): Controls creativity vs consistency
   - **Top-P** (0.1-1.0): Nucleus sampling threshold  
   - **Top-K** (1-100): Limits vocabulary selection
   - **Use presets** for quick configuration:
     - **Precise**: Factual, consistent responses
     - **Balanced**: Good general-purpose setting
     - **Creative**: More varied, creative outputs

3. **Chatting:**
   - Type your message and press **Enter** or click **Send**
   - Messages stream in real-time as they're generated
   - View performance metrics (tokens/sec, response time)
   - **Large models warning:** First requests may timeout - this is normal

4. **Advanced Features:**
   - **Edit messages**: Click edit icon to modify and regenerate
   - **Copy responses**: Click copy icon for any message
   - **Clear chat**: Remove all messages from current conversation
   - **Export conversations**: Save as Markdown or JSON
   - **Theme toggle**: Switch between light and dark modes

### Keyboard Shortcuts

- `Ctrl+K` - Clear current chat
- `Ctrl+D` - Toggle dark/light theme
- `Ctrl+S` - Export conversation
- `Enter` - Send message
- `Shift+Enter` - New line in message
- `Escape` - Cancel current request

### Troubleshooting

**"Failed to load models" Error:**
1. Verify Ollama is running: `ollama list`
2. Check server logs for connection errors
3. Try refreshing the page (Ctrl+F5)
4. Use browser Developer Tools (F12) to check console errors

**Timeout Errors with Large Models:**
- First requests to large models (20B+) can take 2-5 minutes
- This is normal as the model loads into memory
- Subsequent requests will be much faster
- Consider using smaller models for testing (e.g., `llama3.2:latest`)

**Connection Issues:**
- Ensure Ollama is running on default port 11434
- Check firewall settings if using remote Ollama
- Verify no other services are using port 3000

**Performance Optimization:**
- Use smaller models for faster responses during development
- Large models provide better quality but require more time and memory
- Monitor the performance metrics displayed in the interface

### API Testing

**Test the API directly:**
```bash
# Test server health
curl http://localhost:3000/health

# Test models endpoint  
curl http://localhost:3000/api/models

# Test chat (adjust timeout for large models)
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "model": "llama3.2:latest",
    "messages": [{"role": "user", "content": "Hello!"}],
    "parameters": {"temperature": 0.7}
  }' \
  --max-time 300
```

**PowerShell Testing:**
```powershell
# Test with increased timeout for large models
$body = @{
    model = "gpt-oss:20b"
    messages = @(@{role = "user"; content = "Test message"})
    parameters = @{temperature = 0.7}
} | ConvertTo-Json -Depth 3

Invoke-RestMethod -Uri "http://localhost:3000/api/chat" -Method Post -ContentType "application/json" -Body $body -TimeoutSec 300
```

### API Endpoints

**Core Endpoints:**
- `GET /` - Application home page  
- `GET /app` - Main application interface (recommended)
- `GET /health` - Server health check
- `GET /api/models` - List available Ollama models
- `POST /api/chat` - Send chat messages (non-streaming)
- `POST /api/chat/stream` - Server-Sent Events streaming
- `GET /api/chat/health` - Chat system health
- `GET /api/models/{model_name}` - Get specific model information

**Static Assets:**
- `GET /static/*` - Frontend assets (HTML, CSS, JS)
- `GET /static/index.html` - Alternative access to main interface

**Response Formats:**

*Models API Response:*
```json
{
  "models": [
    {
      "name": "gpt-oss:20b",
      "size": 13780173724,
      "size_gb": "12.83", 
      "modified_at": "2025-08-20T12:11:38Z",
      "details": {
        "parameter_size": "20.9B",
        "quantization_level": "MXFP4"
      }
    }
  ],
  "count": 5,
  "status": "connected"
}
```

*Chat API Response:*
```json
{
  "success": true,
  "response": {
    "message": {
      "role": "assistant", 
      "content": "Generated response text..."
    },
    "model": "gpt-oss:20b",
    "tokens_per_second": 9.23,
    "eval_count": 1481,
    "total_duration": 175124982800
  },
  "status": "completed"
}
```

## ⚙️ Configuration

### Environment Variables

```bash
SERVER_PORT=3000                    # Server port (default: 3000)
OLLAMA_BASE_URL=http://localhost:11434  # Ollama API URL
```

### Parameter Presets

The application includes three built-in parameter presets:

- **Balanced** (default) - `temp: 0.7, top-p: 0.9, top-k: 40`
- **Creative** - `temp: 1.2, top-p: 0.95, top-k: 60`  
- **Precise** - `temp: 0.1, top-p: 0.8, top-k: 10`

## 🏗️ Architecture

```
├── src/
│   ├── main.rs              # Application entry point & server setup
│   ├── lib.rs               # Library exports
│   ├── config.rs            # Configuration management
│   ├── error.rs             # Comprehensive error handling
│   ├── handlers/            # HTTP request handlers
│   │   ├── mod.rs          # Handler module exports
│   │   ├── models.rs       # Model discovery & management
│   │   ├── chat.rs         # Chat & streaming endpoints
│   │   └── static_files.rs # Static file serving
│   └── ollama/             # Ollama client integration
│       ├── mod.rs          # Module exports
│       ├── client.rs       # HTTP client with streaming support
│       └── types.rs        # API type definitions
├── static/                  # Frontend assets
│   ├── index.html          # Main application interface
│   ├── style.css           # Complete styling with themes
│   ├── script.js           # Advanced JavaScript client
│   └── assets/             # Additional assets
└── Cargo.toml              # Rust dependencies & metadata
```

## 🛠️ Development

### Building

```bash
# Development build
cargo build

# Release build (optimized)
cargo build --release

# Run tests
cargo test

# Check code quality
cargo clippy
```

### Key Dependencies

- **Backend**: `axum`, `tokio`, `reqwest`, `serde`, `tower-http`
- **Streaming**: `async-stream`, `futures-util`, `tokio-stream`
- **Frontend**: Vanilla JavaScript with modern APIs

## 📚 API Reference

### Chat API Examples

**cURL (with timeout for large models):**
```bash
curl -X POST http://localhost:3000/api/chat \
  -H "Content-Type: application/json" \
  -d '{
    "model": "gpt-oss:20b",
    "messages": [{"role": "user", "content": "Hello!"}],
    "parameters": {
      "temperature": 0.7,
      "top_p": 0.9,
      "top_k": 40
    }
  }' \
  --max-time 300
```

**PowerShell (recommended for Windows):**
```powershell
$body = @{
    model = "gpt-oss:20b"
    messages = @(
        @{
            role = "user"
            content = "What is a Large Language Model?"
        }
    )
    parameters = @{
        temperature = 0.7
        top_p = 0.9
        top_k = 40
    }
} | ConvertTo-Json -Depth 3

Invoke-RestMethod -Uri "http://localhost:3000/api/chat" -Method Post -ContentType "application/json" -Body $body -TimeoutSec 300
```

**Streaming Chat (JavaScript):**
```javascript
const eventSource = new EventSource('/api/chat/stream');
eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log(data.content);
};
```

**Health Check:**
```bash
curl http://localhost:3000/health
# Returns: {"message":"Ollama Web Client is running","status":"ok","version":"0.1.0"}
```
};
```

## 🎛️ Features Overview

### Advanced Chat Features
- ✅ Real-time streaming responses
- ✅ Message editing and regeneration  
- ✅ Copy messages to clipboard
- ✅ Conversation export (Markdown/JSON)
- ✅ Performance metrics tracking

### UI/UX Features
- ✅ Dark/Light theme toggle
- ✅ Responsive mobile design
- ✅ Smooth animations and transitions
- ✅ Auto-scroll to new messages
- ✅ Connection status monitoring

### Developer Features
- ✅ Comprehensive error handling
- ✅ Request queuing and rate limiting
- ✅ Health monitoring endpoints
- ✅ Clean, maintainable code structure

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Ollama](https://ollama.ai/) for the amazing local LLM platform
- [Axum](https://github.com/tokio-rs/axum) for the excellent web framework
- The Rust community for fantastic ecosystem and tooling
