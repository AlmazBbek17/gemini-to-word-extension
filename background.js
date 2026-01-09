// Open Gemini when extension is installed
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Open Gemini in a new tab
    chrome.tabs.create({
      url: 'https://gemini.google.com/'
    });
    
    // Track installation
    trackInstallEvent();
  }
});

// Set uninstall URL to open feedback form when extension is removed
chrome.runtime.setUninstallURL('https://docs.google.com/forms/d/e/1FAIpQLSdoVPhq5_A4xTwj3jROoYCcsDsMfa8OZ5JfQ2TveVOziZia1w/viewform');

// Track installation to Google Analytics
async function trackInstallEvent() {
  const GA_MEASUREMENT_ID = 'G-VYPZF0LHNH';
  const GA_API_SECRET = 'tIwjaBKES8uDjjFW1DY0VA'; // Replace with your API Secret
  
  try {
    const clientId = crypto.randomUUID();
    await chrome.storage.local.set({ ga_client_id: clientId });
    
    const payload = {
      client_id: clientId,
      events: [{
        name: 'extension_installed',
        params: {
          engagement_time_msec: '100'
        }
      }]
    };

    await fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${GA_MEASUREMENT_ID}&api_secret=${GA_API_SECRET}`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  } catch (error) {
    console.error('Analytics error:', error);
  }
}