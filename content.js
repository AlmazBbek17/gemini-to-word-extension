(function() {
  // Show success notification with rating
  function showSuccessNotification() {
    // Check if user has already rated
    const hasRated = localStorage.getItem('gemini-has-rated');
    
    // Remove existing notification if any
    const existing = document.getElementById('gemini-success-notification');
    if (existing) {
      existing.remove();
    }

    const notification = document.createElement('div');
    notification.id = 'gemini-success-notification';
    notification.innerHTML = `
      <div class="notification-header">
        <div class="notification-title">
          ✅ Download Complete!
        </div>
        <button class="notification-close">×</button>
      </div>
      <div class="notification-message">
        Your chat has been exported successfully.
      </div>
      <div class="notification-rating">
        <div class="rating-label">Rate your experience:</div>
        <div class="rating-stars">
          <span class="star" data-rating="1">★</span>
          <span class="star" data-rating="2">★</span>
          <span class="star" data-rating="3">★</span>
          <span class="star" data-rating="4">★</span>
          <span class="star" data-rating="5">★</span>
        </div>
      </div>
    `;

    document.body.appendChild(notification);

    // If user has already rated, auto-close after 4 seconds
    if (hasRated) {
      setTimeout(() => {
        if (document.getElementById('gemini-success-notification')) {
          notification.remove();
        }
      }, 4000);
    }

    // Close button
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
      notification.remove();
    });

    // Star rating
    const stars = notification.querySelectorAll('.star');
    
    stars.forEach(star => {
      // Hover effect
      star.addEventListener('mouseenter', () => {
        const rating = parseInt(star.getAttribute('data-rating'));
        stars.forEach((s, index) => {
          if (index < rating) {
            s.classList.add('active');
          } else {
            s.classList.remove('active');
          }
        });
      });

      // Click to rate
      star.addEventListener('click', () => {
        const rating = parseInt(star.getAttribute('data-rating'));
        
        // Mark stars as filled
        stars.forEach((s, index) => {
          if (index < rating) {
            s.classList.add('filled');
          } else {
            s.classList.remove('filled');
          }
        });

        // Save that user has rated
        localStorage.setItem('gemini-has-rated', 'true');
        
        // Track rating
        if (window.trackEvent) {
          trackEvent('user_rating', {
            rating: rating,
            rating_category: rating <= 3 ? 'negative' : 'positive'
          });
        }

        // Open appropriate URL based on rating
        let url;
        if (rating <= 3) {
          // Low rating: feedback form
          url = 'https://docs.google.com/forms/d/e/1FAIpQLScTu5M70OdxbeIzTxQRl_pAHqSMhSb80Zpqjwq1kA0r1ldEXg/viewform';
        } else {
          // High rating: Chrome Web Store review
          url = 'https://chromewebstore.google.com/detail/gemini-to-word/fggjheojicnhkljaoaigpnobhgojinip/reviews';
        }

        window.open(url, '_blank');
        
        // Remove notification after rating
        setTimeout(() => {
          notification.remove();
        }, 500);
      });
    });

    // Remove hover effect when mouse leaves stars area
    const starsContainer = notification.querySelector('.rating-stars');
    starsContainer.addEventListener('mouseleave', () => {
      stars.forEach(s => s.classList.remove('active'));
    });
  }
  function createDownloadButton() {
    if (document.getElementById('gemini-download-btn')) {
      return;
    }

    const button = document.createElement('button');
    button.id = 'gemini-download-btn';
    button.textContent = '📥 Download as Word';
    
    // Check if this is first time (just installed)
    const isFirstTime = !localStorage.getItem('gemini-download-used');
    
    if (isFirstTime) {
      button.classList.add('first-time');
      
      // Remove first-time class after first use
      button.addEventListener('click', () => {
        button.classList.remove('first-time');
        localStorage.setItem('gemini-download-used', 'true');
      }, { once: true });
    }
    
    document.body.appendChild(button);
    button.addEventListener('click', downloadChat);
  }

  // Extract all messages from chat
  function extractChatMessages() {
    const messages = [];
    
    console.log('Searching for Gemini messages...');
    
    // Gemini uses custom elements: user-query and model-response
    const userQueries = document.querySelectorAll('user-query');
    const modelResponses = document.querySelectorAll('model-response');
    
    console.log('User queries found:', userQueries.length);
    console.log('Model responses found:', modelResponses.length);
    
    // Collect all messages with their position on page
    const allMessages = [];
    
    // Add user messages
    userQueries.forEach(el => {
      const text = el.innerText?.trim();
      if (text && text.length > 0) {
        const position = el.getBoundingClientRect().top + window.scrollY;
        allMessages.push({
          role: 'You',
          content: text,
          position: position
        });
      }
    });
    
    // Add Gemini responses
    modelResponses.forEach(el => {
      const text = el.innerText?.trim();
      if (text && text.length > 0) {
        const position = el.getBoundingClientRect().top + window.scrollY;
        allMessages.push({
          role: 'Gemini',
          content: text,
          position: position
        });
      }
    });
    
    // Sort by position on page (top to bottom)
    allMessages.sort((a, b) => a.position - b.position);
    
    console.log('=== TOTAL messages extracted:', allMessages.length);
    allMessages.forEach((msg, i) => {
      console.log(`${i + 1}. ${msg.role}: ${msg.content.substring(0, 60)}...`);
    });
    
    return allMessages;
  }

  // Create Word document in HTML format
  function createWordDocument(messages) {
    const header = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' 
            xmlns:w='urn:schemas-microsoft-com:office:word'
            xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>Gemini Chat Export</title>
        <style>
          body { font-family: 'Google Sans', 'Segoe UI', Roboto, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 20px; }
          .message { margin-bottom: 20px; padding: 15px; border-radius: 8px; page-break-inside: avoid; }
          .user { background-color: #e8f0fe; border-left: 4px solid #4285f4; }
          .assistant { background-color: #f1f3f4; border-left: 4px solid #34a853; }
          .role { font-weight: bold; margin-bottom: 8px; color: #202124; font-size: 14px; }
          .content { white-space: pre-wrap; word-wrap: break-word; color: #3c4043; }
          h1 { color: #4285f4; border-bottom: 2px solid #4285f4; padding-bottom: 10px; }
          .meta { color: #5f6368; font-size: 12px; margin-bottom: 30px; }
        </style>
      </head>
      <body>
        <h1>Gemini AI Chat</h1>
        <div class="meta">Exported: ${new Date().toLocaleString('en-US')} | Total messages: ${messages.length}</div>
    `;
    
    let content = header;
    
    messages.forEach((msg, index) => {
      const className = msg.role === 'You' ? 'user' : 'assistant';
      const escapedContent = msg.content
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br>');
      
      content += `
        <div class='message ${className}'>
          <div class='role'>${msg.role}:</div>
          <div class='content'>${escapedContent}</div>
        </div>
      `;
    });
    
    content += '</body></html>';
    return content;
  }

  // Download file
  function downloadWordFile(content) {
    const blob = new Blob(['\ufeff', content], {
      type: 'application/msword'
    });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Gemini_Chat_${new Date().toISOString().slice(0, 10)}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // Main download function
  function downloadChat() {
    const button = document.getElementById('gemini-download-btn');
    const originalText = button.textContent;
    
    // Track button click
    if (window.trackEvent) {
      trackEvent('download_button_clicked');
    }
    
    try {
      button.textContent = '⏳ Loading...';
      button.classList.add('downloading');
      
      const messages = extractChatMessages();
      
      if (messages.length === 0) {
        button.textContent = '❌ No messages';
        button.classList.remove('downloading');
        button.classList.add('error');
        
        // Track error
        if (window.trackEvent) {
          trackEvent('download_error', { error_type: 'no_messages' });
        }
        
        console.log('Could not find messages. Check console for details.');
        
        setTimeout(() => {
          button.textContent = originalText;
          button.classList.remove('error');
        }, 3000);
        return;
      }
      
      const wordContent = createWordDocument(messages);
      downloadWordFile(wordContent);
      
      button.textContent = `✅ Done! (${messages.length})`;
      button.classList.remove('downloading');
      
      // Track successful download
      if (window.trackEvent) {
        trackEvent('download_success', {
          messages_count: messages.length
        });
      }
      
      // Show success notification with rating
      showSuccessNotification();
      
      setTimeout(() => {
        button.textContent = originalText;
      }, 2000);
      
    } catch (error) {
      console.error('Export error:', error);
      button.textContent = '❌ Error';
      button.classList.remove('downloading');
      button.classList.add('error');
      
      // Track error
      if (window.trackEvent) {
        trackEvent('download_error', {
          error_type: 'exception',
          error_message: error.message
        });
      }
      
      setTimeout(() => {
        button.textContent = originalText;
        button.classList.remove('error');
      }, 3000);
    }
  }

  // Initialize
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createDownloadButton);
  } else {
    createDownloadButton();
  }

  setTimeout(createDownloadButton, 1000);
  setTimeout(createDownloadButton, 3000);
  
  // Track page view
  if (window.trackEvent) {
    trackEvent('page_view', {
      page_title: 'Gemini Chat',
      page_location: window.location.href
    });
  }
})();