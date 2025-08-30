// Ollama Web Client - Frontend JavaScript
// Step 5: Advanced Chat Features Implementation

class OllamaWebClient {
    constructor() {
        this.apiBaseUrl = window.location.origin;
        this.selectedModel = null;
        this.models = [];
        this.isConnected = false;
        this.currentConversation = [];
        this.streamingEnabled = true;
        this.chatParameters = this.getDefaultParameters();
        this.savedConversations = this.loadConversations();
        
        // Step 6: Enhanced UI features
        this.conversations = new Map(); // Multiple conversation management
        this.currentConversationId = 'default';
        this.theme = localStorage.getItem('ollama-theme') || 'light';
        this.performanceMetrics = {
            tokensPerSecond: 0,
            responseTime: 0,
            totalTokens: 0
        };
        this.requestQueue = [];
        this.isProcessing = false;
        this.connectionPingInterval = null;
        
        this.init();
    }

    async init() {
        console.log('Initializing OllamaWebClient...');
        this.setupEventListeners();
        this.updateConnectionStatus('loading', 'Initializing...');
        
        try {
            console.log('Checking server health...');
            await this.checkServerHealth();
            console.log('Server health check passed, loading models...');
            await this.loadModels();
            console.log('Models loaded, updating setup progress...');
            this.updateSetupProgress();
            this.updateConversationsList();
        } catch (error) {
            console.error('Failed to initialize:', error);
            this.showToast('Failed to initialize application', 'error');
        }
    }

    setupEventListeners() {
        // Basic controls
        const refreshBtn = document.getElementById('refresh-models');
        const modelSelect = document.getElementById('model-select');
        const clearChatBtn = document.getElementById('clear-chat');
        const newConversationBtn = document.getElementById('new-conversation');
        const sendBtn = document.getElementById('send-btn');
        const messageInput = document.getElementById('message-input');

        if (refreshBtn) refreshBtn.addEventListener('click', () => this.loadModels());
        if (modelSelect) modelSelect.addEventListener('change', (e) => this.onModelSelect(e.target.value));
        if (clearChatBtn) clearChatBtn.addEventListener('click', () => this.clearChat());
        if (newConversationBtn) newConversationBtn.addEventListener('click', () => this.newConversation());
        if (sendBtn) sendBtn.addEventListener('click', () => this.sendMessage());

        if (messageInput) {
            messageInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });
            messageInput.addEventListener('input', () => this.updateCharCount());
        }

        // Step 6: Enhanced keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch(e.key) {
                    case 'k':
                        e.preventDefault();
                        this.clearChat();
                        break;
                    case 'Enter':
                        e.preventDefault();
                        this.newConversation();
                        break;
                    case 'd':
                        e.preventDefault();
                        this.toggleTheme();
                        break;
                    case 's':
                        e.preventDefault();
                        this.exportConversation();
                        break;
                }
            }
            if (e.key === 'Escape') {
                this.cancelCurrentRequest();
            }
        });

        // Parameter controls
        this.setupParameterListeners();
        this.setupConversationListeners();
        this.setupEnhancedFeatures();
    }

    setupParameterListeners() {
        // Toggle panels
        const parametersToggle = document.getElementById('parameters-toggle');
        const conversationsToggle = document.getElementById('conversations-toggle');
        const performanceToggle = document.getElementById('performance-toggle');

        if (parametersToggle) {
            parametersToggle.addEventListener('click', () => this.togglePanel('parameters'));
        }

        if (conversationsToggle) {
            conversationsToggle.addEventListener('click', () => this.togglePanel('conversations'));
        }

        if (performanceToggle) {
            performanceToggle.addEventListener('click', () => this.togglePanel('performance'));
        }

        // Parameter sliders
        const sliders = ['temperature', 'top-p', 'top-k', 'repeat-penalty'];
        sliders.forEach(param => {
            const slider = document.getElementById(`${param}-slider`);
            const valueSpan = document.getElementById(`${param}-value`);
            
            if (slider && valueSpan) {
                slider.addEventListener('input', (e) => {
                    valueSpan.textContent = e.target.value;
                    this.updateChatParameters();
                });
            }
        });

        // Max tokens input
        const maxTokensInput = document.getElementById('max-tokens-input');
        if (maxTokensInput) {
            maxTokensInput.addEventListener('change', () => this.updateChatParameters());
        }

        // Preset buttons
        const presetButtons = document.querySelectorAll('.preset-btn');
        presetButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.applyParameterPreset(e.target.dataset.preset));
        });
    }

    setupConversationListeners() {
        const saveBtn = document.getElementById('save-conversation-btn');
        const exportBtn = document.getElementById('export-conversation-btn');

        if (saveBtn) saveBtn.addEventListener('click', () => this.saveCurrentConversation());
        if (exportBtn) exportBtn.addEventListener('click', () => this.exportConversation());
    }

    async checkServerHealth() {
        console.log('Checking server health at:', `${this.apiBaseUrl}/health`);
        try {
            const response = await fetch(`${this.apiBaseUrl}/health`);
            console.log('Health check response status:', response.status, response.statusText);
            
            if (response.ok) {
                this.isConnected = true;
                this.updateConnectionStatus('connected', 'Connected');
                this.showToast('Connected to server', 'success');
                console.log('Server health check passed');
            } else {
                throw new Error(`Server responded with ${response.status}`);
            }
        } catch (error) {
            console.error('Health check failed:', error);
            this.isConnected = false;
            this.updateConnectionStatus('error', 'Connection failed');
            throw error;
        }
    }

    async loadModels() {
        console.log('Loading models - API Base URL:', this.apiBaseUrl);
        const refreshBtn = document.getElementById('refresh-models');
        const originalText = refreshBtn ? refreshBtn.innerHTML : '';
        
        if (refreshBtn) {
            refreshBtn.innerHTML = '<span class="spinner"></span> Loading...';
            refreshBtn.disabled = true;
        }

        try {
            console.log('Making fetch request to:', `${this.apiBaseUrl}/api/models`);
            const response = await fetch(`${this.apiBaseUrl}/api/models`);
            console.log('Response status:', response.status, response.statusText);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('Response data:', data);
            
            if (data.status === 'connected' && data.models) {
                this.models = data.models;
                this.populateModelSelect(this.models);
                this.updateOllamaStatus('connected', `${this.models.length} models`);
                
                if (this.models.length > 0) {
                    this.showToast(`Loaded ${this.models.length} models`, 'success');
                } else {
                    this.showToast('No models found in Ollama', 'warning');
                }
            } else if (data.status === 'disconnected') {
                this.updateOllamaStatus('error', 'Ollama unavailable');
                this.populateModelSelect([]);
                this.showToast('Ollama is not available', 'warning');
            } else {
                this.updateOllamaStatus('error', 'Error');
                this.populateModelSelect([]);
                this.showToast(data.error || 'Failed to load models', 'error');
            }
            
        } catch (error) {
            console.error('Failed to load models - Full error:', error);
            console.error('Error message:', error.message);
            console.error('Error stack:', error.stack);
            this.updateOllamaStatus('error', 'Connection failed');
            this.populateModelSelect([]);
            this.showToast('Failed to connect to Ollama', 'error');
        } finally {
            if (refreshBtn) {
                refreshBtn.innerHTML = originalText;
                refreshBtn.disabled = false;
            }
        }
    }

    populateModelSelect(models) {
        const modelSelect = document.getElementById('model-select');
        const modelsCount = document.getElementById('models-count');
        
        if (!modelSelect) return;

        modelSelect.innerHTML = '';
        
        if (models.length === 0) {
            modelSelect.innerHTML = '<option value="">No models available</option>';
            modelSelect.disabled = true;
            if (modelsCount) modelsCount.textContent = '0';
            this.disableChat();
        } else {
            modelSelect.innerHTML = '<option value="">Select a model...</option>';
            
            models.forEach(model => {
                const option = document.createElement('option');
                option.value = model.name;
                option.textContent = `${model.name} (${this.formatSize(model.size)})`;
                modelSelect.appendChild(option);
            });
            
            modelSelect.disabled = false;
            if (modelsCount) modelsCount.textContent = models.length.toString();
        }
    }

    onModelSelect(modelName) {
        if (!modelName) {
            this.selectedModel = null;
            this.disableChat();
            this.updateChatHeader();
            return;
        }

        this.selectedModel = modelName;
        this.enableChat();
        this.updateChatHeader(modelName);
        this.showModelInfo(modelName);
        this.showToast(`Selected model: ${modelName}`, 'info');
    }

    async showModelInfo(modelName) {
        const modelInfo = document.getElementById('model-info');
        if (!modelInfo) return;

        try {
            const response = await fetch(`${this.apiBaseUrl}/api/models/${modelName}`);
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    modelInfo.innerHTML = `
                        <h4>Model Information</h4>
                        <p><strong>Family:</strong> ${data.info.details?.family || 'Unknown'}</p>
                        <p><strong>Parameters:</strong> ${data.info.details?.parameter_size || 'Unknown'}</p>
                        <p><strong>Format:</strong> ${data.info.details?.format || 'Unknown'}</p>
                    `;
                    modelInfo.classList.remove('hidden');
                }
            }
        } catch (error) {
            console.error('Failed to load model info:', error);
        }
    }

    updateChatHeader(modelName = null) {
        const chatTitle = document.getElementById('chat-title');
        const chatSubtitle = document.getElementById('chat-subtitle');
        
        if (modelName) {
            if (chatTitle) chatTitle.textContent = `Chat with ${modelName}`;
            if (chatSubtitle) chatSubtitle.textContent = 'Ready to chat!';
        } else {
            if (chatTitle) chatTitle.textContent = 'Welcome to Ollama Web Client';
            if (chatSubtitle) chatSubtitle.textContent = 'Select a model and start chatting';
        }
    }

    enableChat() {
        const sendBtn = document.getElementById('send-btn');
        const messageInput = document.getElementById('message-input');
        
        if (sendBtn) sendBtn.disabled = false;
        if (messageInput) messageInput.disabled = false;
    }

    disableChat() {
        const sendBtn = document.getElementById('send-btn');
        const messageInput = document.getElementById('message-input');
        
        if (sendBtn) sendBtn.disabled = true;
        if (messageInput) messageInput.disabled = true;
    }

    async sendMessage(messageText = null) {
        const messageInput = document.getElementById('message-input');
        const message = messageText || (messageInput ? messageInput.value.trim() : '');
        
        if (!message || !this.selectedModel) {
            this.showToast('Please enter a message and select a model', 'warning');
            return;
        }
        
        // Clear the input immediately
        if (messageInput && !messageText) {
            messageInput.value = '';
            this.updateCharCount();
        }
        
        // Add timestamp to user message
        const userMessage = {
            role: 'user',
            content: message,
            timestamp: Date.now()
        };
        
        // Add user message to conversation and display
        this.currentConversation.push(userMessage);
        this.addChatMessage('user', message);
        
        // Show loading state
        const loadingId = this.addChatMessage('assistant', '🤔 Thinking...');
        
        // Start performance tracking
        const startTime = Date.now();
        
        try {
            // Get current chat parameters from UI
            this.updateChatParameters();
            const parameters = this.getChatParameters();
            
            // Check if streaming is enabled and supported
            if (this.streamingEnabled && this.supportsStreaming()) {
                await this.sendStreamingMessage(message, parameters, loadingId, startTime);
            } else {
                await this.sendRegularMessage(message, parameters, loadingId, startTime);
            }
            
        } catch (error) {
            console.error('Chat error:', error);
            
            // Remove loading message
            this.removeChatMessage(loadingId);
            
            // Show error message
            this.addChatMessage('assistant', `❌ Error: ${error.message}`, {
                isError: true
            });
            
            this.showToast(`Chat error: ${error.message}`, 'error');
        }
    }

    async sendStreamingMessage(message, parameters, loadingId, startTime) {
        this.removeChatMessage(loadingId);
        
        const response = await fetch('/api/chat/stream', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: this.selectedModel,
                messages: [...this.currentConversation, { role: 'user', content: message }],
                parameters: parameters
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        // Handle Server-Sent Events
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let assistantMessage = '';
        let messageId = null;
        let isFirst = true;

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n');

                for (let line of lines) {
                    if (line.startsWith('data: ') && line.length > 6) {
                        const dataStr = line.slice(6).trim();
                        if (dataStr === '' || dataStr === '{}') {
                            continue; // Skip empty keep-alive messages
                        }
                        
                        try {
                            const data = JSON.parse(dataStr);
                            console.log('Streaming data received:', data); // Debug log
                            
                            if (data.error) {
                                throw new Error(data.error);
                            }

                            if (data.message && data.message.content) {
                                // Ollama sends incremental content, not cumulative
                                assistantMessage += data.message.content;
                                
                                if (isFirst) {
                                    messageId = this.addChatMessage('assistant', assistantMessage, {
                                        streaming: true
                                    });
                                    isFirst = false;
                                } else {
                                    this.updateChatMessage(messageId, assistantMessage);
                                }
                            }

                            if (data.done) {
                                // Add to conversation history with timestamp
                                this.currentConversation.push({
                                    role: 'assistant', 
                                    content: assistantMessage,
                                    timestamp: Date.now()
                                });
                                
                                // Calculate performance metrics
                                const tokenCount = assistantMessage.split(/\s+/).length;
                                this.calculatePerformanceMetrics(startTime, tokenCount);
                                
                                // Mark as complete
                                this.markMessageComplete(messageId);
                                this.showToast('Message sent successfully!', 'success');
                                return;
                            }
                        } catch (e) {
                            console.error('Error parsing stream data:', e);
                        }
                    }
                }
            }
        } finally {
            reader.releaseLock();
        }
    }

    async sendRegularMessage(message, parameters, loadingId, startTime) {
        // Send message to API
        const response = await this.callChatAPI(message, parameters);
        
        // Remove loading message
        this.removeChatMessage(loadingId);
        
        // Add actual response
        this.addChatMessage('assistant', response.message.content, {
            model: response.model,
            metadata: {
                created_at: response.created_at,
                total_duration: response.total_duration,
                eval_count: response.eval_count,
                eval_duration: response.eval_duration,
                tokens_per_second: response.tokens_per_second
            }
        });
        
        // Calculate performance metrics
        const tokenCount = response.eval_count || response.message.content.split(/\s+/).length;
        this.calculatePerformanceMetrics(startTime, tokenCount);
        
        // Add to conversation history with timestamp
        this.currentConversation.push({
            role: 'assistant', 
            content: response.message.content,
            timestamp: Date.now()
        });
        
        this.showToast('Message sent successfully!', 'success');
    }

    async callChatAPI(content, parameters) {
        // Add user message to conversation
        this.currentConversation.push({
            role: 'user',
            content: content
        });

        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: this.selectedModel,
                messages: this.currentConversation,
                parameters: Object.keys(parameters).length > 0 ? parameters : undefined
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.error || 'Chat request failed');
        }

        // Add assistant response to conversation
        const assistantMessage = {
            role: result.response.message.role,
            content: result.response.message.content
        };
        
        this.currentConversation.push(assistantMessage);

        // Return response with metadata
        return {
            message: assistantMessage,
            model: result.response.model,
            created_at: result.response.created_at,
            done: result.response.done,
            total_duration: result.response.total_duration,
            eval_count: result.response.eval_count,
            eval_duration: result.response.eval_duration,
            tokens_per_second: result.response.tokens_per_second
        };
    }

    supportsStreaming() {
        return 'ReadableStream' in window && 'TextDecoder' in window;
    }

    addChatMessage(role, content, options = {}) {
        const chatMessages = document.getElementById('chat-messages');
        const welcomeMessage = chatMessages?.querySelector('.welcome-message');
        
        if (!chatMessages) return null;
        
        // Hide welcome message on first chat
        if (welcomeMessage) {
            welcomeMessage.style.display = 'none';
        }
        
        const messageDiv = document.createElement('div');
        const messageId = 'msg_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        messageDiv.id = messageId;
        messageDiv.className = `chat-message ${role}`;
        
        if (options.isError) {
            messageDiv.classList.add('error');
        }
        
        if (options.streaming) {
            messageDiv.classList.add('streaming');
        }
        
        let headerContent = role === 'user' ? '👤 You' : '🤖 ' + (options.model || this.selectedModel);
        let metadataContent = '';
        
        if (options.streaming) {
            metadataContent = ' <span class="streaming-indicator">●</span>';
        } else if (options.metadata) {
            const { tokens_per_second, eval_count } = options.metadata;
            if (tokens_per_second) {
                metadataContent = ` • ${tokens_per_second.toFixed(1)} tokens/sec`;
            }
            if (eval_count) {
                metadataContent += ` • ${eval_count} tokens`;
            }
        }
        
        // Format content to preserve line breaks and escape HTML
        const formattedContent = content
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\n/g, '<br>');

        messageDiv.innerHTML = `
            <div class="message-header">
                <span class="message-role">${headerContent}</span>
                <span class="message-time">${new Date().toLocaleTimeString()}${metadataContent}</span>
                <div class="message-actions">
                    ${role === 'user' ? '<button class="edit-button" title="Edit message">✏️</button>' : ''}
                    <button class="copy-button" title="Copy message">📋</button>
                </div>
            </div>
            <div class="message-content">${formattedContent}</div>
        `;
        
        chatMessages.appendChild(messageDiv);
        
        // Add event listeners for buttons
        const copyBtn = messageDiv.querySelector('.copy-button');
        const editBtn = messageDiv.querySelector('.edit-button');
        
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                navigator.clipboard.writeText(content).then(() => {
                    copyBtn.innerHTML = '✅';
                    setTimeout(() => copyBtn.innerHTML = '📋', 2000);
                    this.showToast('Message copied to clipboard', 'success');
                }).catch(() => {
                    this.showToast('Failed to copy message', 'error');
                });
            });
        }
        
        if (editBtn) {
            editBtn.addEventListener('click', () => {
                const messageIndex = this.currentConversation.findIndex(msg => 
                    msg.role === role && msg.content === content
                );
                if (messageIndex !== -1) {
                    this.editMessage(messageIndex);
                }
            });
        }
        
        chatMessages.scrollTop = chatMessages.scrollHeight;
        
        return messageId;
    }

    updateChatMessage(messageId, content) {
        const messageElement = document.getElementById(messageId);
        if (messageElement) {
            const contentElement = messageElement.querySelector('.message-content');
            if (contentElement) {
                // Preserve line breaks by converting \n to <br> and setting innerHTML
                const formattedContent = content
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/\n/g, '<br>');
                contentElement.innerHTML = formattedContent;
            }
        }
    }

    markMessageComplete(messageId) {
        const messageElement = document.getElementById(messageId);
        if (messageElement) {
            messageElement.classList.remove('streaming');
            const streamingIndicator = messageElement.querySelector('.streaming-indicator');
            if (streamingIndicator) {
                streamingIndicator.remove();
            }
        }
    }

    removeChatMessage(messageId) {
        const messageElement = document.getElementById(messageId);
        if (messageElement) {
            messageElement.remove();
        }
    }

    getDefaultParameters() {
        return {
            temperature: 0.7,
            top_p: 0.9,
            top_k: 40,
            num_predict: 2048,
            repeat_penalty: 1.1
        };
    }

    getChatParameters() {
        return {
            temperature: this.chatParameters.temperature,
            top_p: this.chatParameters.top_p,
            top_k: this.chatParameters.top_k,
            num_predict: this.chatParameters.num_predict,
            repeat_penalty: this.chatParameters.repeat_penalty
        };
    }

    updateChatParameters() {
        const tempSlider = document.getElementById('temperature-slider');
        const topPSlider = document.getElementById('top-p-slider');
        const topKSlider = document.getElementById('top-k-slider');
        const maxTokensInput = document.getElementById('max-tokens-input');
        const repeatPenaltySlider = document.getElementById('repeat-penalty-slider');

        if (tempSlider) this.chatParameters.temperature = parseFloat(tempSlider.value);
        if (topPSlider) this.chatParameters.top_p = parseFloat(topPSlider.value);
        if (topKSlider) this.chatParameters.top_k = parseInt(topKSlider.value);
        if (maxTokensInput) this.chatParameters.num_predict = parseInt(maxTokensInput.value);
        if (repeatPenaltySlider) this.chatParameters.repeat_penalty = parseFloat(repeatPenaltySlider.value);
    }

    loadConversations() {
        try {
            const saved = localStorage.getItem('ollama_conversations');
            return saved ? JSON.parse(saved) : [];
        } catch (e) {
            console.error('Failed to load conversations:', e);
            return [];
        }
    }

    saveConversations() {
        try {
            localStorage.setItem('ollama_conversations', JSON.stringify(this.savedConversations));
        } catch (e) {
            console.error('Failed to save conversations:', e);
        }
    }

    clearChat() {
        const chatMessages = document.getElementById('chat-messages');
        const welcomeMessage = chatMessages?.querySelector('.welcome-message');
        
        if (!chatMessages) return;
        
        // Remove all chat messages but keep welcome message
        chatMessages.querySelectorAll('.chat-message').forEach(msg => msg.remove());
        
        if (welcomeMessage) {
            welcomeMessage.style.display = 'block';
        }
        
        // Clear conversation state
        this.currentConversation = [];
        
        this.showToast('Chat cleared', 'info');
    }

    newConversation() {
        this.clearChat();
        this.currentConversation = [];
        this.showToast('New conversation started', 'info');
    }

    togglePanel(panelName) {
        const toggle = document.getElementById(`${panelName}-toggle`);
        const content = document.getElementById(`${panelName}-content`);
        
        if (toggle && content) {
            const isCollapsed = toggle.dataset.collapsed === 'true';
            toggle.dataset.collapsed = !isCollapsed;
            toggle.textContent = isCollapsed ? '▲' : '▼';
            
            if (isCollapsed) {
                content.classList.remove('collapsed');
            } else {
                content.classList.add('collapsed');
            }
        }
    }

    applyParameterPreset(preset) {
        const presets = {
            balanced: { temperature: 0.7, top_p: 0.9, top_k: 40, repeat_penalty: 1.1 },
            creative: { temperature: 1.2, top_p: 0.95, top_k: 60, repeat_penalty: 1.0 },
            precise: { temperature: 0.2, top_p: 0.8, top_k: 20, repeat_penalty: 1.2 }
        };

        if (presets[preset]) {
            const params = presets[preset];
            
            // Update UI elements
            const tempSlider = document.getElementById('temperature-slider');
            const tempValue = document.getElementById('temperature-value');
            const topPSlider = document.getElementById('top-p-slider');
            const topPValue = document.getElementById('top-p-value');
            const topKSlider = document.getElementById('top-k-slider');
            const topKValue = document.getElementById('top-k-value');
            const repeatSlider = document.getElementById('repeat-penalty-slider');
            const repeatValue = document.getElementById('repeat-penalty-value');

            if (tempSlider && tempValue) {
                tempSlider.value = params.temperature;
                tempValue.textContent = params.temperature;
            }
            if (topPSlider && topPValue) {
                topPSlider.value = params.top_p;
                topPValue.textContent = params.top_p;
            }
            if (topKSlider && topKValue) {
                topKSlider.value = params.top_k;
                topKValue.textContent = params.top_k;
            }
            if (repeatSlider && repeatValue) {
                repeatSlider.value = params.repeat_penalty;
                repeatValue.textContent = params.repeat_penalty;
            }

            // Update active preset button
            document.querySelectorAll('.preset-btn').forEach(btn => btn.classList.remove('active'));
            document.querySelector(`[data-preset="${preset}"]`)?.classList.add('active');

            this.updateChatParameters();
            this.showToast(`Applied ${preset} preset`, 'info');
        }
    }

    saveCurrentConversation() {
        if (this.currentConversation.length === 0) {
            this.showToast('No conversation to save', 'warning');
            return;
        }

        const title = `Conversation with ${this.selectedModel} - ${new Date().toLocaleDateString()}`;
        const conversation = {
            id: Date.now(),
            title,
            model: this.selectedModel,
            messages: [...this.currentConversation],
            createdAt: new Date().toISOString(),
            parameters: { ...this.chatParameters }
        };

        this.savedConversations.unshift(conversation);
        this.saveConversations();
        this.updateConversationsList();
        this.showToast('Conversation saved', 'success');
    }

    exportConversation() {
        if (this.currentConversation.length === 0) {
            this.showToast('No conversation to export', 'warning');
            return;
        }

        const exportData = {
            title: `Conversation with ${this.selectedModel}`,
            model: this.selectedModel,
            messages: this.currentConversation,
            exportedAt: new Date().toISOString(),
            parameters: this.chatParameters
        };

        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ollama-conversation-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);

        this.showToast('Conversation exported', 'success');
    }

    updateConversationsList() {
        const historyContainer = document.getElementById('conversation-history');
        if (!historyContainer) return;

        if (this.savedConversations.length === 0) {
            historyContainer.innerHTML = '<div class="empty-state">No saved conversations</div>';
            return;
        }

        historyContainer.innerHTML = this.savedConversations.map(conv => `
            <div class="conversation-item" data-id="${conv.id}">
                <div class="conversation-title">${conv.title}</div>
                <div class="conversation-meta">
                    <span>${conv.messages.length} messages</span>
                    <span>${new Date(conv.createdAt).toLocaleDateString()}</span>
                </div>
            </div>
        `).join('');

        // Add click listeners for conversation items
        historyContainer.querySelectorAll('.conversation-item').forEach(item => {
            item.addEventListener('click', () => this.loadConversation(parseInt(item.dataset.id)));
        });
    }

    loadConversation(id) {
        const conversation = this.savedConversations.find(conv => conv.id === id);
        if (!conversation) return;

        // Clear current chat
        this.clearChat();

        // Load conversation
        this.currentConversation = [...conversation.messages];
        
        // Recreate chat messages
        this.currentConversation.forEach(msg => {
            this.addChatMessage(msg.role, msg.content);
        });

        // Update active conversation
        document.querySelectorAll('.conversation-item').forEach(item => item.classList.remove('active'));
        document.querySelector(`[data-id="${id}"]`)?.classList.add('active');

        this.showToast('Conversation loaded', 'info');
    }

    updateCharCount() {
        const messageInput = document.getElementById('message-input');
        const charCount = document.getElementById('char-count');
        
        if (messageInput && charCount) {
            const count = messageInput.value.length;
            charCount.textContent = `${count}/2000`;
            
            if (count > 1800) {
                charCount.style.color = 'var(--warning-color)';
            } else if (count > 2000) {
                charCount.style.color = 'var(--error-color)';
            } else {
                charCount.style.color = 'var(--text-secondary)';
            }
        }
    }

    updateConnectionStatus(status, text) {
        const statusElement = document.getElementById('connection-status');
        if (statusElement) {
            statusElement.className = `status ${status}`;
            statusElement.textContent = text;
        }
    }

    updateOllamaStatus(status, text) {
        const statusElement = document.getElementById('ollama-status');
        if (statusElement) {
            statusElement.className = `value ${status}`;
            statusElement.textContent = text;
        }
    }

    updateSetupProgress() {
        const stepModels = document.getElementById('step-models');
        const stepReady = document.getElementById('step-ready');
        
        if (stepModels) {
            if (this.models.length > 0) {
                stepModels.innerHTML = '✅ Models loaded (' + this.models.length + ' available)';
            } else {
                stepModels.innerHTML = '⚠️ No models found (install models in Ollama)';
            }
        }
        
        if (stepReady) {
            if (this.isConnected && this.models.length > 0) {
                stepReady.innerHTML = '✅ Ready to chat!';
            } else {
                stepReady.innerHTML = '⏳ Frontend ready (backend demo mode)';
            }
        }
    }

    showToast(message, type = 'info', duration = 3000) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, duration);
    }

    showLoading(text = 'Loading...') {
        const overlay = document.getElementById('loading-overlay');
        const loadingText = document.getElementById('loading-text');
        if (overlay && loadingText) {
            loadingText.textContent = text;
            overlay.classList.remove('hidden');
        }
    }

    hideLoading() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.classList.add('hidden');
        }
    }

    formatSize(bytes) {
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        if (bytes === 0) return '0 B';
        const i = Math.floor(Math.log(bytes) / Math.log(1024));
        return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    }

    // Step 6: Enhanced UI Features
    setupEnhancedFeatures() {
        // Theme toggle
        const themeToggle = document.createElement('button');
        themeToggle.id = 'theme-toggle';
        themeToggle.className = 'icon-button';
        themeToggle.innerHTML = this.theme === 'dark' ? '☀️' : '🌙';
        themeToggle.title = 'Toggle Theme (Ctrl+D)';
        themeToggle.addEventListener('click', () => this.toggleTheme());
        
        const header = document.querySelector('header .header-content');
        if (header) header.appendChild(themeToggle);

        // Export conversation button
        const exportBtn = document.createElement('button');
        exportBtn.id = 'export-conversation';
        exportBtn.className = 'icon-button';
        exportBtn.innerHTML = '📄';
        exportBtn.title = 'Export Conversation (Ctrl+S)';
        exportBtn.addEventListener('click', () => this.exportConversation());
        
        if (header) header.appendChild(exportBtn);

        // Apply initial theme
        this.applyTheme();
        
        // Start connection monitoring
        this.startConnectionMonitoring();
        
        // Setup auto-scroll
        this.setupAutoScroll();
    }

    toggleTheme() {
        this.theme = this.theme === 'light' ? 'dark' : 'light';
        localStorage.setItem('ollama-theme', this.theme);
        this.applyTheme();
        
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.innerHTML = this.theme === 'dark' ? '☀️' : '🌙';
        }
        
        this.showToast(`Switched to ${this.theme} theme`, 'info');
    }

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.theme);
    }

    exportConversation(format = 'markdown') {
        if (this.currentConversation.length === 0) {
            this.showToast('No conversation to export', 'warning');
            return;
        }

        let content;
        const timestamp = new Date().toISOString();
        
        if (format === 'markdown') {
            content = `# Ollama Chat Export\n\n**Date:** ${timestamp}\n**Model:** ${this.selectedModel || 'Unknown'}\n\n`;
            
            this.currentConversation.forEach((msg, index) => {
                const role = msg.role === 'user' ? '👤 **User**' : '🤖 **Assistant**';
                const time = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString() : '';
                content += `## ${role} ${time}\n\n${msg.content}\n\n---\n\n`;
            });
        } else {
            content = JSON.stringify({
                timestamp,
                model: this.selectedModel,
                parameters: this.chatParameters,
                conversation: this.currentConversation
            }, null, 2);
        }

        this.downloadFile(content, `ollama-chat-${Date.now()}.${format === 'markdown' ? 'md' : 'json'}`);
    }

    downloadFile(content, filename) {
        const blob = new Blob([content], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    }

    startConnectionMonitoring() {
        // Ping server every 30 seconds
        this.connectionPingInterval = setInterval(async () => {
            try {
                const response = await fetch(`${this.apiBaseUrl}/health`, { 
                    method: 'GET',
                    signal: AbortSignal.timeout(5000)
                });
                
                if (response.ok) {
                    if (!this.isConnected) {
                        this.isConnected = true;
                        this.updateConnectionStatus('connected', 'Connected');
                    }
                } else {
                    throw new Error('Server not responding');
                }
            } catch (error) {
                if (this.isConnected) {
                    this.isConnected = false;
                    this.updateConnectionStatus('disconnected', 'Connection lost');
                    this.showToast('Lost connection to server', 'error');
                }
            }
        }, 30000);
    }

    setupAutoScroll() {
        // Auto-scroll to new messages
        const chatContainer = document.getElementById('chat-messages');
        if (chatContainer) {
            const observer = new MutationObserver(() => {
                chatContainer.scrollTop = chatContainer.scrollHeight;
            });
            
            observer.observe(chatContainer, { 
                childList: true, 
                subtree: true, 
                characterData: true 
            });
        }
    }

    addCopyButton(messageElement, content) {
        const copyBtn = document.createElement('button');
        copyBtn.className = 'copy-button';
        copyBtn.innerHTML = '📋';
        copyBtn.title = 'Copy message';
        copyBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(content).then(() => {
                copyBtn.innerHTML = '✅';
                setTimeout(() => copyBtn.innerHTML = '📋', 2000);
                this.showToast('Message copied to clipboard', 'success');
            }).catch(() => {
                this.showToast('Failed to copy message', 'error');
            });
        });
        
        messageElement.appendChild(copyBtn);
    }

    addEditButton(messageElement, messageIndex) {
        const editBtn = document.createElement('button');
        editBtn.className = 'edit-button';
        editBtn.innerHTML = '✏️';
        editBtn.title = 'Edit message';
        editBtn.addEventListener('click', () => {
            this.editMessage(messageIndex);
        });
        
        messageElement.appendChild(editBtn);
    }

    editMessage(messageIndex) {
        const message = this.currentConversation[messageIndex];
        if (!message || message.role !== 'user') return;

        const newContent = prompt('Edit your message:', message.content);
        if (newContent && newContent.trim() !== message.content) {
            // Update the message
            this.currentConversation[messageIndex].content = newContent.trim();
            
            // Remove all messages after this one
            this.currentConversation = this.currentConversation.slice(0, messageIndex + 1);
            
            // Regenerate response
            this.displayConversation();
            this.saveConversation();
            
            // Send the edited message
            this.sendMessage(newContent.trim());
        }
    }

    calculatePerformanceMetrics(startTime, tokenCount) {
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        const tokensPerSecond = tokenCount / (responseTime / 1000);
        
        this.performanceMetrics = {
            tokensPerSecond: Math.round(tokensPerSecond * 10) / 10,
            responseTime,
            totalTokens: this.performanceMetrics.totalTokens + tokenCount
        };
        
        this.updatePerformanceDisplay();
    }

    updatePerformanceDisplay() {
        const perfElement = document.getElementById('performance-metrics');
        if (perfElement) {
            perfElement.innerHTML = `
                <div class="metric">
                    <span class="label">Tokens/sec:</span>
                    <span class="value">${this.performanceMetrics.tokensPerSecond}</span>
                </div>
                <div class="metric">
                    <span class="label">Response:</span>
                    <span class="value">${this.performanceMetrics.responseTime}ms</span>
                </div>
                <div class="metric">
                    <span class="label">Total tokens:</span>
                    <span class="value">${this.performanceMetrics.totalTokens}</span>
                </div>
            `;
        }
    }

    cancelCurrentRequest() {
        if (this.currentEventSource) {
            this.currentEventSource.close();
            this.currentEventSource = null;
            this.showToast('Request cancelled', 'info');
            
            const sendBtn = document.getElementById('send-btn');
            if (sendBtn) {
                sendBtn.disabled = false;
                sendBtn.textContent = 'Send';
            }
        }
    }

    async queueRequest(requestFn) {
        return new Promise((resolve, reject) => {
            this.requestQueue.push({ requestFn, resolve, reject });
            this.processQueue();
        });
    }

    async processQueue() {
        if (this.isProcessing || this.requestQueue.length === 0) return;
        
        this.isProcessing = true;
        const { requestFn, resolve, reject } = this.requestQueue.shift();
        
        try {
            const result = await requestFn();
            resolve(result);
        } catch (error) {
            reject(error);
        } finally {
            this.isProcessing = false;
            // Process next request in queue
            setTimeout(() => this.processQueue(), 100);
        }
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.ollamaClient = new OllamaWebClient();
});

// Export for potential external use
window.OllamaWebClient = OllamaWebClient;
