use axum::{
    response::{Html, IntoResponse},
    routing::{get, post},
    Router,
};
use std::{net::SocketAddr, sync::Arc};
use tower_http::cors::{Any, CorsLayer};
use tracing::info;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use rust_ollama_studio::{
    config::Config,
    handlers::{self, models, chat, static_files},
    ollama::OllamaClient,
};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    // Initialize tracing
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "rust_ollama_studio=debug,tower_http=debug".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    // Load configuration
    let config = Config::from_env();
    info!("Starting Ollama Web Client on port {}", config.server_port);
    info!("Ollama base URL: {}", config.ollama_base_url);

    // Create Ollama client
    let ollama_client = Arc::new(OllamaClient::new(config.ollama_base_url.clone()));
    
    // Test Ollama connection on startup
    match ollama_client.health_check().await {
        Ok(_) => info!("✅ Ollama connection verified"),
        Err(e) => {
            tracing::warn!("⚠️  Ollama not available at startup: {}", e);
            tracing::warn!("   Server will continue, but model operations may fail until Ollama is available");
        }
    }

    // Build the application with routes
    let app = create_app(ollama_client);

    // Create socket address
    let addr = SocketAddr::from(([127, 0, 0, 1], config.server_port));
    info!("Server listening on {}", addr);

    // Create the listener
    let listener = tokio::net::TcpListener::bind(addr).await?;
    
    // Start the server
    axum::serve(listener, app).await?;

    Ok(())
}

fn create_app(ollama_client: Arc<OllamaClient>) -> Router {
    // Create CORS layer
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    // Build the application router
    Router::new()
        // Root endpoint
        .route("/", get(handlers::root))
        
        // Health check endpoint
        .route("/health", get(handlers::health))
        
        // API routes
        .route("/api/models", get(models::list_models))
        .route("/api/models/{model_name}", get(models::get_model_info))
        .route("/api/chat", post(chat::chat))
        .route("/api/chat/stream", post(chat::chat_stream))
        .route("/api/chat/health", get(chat::chat_health))
        
        // Static file serving - serve the main app at /app and static files
        .route("/app", get(serve_app))
        .nest_service("/static", static_files::static_files_service())
        
        // Apply middleware
        .layer(cors)
        
        // Add shared state
        .with_state(ollama_client)
}

/// Serve the main application HTML file
async fn serve_app() -> impl IntoResponse {
    match tokio::fs::read_to_string("static/index.html").await {
        Ok(content) => Html(content).into_response(),
        Err(_) => {
            let fallback = r#"
<!DOCTYPE html>
<html>
<head><title>Ollama Web Client</title></head>
<body>
    <h1>Ollama Web Client</h1>
    <p>Frontend files not found. Please ensure static/index.html exists.</p>
    <p><a href="/api/models">API Models</a> | <a href="/health">Health</a></p>
</body>
</html>"#;
            Html(fallback).into_response()
        }
    }
}
