// Ollama client implementation
use crate::error::{AppError, Result};
use crate::ollama::types::*;
use reqwest::Client;
use std::time::Duration;
use tracing::{debug, error, info, warn};
use futures_util::Stream;
use tokio_stream::StreamExt;
use serde_json;

#[derive(Debug, Clone)]
pub struct OllamaClient {
    base_url: String,
    client: Client,
}

impl OllamaClient {
    pub fn new(base_url: String) -> Self {
        let client = Client::builder()
            .timeout(Duration::from_secs(1200))  // Increase timeout for large models
            .connect_timeout(Duration::from_secs(10))
            .pool_idle_timeout(Duration::from_secs(30))
            .pool_max_idle_per_host(10)
            .user_agent("ollama-web-client/1.0")
            .build()
            .expect("Failed to create HTTP client");

        Self { base_url, client }
    }

    /// Test connection to Ollama server
    pub async fn health_check(&self) -> Result<bool> {
        let url = format!("{}/api/tags", self.base_url);
        debug!("Testing Ollama connection to: {}", url);

        match self.client.get(&url).send().await {
            Ok(response) => {
                if response.status().is_success() {
                    info!("Ollama connection successful");
                    Ok(true)
                } else {
                    warn!("Ollama responded with status: {}", response.status());
                    Err(AppError::OllamaConnection(format!(
                        "Ollama server responded with status: {}",
                        response.status()
                    )))
                }
            }
            Err(e) => {
                error!("Failed to connect to Ollama: {}", e);
                Err(AppError::OllamaConnection(format!(
                    "Cannot reach Ollama server at {}: {}",
                    self.base_url, e
                )))
            }
        }
    }

    /// List all available models
    pub async fn list_models(&self) -> Result<Vec<Model>> {
        let url = format!("{}/api/tags", self.base_url);
        debug!("Fetching models from: {}", url);

        let response = self.client.get(&url).send().await?;

        if !response.status().is_success() {
            let status = response.status();
            let error_text = response.text().await.unwrap_or_default();
            
            // Try to parse as Ollama error response
            if let Ok(error_resp) = serde_json::from_str::<ErrorResponse>(&error_text) {
                return Err(AppError::OllamaError(error_resp.error));
            }
            
            return Err(AppError::OllamaError(format!(
                "HTTP {}: {}",
                status,
                if error_text.is_empty() { "Unknown error" } else { &error_text }
            )));
        }

        let tags_response: TagsResponse = response.json().await.map_err(|e| {
            AppError::OllamaError(format!("Failed to parse models response: {}", e))
        })?;

        info!("Successfully fetched {} models", tags_response.models.len());
        Ok(tags_response.models)
    }

    /// Generate text using the /api/generate endpoint
    pub async fn generate(&self, request: GenerateRequest) -> Result<GenerateResponse> {
        let url = format!("{}/api/generate", self.base_url);
        debug!("Generating text with model: {}", request.model);

        let response = self.client
            .post(&url)
            .json(&request)
            .send()
            .await?;

        if !response.status().is_success() {
            let status = response.status();
            let error_text = response.text().await.unwrap_or_default();
            
            if let Ok(error_resp) = serde_json::from_str::<ErrorResponse>(&error_text) {
                return Err(AppError::OllamaError(error_resp.error));
            }
            
            return Err(AppError::OllamaError(format!(
                "HTTP {}: {}",
                status,
                if error_text.is_empty() { "Unknown error" } else { &error_text }
            )));
        }

        let generate_response: GenerateResponse = response.json().await.map_err(|e| {
            AppError::OllamaError(format!("Failed to parse generate response: {}", e))
        })?;

        debug!("Generation completed for model: {}", request.model);
        Ok(generate_response)
    }

    /// Chat using the /api/chat endpoint
    pub async fn chat(&self, request: ChatRequest) -> Result<ChatResponse> {
        let url = format!("{}/api/chat", self.base_url);
        debug!("Starting chat with model: {}", request.model);

        let response = self.client
            .post(&url)
            .json(&request)
            .send()
            .await
            .map_err(|e| {
                error!("Failed to send chat request: {}", e);
                AppError::OllamaConnection(format!("Failed to connect to Ollama: {}", e))
            })?;

        if !response.status().is_success() {
            let status = response.status();
            let error_text = response.text().await.unwrap_or_default();
            
            if let Ok(error_resp) = serde_json::from_str::<ErrorResponse>(&error_text) {
                return Err(AppError::OllamaError(error_resp.error));
            }
            
            return Err(AppError::OllamaError(format!(
                "HTTP {}: {}",
                status,
                if error_text.is_empty() { "Unknown error" } else { &error_text }
            )));
        }

        // Ollama returns NDJSON even for non-streaming requests
        // We need to parse the response line by line and get the final response
        let response_text = response.text().await.map_err(|e| {
            AppError::OllamaError(format!("Failed to read chat response: {}", e))
        })?;

        let mut final_response: Option<ChatResponse> = None;
        
        // Process each line of NDJSON
        for line in response_text.lines() {
            let line = line.trim();
            if !line.is_empty() {
                match serde_json::from_str::<ChatResponse>(line) {
                    Ok(chat_response) => {
                        if chat_response.done {
                            final_response = Some(chat_response);
                            break;
                        }
                        // For non-streaming, we want the final response, but keep the latest
                        final_response = Some(chat_response);
                    }
                    Err(e) => {
                        error!("Failed to parse chat response line: {} - Error: {}", line, e);
                        return Err(AppError::OllamaError(format!("Failed to parse chat response: {}", e)));
                    }
                }
            }
        }

        match final_response {
            Some(response) => {
                debug!("Chat completed for model: {}", request.model);
                Ok(response)
            }
            None => {
                error!("No valid response received from Ollama");
                Err(AppError::OllamaError("No valid response received from Ollama".to_string()))
            }
        }
    }

    /// Get model information
    pub async fn show_model(&self, model_name: &str) -> Result<serde_json::Value> {
        let url = format!("{}/api/show", self.base_url);
        debug!("Getting model info for: {}", model_name);

        let request_body = serde_json::json!({
            "name": model_name
        });

        let response = self.client
            .post(&url)
            .json(&request_body)
            .send()
            .await?;

        if !response.status().is_success() {
            let status = response.status();
            let error_text = response.text().await.unwrap_or_default();
            
            if let Ok(error_resp) = serde_json::from_str::<ErrorResponse>(&error_text) {
                return Err(AppError::OllamaError(error_resp.error));
            }
            
            return Err(AppError::OllamaError(format!(
                "HTTP {}: {}",
                status,
                if error_text.is_empty() { "Unknown error" } else { &error_text }
            )));
        }

        let model_info: serde_json::Value = response.json().await.map_err(|e| {
            AppError::OllamaError(format!("Failed to parse model info: {}", e))
        })?;

        debug!("Retrieved model info for: {}", model_name);
        Ok(model_info)
    }

    /// Stream chat responses from Ollama for real-time response display
    pub async fn chat_stream(
        &self,
        request: ChatRequest,
    ) -> Result<impl Stream<Item = Result<ChatStreamResponse>>> {
        debug!("Starting streaming chat with model: {}", request.model);

        let mut streaming_request = request;
        streaming_request.stream = Some(true);

        let response = self
            .client
            .post(&format!("{}/api/chat", self.base_url))
            .json(&streaming_request)
            .send()
            .await
            .map_err(|e| {
                error!("Failed to send streaming chat request: {}", e);
                AppError::OllamaError(format!("Cannot reach Ollama server at {}: {}", self.base_url, e))
            })?;

        if !response.status().is_success() {
            let status = response.status();
            let error_text = response.text().await.unwrap_or_default();
            error!("Streaming chat request failed with status {}: {}", status, error_text);
            return Err(AppError::OllamaError(format!(
                "Chat stream failed (HTTP {}): {}",
                status,
                if error_text.is_empty() { "Unknown error" } else { &error_text }
            )));
        }

        // Create a simple stream that processes chunks line by line
        let stream = async_stream::stream! {
            let mut bytes_stream = response.bytes_stream();
            let mut buffer = String::new();
            
            while let Some(chunk_result) = bytes_stream.next().await {
                match chunk_result {
                    Ok(chunk) => {
                        buffer.push_str(&String::from_utf8_lossy(&chunk));
                        
                        // Process complete lines
                        while let Some(newline_pos) = buffer.find('\n') {
                            let line = buffer[..newline_pos].trim().to_string();
                            buffer.drain(..=newline_pos);
                            
                            if !line.is_empty() {
                                match serde_json::from_str::<ChatStreamResponse>(&line) {
                                    Ok(response) => yield Ok(response),
                                    Err(e) => yield Err(AppError::OllamaError(format!("Failed to parse stream response: {}", e))),
                                }
                            }
                        }
                    }
                    Err(e) => {
                        yield Err(AppError::OllamaError(format!("Stream error: {}", e)));
                        break;
                    }
                }
            }
            
            // Process any remaining data in buffer
            if !buffer.trim().is_empty() {
                match serde_json::from_str::<ChatStreamResponse>(buffer.trim()) {
                    Ok(response) => yield Ok(response),
                    Err(e) => yield Err(AppError::OllamaError(format!("Failed to parse final stream response: {}", e))),
                }
            }
        };

        Ok(stream)
    }
}
