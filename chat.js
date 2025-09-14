// JavaScript for persistent chat tab

// DOM elements
const chatMessages = document.getElementById('chat-messages');
const messageInput = document.getElementById('message-input');
const sendButton = document.getElementById('send-button');
const pageTitle = document.getElementById('page-title');
const pageUrl = document.getElementById('page-url');

// State
let currentPageContext = null;
let isLoading = false;

// Initialize chat
document.addEventListener('DOMContentLoaded', async () => {
    await loadSettings();
    setupEventListeners();
    
    // Try to get context from the popup that opened this tab
    setTimeout(() => {
        if (!currentPageContext) {
            loadFallbackContext();
        }
    }, 2000);
});

// Load saved settings
async function loadSettings() {
    try {
        const result = await chrome.storage.sync.get(['apiKey', 'model']);
        if (!result.apiKey) {
            showError('Please set your OpenAI API key in the extension popup settings first.');
            return;
        }
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Load fallback context
async function loadFallbackContext() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab) {
            currentPageContext = {
                title: tab.title || 'Current Page',
                url: tab.url || '',
                content: 'Page content not available in persistent chat mode',
                summary: null,
                pageType: 'general',
                timestamp: new Date().toISOString(),
                language: 'en',
                viewport: { width: 0, height: 0 }
            };
            pageTitle.textContent = currentPageContext.title;
            pageUrl.textContent = currentPageContext.url;
        }
    } catch (error) {
        console.error('Error loading fallback context:', error);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Send message
    sendButton.addEventListener('click', sendMessage);
    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Auto-resize textarea
    messageInput.addEventListener('input', () => {
        messageInput.style.height = 'auto';
        messageInput.style.height = Math.min(messageInput.scrollHeight, 100) + 'px';
    });
}

// Listen for context from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'setContext') {
        currentPageContext = request.context;
        if (currentPageContext) {
            pageTitle.textContent = currentPageContext.title || 'Current Page';
            pageUrl.textContent = currentPageContext.url || '';
        }
        sendResponse({ success: true });
    }
    return true;
});

// Send message to AI
async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message || isLoading) return;

    // Check if API key is set
    const settings = await chrome.storage.sync.get(['apiKey']);
    if (!settings.apiKey) {
        showError('Please set your OpenAI API key in the extension popup settings first.');
        return;
    }

    // Ensure we have a valid page context
    if (!currentPageContext) {
        await loadFallbackContext();
    }

    // Add user message to chat
    addMessage(message, 'user');
    messageInput.value = '';
    messageInput.style.height = 'auto';

    // Show typing indicator
    showTypingIndicator();

    try {
        isLoading = true;
        sendButton.disabled = true;

        // Send message to background script
        const response = await chrome.runtime.sendMessage({
            action: 'sendToAI',
            message: message,
            context: currentPageContext
        });

        if (response.success) {
            hideTypingIndicator();
            addMessage(response.response, 'ai');
        } else {
            hideTypingIndicator();
            showError(response.error || 'Failed to get response from AI');
        }
    } catch (error) {
        hideTypingIndicator();
        showError('Error communicating with AI service');
        console.error('Error sending message:', error);
    } finally {
        isLoading = false;
        sendButton.disabled = false;
    }
}

// Add message to chat
function addMessage(content, sender) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const contentDiv = document.createElement('div');
    contentDiv.className = 'message-content';
    contentDiv.textContent = content;
    
    messageDiv.appendChild(contentDiv);
    chatMessages.appendChild(messageDiv);
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Show typing indicator
function showTypingIndicator() {
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message ai-message typing-indicator';
    typingDiv.id = 'typing-indicator';
    
    for (let i = 0; i < 3; i++) {
        const dot = document.createElement('div');
        dot.className = 'typing-dot';
        typingDiv.appendChild(dot);
    }
    
    chatMessages.appendChild(typingDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Hide typing indicator
function hideTypingIndicator() {
    const typingIndicator = document.getElementById('typing-indicator');
    if (typingIndicator) {
        typingIndicator.remove();
    }
}

// Show error message
function showError(message) {
    addMessage(`Error: ${message}`, 'ai');
}

