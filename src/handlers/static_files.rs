use tower_http::services::ServeDir;

/// Create a service to serve static files from the static directory
pub fn static_files_service() -> ServeDir {
    ServeDir::new("static")
}
