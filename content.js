// Content script to extract page context for AI chat

// Function to extract page content
function extractPageContext() {
    const context = {
        title: document.title || 'Untitled Page',
        url: window.location.href || '',
        content: '',
        headings: [],
        links: [],
        images: [],
        forms: []
    };

    // Extract main content (prioritize main, article, or content areas)
    const contentSelectors = [
        'main',
        'article',
        '[role="main"]',
        '.content',
        '.main-content',
        '#content',
        '#main',
        'body'
    ];

    let mainContent = null;
    for (const selector of contentSelectors) {
        mainContent = document.querySelector(selector);
        if (mainContent && mainContent.textContent.trim().length > 100) {
            break;
        }
    }

    if (!mainContent) {
        mainContent = document.body;
    }

    // Extract text content (limit to reasonable length)
    const textContent = mainContent.textContent || '';
    context.content = textContent.substring(0, 3000); // Limit to 3000 characters

    // Extract headings
    const headings = mainContent.querySelectorAll('h1, h2, h3, h4, h5, h6');
    context.headings = Array.from(headings).slice(0, 10).map(h => ({
        level: h.tagName.toLowerCase(),
        text: h.textContent.trim()
    }));

    // Extract important links
    const links = mainContent.querySelectorAll('a[href]');
    context.links = Array.from(links).slice(0, 20).map(link => ({
        text: link.textContent.trim(),
        href: link.href,
        title: link.title || ''
    })).filter(link => link.text && link.text.length > 0);

    // Extract images with alt text
    const images = mainContent.querySelectorAll('img[alt]');
    context.images = Array.from(images).slice(0, 10).map(img => ({
        alt: img.alt,
        src: img.src
    })).filter(img => img.alt && img.alt.length > 0);

    // Extract form information
    const forms = mainContent.querySelectorAll('form');
    context.forms = Array.from(forms).slice(0, 5).map(form => {
        const inputs = form.querySelectorAll('input, select, textarea');
        return {
            action: form.action || '',
            method: form.method || 'get',
            inputs: Array.from(inputs).map(input => ({
                type: input.type || input.tagName.toLowerCase(),
                name: input.name || '',
                placeholder: input.placeholder || '',
                required: input.required || false
            }))
        };
    });

    return context;
}

// Function to get page summary
function getPageSummary() {
    const metaDescription = document.querySelector('meta[name="description"]');
    const ogDescription = document.querySelector('meta[property="og:description"]');
    
    if (metaDescription) {
        return metaDescription.content;
    } else if (ogDescription) {
        return ogDescription.content;
    }
    
    // Fallback: get first paragraph or first few sentences
    const paragraphs = document.querySelectorAll('p');
    for (const p of paragraphs) {
        const text = p.textContent.trim();
        if (text.length > 50) {
            return text.substring(0, 200) + (text.length > 200 ? '...' : '');
        }
    }
    
    return null;
}

// Function to detect page type
function detectPageType() {
    const url = window.location.href;
    const pathname = window.location.pathname;
    
    // E-commerce
    if (url.includes('shop') || url.includes('store') || url.includes('buy') || 
        url.includes('product') || url.includes('cart') || url.includes('checkout')) {
        return 'ecommerce';
    }
    
    // News/Article
    if (url.includes('news') || url.includes('article') || url.includes('blog') ||
        document.querySelector('article') || document.querySelector('.article')) {
        return 'article';
    }
    
    // Documentation
    if (url.includes('docs') || url.includes('documentation') || url.includes('help') ||
        url.includes('guide') || url.includes('tutorial')) {
        return 'documentation';
    }
    
    // Social Media
    if (url.includes('twitter.com') || url.includes('facebook.com') || 
        url.includes('instagram.com') || url.includes('linkedin.com')) {
        return 'social';
    }
    
    // Video
    if (url.includes('youtube.com') || url.includes('vimeo.com') || 
        document.querySelector('video')) {
        return 'video';
    }
    
    // Search
    if (url.includes('google.com/search') || url.includes('bing.com/search') ||
        document.querySelector('input[type="search"]')) {
        return 'search';
    }
    
    return 'general';
}

// Enhanced context extraction
function getEnhancedContext() {
    const basicContext = extractPageContext();
    const summary = getPageSummary();
    const pageType = detectPageType();
    
    return {
        ...basicContext,
        summary: summary,
        pageType: pageType,
        timestamp: new Date().toISOString(),
        language: document.documentElement.lang || 'en',
        viewport: {
            width: window.innerWidth,
            height: window.innerHeight
        }
    };
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getPageContext') {
        try {
            const context = getEnhancedContext();
            sendResponse({ context: context });
        } catch (error) {
            console.error('Error extracting page context:', error);
            // Return a basic context even if extraction fails
            sendResponse({ 
                context: {
                    title: document.title || 'Untitled Page',
                    url: window.location.href || '',
                    content: 'Page content extraction failed',
                    summary: null,
                    pageType: 'general',
                    timestamp: new Date().toISOString(),
                    language: 'en',
                    viewport: { width: window.innerWidth, height: window.innerHeight }
                }
            });
        }
    }
    return true; // Keep message channel open for async response
});

// Initialize content script
(function() {
    // Add a small delay to ensure page is fully loaded
    setTimeout(() => {
        console.log('AI Chat Assistant content script loaded');
    }, 1000);
})();
