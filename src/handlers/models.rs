use axum::{
    extract::State,
    response::Json,
};
use serde_json::{json, Value};
use std::sync::Arc;
use tracing::{debug, info, warn};

use crate::{
    error::Result,
    ollama::OllamaClient,
};

/// List all available Ollama models
pub async fn list_models(State(ollama_client): State<Arc<OllamaClient>>) -> Result<Json<Value>> {
    debug!("Received request to list models");

    // First check if Ollama is reachable
    match ollama_client.health_check().await {
        Ok(_) => {
            info!("Ollama connection verified");
        }
        Err(e) => {
            warn!("Ollama health check failed: {}", e);
            return Ok(Json(json!({
                "models": [],
                "error": format!("Ollama service unavailable: {}", e),
                "status": "disconnected"
            })));
        }
    }

    // Fetch models from Ollama
    match ollama_client.list_models().await {
        Ok(models) => {
            info!("Successfully retrieved {} models from Ollama", models.len());
            
            // Transform models for frontend consumption
            let model_list: Vec<Value> = models
                .into_iter()
                .map(|model| {
                    json!({
                        "name": model.name,
                        "modified_at": model.modified_at,
                        "size": model.size,
                        "size_gb": format!("{:.2}", model.size as f64 / (1024.0 * 1024.0 * 1024.0)),
                        "digest": model.digest,
                        "details": model.details
                    })
                })
                .collect();

            Ok(Json(json!({
                "models": model_list,
                "count": model_list.len(),
                "status": "connected"
            })))
        }
        Err(e) => {
            warn!("Failed to fetch models from Ollama: {}", e);
            
            // Return a graceful error response instead of propagating the error
            Ok(Json(json!({
                "models": [],
                "error": format!("Failed to fetch models: {}", e),
                "status": "error"
            })))
        }
    }
}

/// Get detailed information about a specific model
pub async fn get_model_info(
    State(ollama_client): State<Arc<OllamaClient>>,
    axum::extract::Path(model_name): axum::extract::Path<String>,
) -> Result<Json<Value>> {
    debug!("Received request for model info: {}", model_name);

    match ollama_client.show_model(&model_name).await {
        Ok(model_info) => {
            info!("Successfully retrieved info for model: {}", model_name);
            Ok(Json(json!({
                "model": model_name,
                "info": model_info,
                "status": "success"
            })))
        }
        Err(e) => {
            warn!("Failed to get model info for {}: {}", model_name, e);
            Err(e)
        }
    }
}
