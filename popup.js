// DOM elements
const chatMessages = document.getElementById('chat-messages');
const messageInput = document.getElementById('message-input');
const sendButton = document.getElementById('send-button');
const pageTitle = document.getElementById('page-title');
const pageUrl = document.getElementById('page-url');
const settingsButton = document.getElementById('settings-button');
const settingsModal = document.getElementById('settings-modal');
const closeModal = document.getElementById('close-modal');
const saveSettings = document.getElementById('save-settings');
const apiKeyInput = document.getElementById('api-key');
const modelSelect = document.getElementById('model-select');
const pinButton = document.getElementById('pin-button');

// State
let currentPageContext = null;
let isLoading = false;
let isPinned = false;

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
    await loadSettings();
    await loadPageContext();
    await loadPinState();
    setupEventListeners();
});

// Load saved settings
async function loadSettings() {
    try {
        const result = await chrome.storage.sync.get(['apiKey', 'model']);
        if (result.apiKey) {
            apiKeyInput.value = result.apiKey;
        }
        if (result.model) {
            modelSelect.value = result.model;
        }
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

// Load pin state
async function loadPinState() {
    try {
        const result = await chrome.storage.local.get(['isPinned']);
        isPinned = result.isPinned || false;
        updatePinButton();
    } catch (error) {
        console.error('Error loading pin state:', error);
    }
}

// Save pin state
async function savePinState() {
    try {
        await chrome.storage.local.set({ isPinned: isPinned });
    } catch (error) {
        console.error('Error saving pin state:', error);
    }
}

// Update pin button appearance
function updatePinButton() {
    if (isPinned) {
        pinButton.classList.add('pinned');
        pinButton.title = 'Unpin chat (click to close)';
    } else {
        pinButton.classList.remove('pinned');
        pinButton.title = 'Keep chat open';
    }
}

// Toggle pin state
async function togglePin() {
    isPinned = !isPinned;
    updatePinButton();
    await savePinState();
    
    if (isPinned) {
        // Open the chat in a new tab to keep it persistent
        openChatInTab();
    } else {
        addMessage('Chat is unpinned. The popup will close when you click elsewhere.', 'ai');
    }
}

// Open chat in a new tab for persistent access
async function openChatInTab() {
    try {
        // Create a new tab with the chat interface
        const tab = await chrome.tabs.create({
            url: chrome.runtime.getURL('chat.html'),
            active: true
        });
        
        // Send the current context to the new tab
        setTimeout(async () => {
            try {
                await chrome.tabs.sendMessage(tab.id, {
                    action: 'setContext',
                    context: currentPageContext
                });
            } catch (error) {
                console.log('Could not send context to new tab:', error);
            }
        }, 1000);
        
        // Close the popup
        window.close();
    } catch (error) {
        console.error('Error opening chat in tab:', error);
        addMessage('Error opening persistent chat. Please try again.', 'ai');
    }
}

// Load page context from content script
async function loadPageContext() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        
        if (!tab || !tab.id) {
            throw new Error('No active tab found');
        }
        
        // Get page context from content script
        const response = await chrome.tabs.sendMessage(tab.id, { action: 'getPageContext' });
        
        if (response && response.context) {
            currentPageContext = response.context;
            pageTitle.textContent = response.context.title || 'Untitled Page';
            pageUrl.textContent = response.context.url || '';
        } else {
            // Fallback to tab info
            pageTitle.textContent = tab.title || 'Untitled Page';
            pageUrl.textContent = tab.url || '';
            currentPageContext = {
                title: tab.title || 'Untitled Page',
                url: tab.url || '',
                content: 'Page content not available',
                summary: null,
                pageType: 'general',
                timestamp: new Date().toISOString(),
                language: 'en',
                viewport: { width: 0, height: 0 }
            };
        }
    } catch (error) {
        console.error('Error loading page context:', error);
        pageTitle.textContent = 'Error loading page';
        pageUrl.textContent = '';
        
        // Set a minimal context to prevent null errors
        currentPageContext = {
            title: 'Error loading page',
            url: '',
            content: 'Unable to load page content',
            summary: null,
            pageType: 'general',
            timestamp: new Date().toISOString(),
            language: 'en',
            viewport: { width: 0, height: 0 }
        };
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

    // Settings modal
    settingsButton.addEventListener('click', () => {
        settingsModal.style.display = 'block';
    });

    closeModal.addEventListener('click', () => {
        settingsModal.style.display = 'none';
    });

    saveSettings.addEventListener('click', saveSettingsAndClose);

    // Pin button
    pinButton.addEventListener('click', togglePin);

    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === settingsModal) {
            settingsModal.style.display = 'none';
        }
    });
}

// Send message to AI
async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message || isLoading) return;

    // Ensure we have a valid page context
    if (!currentPageContext) {
        await loadPageContext();
    }

    // Check if API key is set
    const settings = await chrome.storage.sync.get(['apiKey']);
    if (!settings.apiKey) {
        showError('Please set your OpenAI API key in settings first.');
        settingsModal.style.display = 'block';
        return;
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

// Save settings
async function saveSettingsAndClose() {
    const apiKey = apiKeyInput.value.trim();
    const model = modelSelect.value;

    if (!apiKey) {
        alert('Please enter your OpenAI API key');
        return;
    }

    try {
        await chrome.storage.sync.set({
            apiKey: apiKey,
            model: model
        });
        
        settingsModal.style.display = 'none';
        
        // Show success message
        const successDiv = document.createElement('div');
        successDiv.className = 'message ai-message';
        successDiv.innerHTML = '<div class="message-content">Settings saved successfully!</div>';
        chatMessages.appendChild(successDiv);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    } catch (error) {
        console.error('Error saving settings:', error);
        alert('Failed to save settings');
    }
}
