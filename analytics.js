// Google Analytics 4 tracking
const GA_MEASUREMENT_ID = 'G-VYPZF0LHNH';
const GA_API_SECRET = 'tIwjaBKES8uDjjFW1DY0VA'; // Replace with your API Secret

// Get or create unique client ID
function getClientId() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['ga_client_id'], (result) => {
      if (result.ga_client_id) {
        resolve(result.ga_client_id);
      } else {
        const newClientId = crypto.randomUUID();
        chrome.storage.local.set({ ga_client_id: newClientId });
        resolve(newClientId);
      }
    });
  });
}

// Track event to Google Analytics
async function trackEvent(eventName, params = {}) {
  try {
    const clientId = await getClientId();
    
    const payload = {
      client_id: clientId,
      events: [{
        name: eventName,
        params: {
          ...params,
          engagement_time_msec: '100'
        }
      }]
    };

    await fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${GA_MEASUREMENT_ID}&api_secret=${GA_API_SECRET}`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    console.log('Analytics event tracked:', eventName, params);
  } catch (error) {
    console.error('Analytics error:', error);
  }
}

// Export function
window.trackEvent = trackEvent;