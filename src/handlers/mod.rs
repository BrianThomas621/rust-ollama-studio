pub mod models;
pub mod chat;
pub mod static_files;

use axum::{response::Json, http::StatusCode};
use serde_json::{json, Value};

/// Health check endpoint
pub async fn health() -> Result<Json<Value>, StatusCode> {
    Ok(Json(json!({
        "status": "ok",
        "message": "Ollama Web Client is running",
        "version": env!("CARGO_PKG_VERSION")
    })))
}

/// Root endpoint with welcome message
pub async fn root() -> Result<Json<Value>, StatusCode> {
    Ok(Json(json!({
        "message": "Welcome to Ollama Web Client",
        "version": env!("CARGO_PKG_VERSION"),
        "endpoints": {
            "health": "/health",
            "models": "/api/models",
            "chat": "/api/chat"
        }
    })))
}
