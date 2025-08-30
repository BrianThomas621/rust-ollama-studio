pub mod config;
pub mod error;
pub mod handlers;
pub mod ollama;

pub use config::Config;
pub use error::{AppError, Result};
