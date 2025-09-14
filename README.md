# AI Chat Assistant - Chrome Extension

A Chrome extension that allows you to chat with an AI assistant while viewing any webpage. The AI can see and understand the content of the page you're currently on, providing contextual help and answers.

## Features

- 🤖 **AI-Powered Chat**: Chat with GPT-4, GPT-3.5 Turbo, or GPT-4 Turbo
- 🌐 **Page Context Awareness**: The AI can see and understand the current webpage content
- 📱 **Modern UI**: Clean, responsive interface with typing indicators
- ⚙️ **Customizable**: Choose your preferred AI model and manage API settings
- 🔒 **Privacy-Focused**: Your API key is stored locally and never shared
- 🚀 **Easy Setup**: Simple installation and configuration process

## Installation

### Method 1: Load as Unpacked Extension (Recommended for Development)

1. **Download or Clone** this repository to your local machine
2. **Open Chrome** and navigate to `chrome://extensions/`
3. **Enable Developer Mode** by toggling the switch in the top-right corner
4. **Click "Load unpacked"** and select the folder containing the extension files
5. **Pin the extension** to your toolbar for easy access

### Method 2: Package and Install

1. **Package the extension**:
   - Go to `chrome://extensions/`
   - Enable Developer Mode
   - Click "Pack extension"
   - Select the extension folder
   - This will create a `.crx` file

2. **Install the packaged extension**:
   - Drag and drop the `.crx` file into Chrome
   - Or use the "Load unpacked" method with the extension folder

## Setup

### 1. Get Your OpenAI API Key

1. Visit [OpenAI's website](https://platform.openai.com/)
2. Sign up or log in to your account
3. Navigate to the API section
4. Create a new API key
5. Copy the key (you'll need it for the next step)

### 2. Configure the Extension

1. **Click the extension icon** in your Chrome toolbar
2. **Click "Settings"** in the popup
3. **Enter your OpenAI API key** in the provided field
4. **Select your preferred AI model**:
   - GPT-4 (recommended for best results)
   - GPT-4 Turbo (faster, good balance)
   - GPT-3.5 Turbo (fastest, most cost-effective)
5. **Click "Save Settings"**

### 3. Start Chatting!

1. **Navigate to any webpage** you want to ask questions about
2. **Click the extension icon** to open the chat interface
3. **Type your question** about the current page
4. **Press Enter** or click the send button
5. **Get AI-powered answers** based on the page content!

## Usage Examples

### E-commerce Sites
- "What are the main features of this product?"
- "How much does shipping cost?"
- "What are the customer reviews saying?"

### News Articles
- "What are the key points of this article?"
- "Who is the author and what's their background?"
- "What are the main arguments presented?"

### Documentation
- "How do I implement this feature?"
- "What are the prerequisites for this tutorial?"
- "Can you explain this code example?"

### General Web Pages
- "What is this website about?"
- "How do I contact support?"
- "What are the main navigation options?"

## File Structure

```
ExtensionApplication/
├── manifest.json          # Extension configuration
├── popup.html            # Main chat interface
├── popup.css             # Styling for the popup
├── popup.js              # Popup functionality
├── content.js            # Page content extraction
├── background.js         # API communication
├── icons/                # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md             # This file
```

## Technical Details

### How It Works

1. **Content Script** (`content.js`): Extracts page information including:
   - Page title and URL
   - Main content text
   - Headings and structure
   - Links and images
   - Form information
   - Page type detection

2. **Background Script** (`background.js`): Handles API communication:
   - Sends requests to OpenAI API
   - Manages API key and settings
   - Handles error responses

3. **Popup Interface** (`popup.html/js/css`): Provides the chat UI:
   - Message display and input
   - Settings management
   - Real-time chat experience

### Permissions

- `activeTab`: Access to the current tab's content
- `storage`: Save user settings and API key
- `host_permissions`: Access to OpenAI API endpoints

## Troubleshooting

### Common Issues

**"API key not configured" error:**
- Make sure you've entered your OpenAI API key in the settings
- Check that the API key is valid and has sufficient credits

**"API quota exceeded" error:**
- Check your OpenAI account billing
- Ensure you have sufficient credits or a valid subscription

**"Invalid API key" error:**
- Verify your API key is correct
- Make sure you copied the entire key without extra spaces

**Extension not working on some pages:**
- Some pages may block content scripts
- Try refreshing the page and opening the extension again

**No response from AI:**
- Check your internet connection
- Verify your OpenAI API key is valid
- Check the browser console for error messages

### Getting Help

1. **Check the browser console** for error messages:
   - Right-click on the extension popup
   - Select "Inspect"
   - Look for error messages in the Console tab

2. **Verify your API key**:
   - Test your API key directly with OpenAI's API
   - Ensure you have sufficient credits

3. **Check extension permissions**:
   - Go to `chrome://extensions/`
   - Find the AI Chat Assistant
   - Ensure it has the necessary permissions

## Privacy & Security

- **Your API key is stored locally** in Chrome's sync storage
- **No data is sent to third parties** except OpenAI
- **Page content is only sent to OpenAI** when you ask a question
- **No browsing history is stored** by the extension
- **You can clear your data** by removing the extension

## Cost Considerations

- **OpenAI API usage** is charged per token
- **GPT-4 is more expensive** but provides better responses
- **GPT-3.5 Turbo is more cost-effective** for simple questions
- **Monitor your usage** in your OpenAI dashboard

## Development

### Making Changes

1. **Edit the source files** as needed
2. **Reload the extension** in `chrome://extensions/`
3. **Test your changes** by opening the popup

### Adding Features

- **New AI models**: Add options to the model selector in `popup.html`
- **Enhanced context**: Modify `content.js` to extract more page information
- **UI improvements**: Update `popup.css` for styling changes
- **New functionality**: Extend `popup.js` and `background.js`

## License

This project is open source and available under the MIT License.

## Contributing

Contributions are welcome! Please feel free to submit issues, feature requests, or pull requests.

---

**Note**: This extension requires an OpenAI API key and will incur costs based on your usage. Please monitor your API usage and costs in your OpenAI dashboard.

