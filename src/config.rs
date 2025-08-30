use std::env;

#[derive(Debug, Clone)]
pub struct Config {
    pub server_port: u16,
    pub ollama_base_url: String,
}

impl Config {
    pub fn from_env() -> Self {
        let server_port = env::var("SERVER_PORT")
            .unwrap_or_else(|_| "3000".to_string())
            .parse()
            .unwrap_or(3000);

        let ollama_base_url = env::var("OLLAMA_BASE_URL")
            .unwrap_or_else(|_| "http://localhost:11434".to_string());

        Self {
            server_port,
            ollama_base_url,
        }
    }
}
