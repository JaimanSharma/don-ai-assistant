// Background script for AI Chat Assistant

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'sendToAI') {
        handleAIRequest(request, sendResponse);
        return true; // Keep message channel open for async response
    }
});

// Handle AI request
async function handleAIRequest(request, sendResponse) {
    try {
        const { message, context } = request;
        
        // Get settings
        const settings = await chrome.storage.sync.get(['apiKey', 'model']);
        
        if (!settings.apiKey) {
            sendResponse({ success: false, error: 'API key not configured' });
            return;
        }

        // Prepare context for AI
        const contextPrompt = buildContextPrompt(context);
        const fullPrompt = `${contextPrompt}\n\nUser question: ${message}`;

        // Call OpenAI API
        const response = await callOpenAI(fullPrompt, settings.apiKey, settings.model || 'gpt-4');
        
        sendResponse({ success: true, response: response });
    } catch (error) {
        console.error('Error handling AI request:', error);
        sendResponse({ 
            success: false, 
            error: error.message || 'Failed to get response from AI' 
        });
    }
}

// Build context prompt from page information
function buildContextPrompt(context) {
    let prompt = `You are an AI assistant helping a user with questions about a webpage they are currently viewing. Here is the context about the current page:

Page Title: ${context.title || 'Unknown'}
Page URL: ${context.url || 'Unknown'}
Page Type: ${context.pageType || 'general'}`;

    if (context.summary) {
        prompt += `\nPage Summary: ${context.summary}`;
    }

    if (context.headings && context.headings.length > 0) {
        prompt += `\n\nPage Headings:`;
        context.headings.forEach(heading => {
            prompt += `\n- ${heading.level.toUpperCase()}: ${heading.text}`;
        });
    }

    if (context.content && context.content.length > 0) {
        prompt += `\n\nPage Content (first 3000 characters):\n${context.content}`;
    }

    if (context.links && context.links.length > 0) {
        prompt += `\n\nImportant Links on the page:`;
        context.links.slice(0, 10).forEach(link => {
            prompt += `\n- ${link.text}: ${link.href}`;
        });
    }

    if (context.forms && context.forms.length > 0) {
        prompt += `\n\nForms on the page:`;
        context.forms.forEach((form, index) => {
            prompt += `\nForm ${index + 1}:`;
            if (form.action) prompt += `\n  Action: ${form.action}`;
            if (form.method) prompt += `\n  Method: ${form.method}`;
            if (form.inputs.length > 0) {
                prompt += `\n  Inputs: ${form.inputs.map(input => input.name || input.placeholder || input.type).join(', ')}`;
            }
        });
    }

    prompt += `\n\nInstructions:
- Answer the user's question based on the page content and context provided
- Be helpful and specific to the current page when possible
- If the question is not related to the current page, still try to be helpful
- Keep responses concise but informative
- If you need more information about the page, ask the user for clarification
- Be friendly and conversational`;

    return prompt;
}

// Call OpenAI API
async function callOpenAI(prompt, apiKey, model = 'gpt-4') {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: model,
            messages: [
                {
                    role: 'system',
                    content: 'You are a helpful AI assistant that can see and understand web pages. You help users with questions about the content they are viewing.'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            max_tokens: 1000,
            temperature: 0.7,
            top_p: 1,
            frequency_penalty: 0,
            presence_penalty: 0
        })
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        let errorMessage = `API request failed with status ${response.status}`;
        
        if (errorData.error) {
            if (errorData.error.code === 'insufficient_quota') {
                errorMessage = 'API quota exceeded. Please check your OpenAI account billing.';
            } else if (errorData.error.code === 'invalid_api_key') {
                errorMessage = 'Invalid API key. Please check your OpenAI API key in settings.';
            } else if (errorData.error.message) {
                errorMessage = errorData.error.message;
            }
        }
        
        throw new Error(errorMessage);
    }

    const data = await response.json();
    
    if (!data.choices || data.choices.length === 0) {
        throw new Error('No response from AI');
    }

    return data.choices[0].message.content.trim();
}

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('AI Chat Assistant installed');
        
        // Open options page or show welcome message
        chrome.tabs.create({
            url: chrome.runtime.getURL('popup.html')
        });
    }
});

// Handle extension startup
chrome.runtime.onStartup.addListener(() => {
    console.log('AI Chat Assistant started');
});

