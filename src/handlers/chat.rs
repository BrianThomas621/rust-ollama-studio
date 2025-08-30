use axum::{
    extract::State,
    response::{Json, Sse, sse::Event},
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::sync::Arc;
use tracing::{debug, info, warn, error};
use tokio_stream::{StreamExt as TokioStreamExt};
use futures_util::stream::Stream;

use crate::{
    error::Result,
    ollama::{OllamaClient, ChatRequest, ChatMessage, GenerateOptions},
};

#[derive(Debug, Deserialize)]
pub struct ChatRequestPayload {
    pub model: String,
    pub messages: Vec<ChatMessagePayload>,
    pub parameters: Option<ChatParameters>,
}

#[derive(Debug, Deserialize, Serialize)]
pub struct ChatMessagePayload {
    pub role: String,
    pub content: String,
}

#[derive(Debug, Deserialize)]
pub struct ChatParameters {
    pub temperature: Option<f32>,
    pub top_k: Option<u32>,
    pub top_p: Option<f32>,
    pub num_predict: Option<i32>,
    pub repeat_penalty: Option<f32>,
    pub seed: Option<i32>,
}

#[derive(Debug, Serialize)]
pub struct ChatResponsePayload {
    pub message: ChatMessagePayload,
    pub model: String,
    pub created_at: String,
    pub done: bool,
    pub total_duration: Option<u64>,
    pub eval_count: Option<u32>,
    pub eval_duration: Option<u64>,
    pub tokens_per_second: Option<f64>,
}

/// Handle chat requests
pub async fn chat(
    State(ollama_client): State<Arc<OllamaClient>>,
    Json(payload): Json<ChatRequestPayload>,
) -> Result<Json<Value>> {
    debug!("Received chat request for model: {}", payload.model);
    
    // Validate the request
    if payload.model.is_empty() {
        warn!("Chat request missing model");
        return Ok(Json(json!({
            "error": "Model name is required",
            "success": false
        })));
    }
    
    if payload.messages.is_empty() {
        warn!("Chat request missing messages");
        return Ok(Json(json!({
            "error": "At least one message is required",
            "success": false
        })));
    }
    
    // Convert payload messages to Ollama format
    let ollama_messages: Vec<ChatMessage> = payload.messages
        .into_iter()
        .map(|msg| ChatMessage {
            role: msg.role,
            content: msg.content,
            images: None,
        })
        .collect();
    
    // Build options from parameters
    let options = payload.parameters.map(|params| GenerateOptions {
        temperature: params.temperature,
        top_k: params.top_k,
        top_p: params.top_p,
        num_predict: params.num_predict,
        repeat_penalty: params.repeat_penalty,
        seed: params.seed,
        stop: None,
        tfs_z: None,
        num_ctx: None,
        num_gpu: None,
        num_thread: None,
        repeat_last_n: None,
        penalize_newline: None,
        numa: None,
    });
    
    // Create Ollama chat request
    let chat_request = ChatRequest {
        model: payload.model.clone(),
        messages: ollama_messages,
        tools: None,
        format: None,
        options,
        stream: Some(false), // For now, we'll use non-streaming
        keep_alive: None,
    };
    
    // Make the request to Ollama
    match ollama_client.chat(chat_request).await {
        Ok(response) => {
            info!("Chat completed successfully for model: {}", payload.model);
            
            // Calculate tokens per second if we have the data
            let tokens_per_second = if let (Some(eval_count), Some(eval_duration)) = 
                (response.eval_count, response.eval_duration) {
                if eval_duration > 0 {
                    Some((eval_count as f64) / (eval_duration as f64 / 1_000_000_000.0))
                } else {
                    None
                }
            } else {
                None
            };
            
            let chat_response = ChatResponsePayload {
                message: ChatMessagePayload {
                    role: response.message.role,
                    content: response.message.content,
                },
                model: response.model,
                created_at: response.created_at,
                done: response.done,
                total_duration: response.total_duration,
                eval_count: response.eval_count,
                eval_duration: response.eval_duration,
                tokens_per_second,
            };
            
            Ok(Json(json!({
                "success": true,
                "response": chat_response,
                "status": "completed"
            })))
        }
        Err(e) => {
            error!("Chat request failed for model {}: {}", payload.model, e);
            
            // Return a structured error response instead of propagating the error
            Ok(Json(json!({
                "success": false,
                "error": format!("Chat failed: {}", e),
                "status": "error",
                "model": payload.model
            })))
        }
    }
}

/// Health check for chat functionality
pub async fn chat_health(
    State(ollama_client): State<Arc<OllamaClient>>,
) -> Result<Json<Value>> {
    debug!("Chat health check requested");
    
    match ollama_client.health_check().await {
        Ok(_) => {
            Ok(Json(json!({
                "chat_available": true,
                "ollama_status": "connected",
                "message": "Chat functionality is available"
            })))
        }
        Err(e) => {
            Ok(Json(json!({
                "chat_available": false,
                "ollama_status": "disconnected",
                "message": format!("Chat unavailable: {}", e)
            })))
        }
    }
}

/// Handle streaming chat requests with Server-Sent Events
pub async fn chat_stream(
    State(ollama_client): State<Arc<OllamaClient>>,
    Json(payload): Json<ChatRequestPayload>,
) -> Result<Sse<impl Stream<Item = std::result::Result<Event, axum::Error>>>> {
    debug!("Received streaming chat request for model: {}", payload.model);
    
    // Validate the request
    if payload.model.is_empty() {
        return Err(crate::error::AppError::BadRequest("Model name is required".to_string()));
    }
    
    if payload.messages.is_empty() {
        return Err(crate::error::AppError::BadRequest("At least one message is required".to_string()));
    }
    
    // Convert payload messages to Ollama format
    let ollama_messages: Vec<ChatMessage> = payload.messages
        .into_iter()
        .map(|msg| ChatMessage {
            role: msg.role,
            content: msg.content,
            images: None,
        })
        .collect();
    
    // Build options from parameters
    let options = payload.parameters.map(|params| GenerateOptions {
        temperature: params.temperature,
        top_k: params.top_k,
        top_p: params.top_p,
        num_predict: params.num_predict,
        repeat_penalty: params.repeat_penalty,
        seed: params.seed,
        stop: None,
        tfs_z: None,
        num_ctx: None,
        num_gpu: None,
        num_thread: None,
        repeat_last_n: None,
        penalize_newline: None,
        numa: None,
    });
    
    // Create Ollama chat request
    let chat_request = ChatRequest {
        model: payload.model.clone(),
        messages: ollama_messages,
        tools: None,
        format: None,
        options,
        stream: Some(true), // Enable streaming
        keep_alive: None,
    };
    
    // Get the stream from Ollama
    let stream = ollama_client.chat_stream(chat_request).await?;
    
    // Convert to SSE stream
    let sse_stream = stream.map(|result| {
        match result {
            Ok(response) => {
                let data = json!({
                    "model": response.model,
                    "created_at": response.created_at,
                    "message": response.message,
                    "done": response.done,
                    "total_duration": response.total_duration,
                    "eval_count": response.eval_count,
                    "eval_duration": response.eval_duration,
                    "done_reason": response.done_reason
                });
                
                Ok(Event::default().data(data.to_string()))
            }
            Err(e) => {
                error!("Stream error: {}", e);
                let error_data = json!({
                    "error": e.to_string(),
                    "done": true
                });
                Ok(Event::default().data(error_data.to_string()))
            }
        }
    });
    
    Ok(Sse::new(sse_stream).keep_alive(
        axum::response::sse::KeepAlive::new()
            .interval(std::time::Duration::from_secs(15))
            .text(""),
    ))
}
