// Weather Dashboard - WeatherAPI.com Integration
// Get your free API key from: https://www.weatherapi.com/signup.aspx

const CONFIG = {
    API_KEY: 'c16e832ae8d74582be621933250911', // Replace with your actual API key
    DEFAULT_LOCATION: 'Awandi, Maharashtra, India', // Default location
    UPDATE_INTERVAL: 300000 // Update every 5 minutes (in milliseconds)
};

// Weather condition emojis
const weatherIcons = {
    'Sunny': '☀️',
    'Clear': '🌙',
    'Partly cloudy': '⛅',
    'Cloudy': '☁️',
    'Overcast': '☁️',
    'Mist': '🌫️',
    'Fog': '🌫️',
    'Light rain': '🌧️',
    'Moderate rain': '🌧️',
    'Heavy rain': '⛈️',
    'Thundery outbreaks possible': '⛈️',
    'Patchy rain possible': '🌦️',
    'Light snow': '🌨️',
    'Moderate snow': '❄️',
    'Heavy snow': '❄️'
};

// Get weather icon based on condition
function getWeatherIcon(condition) {
    for (const [key, icon] of Object.entries(weatherIcons)) {
        if (condition.toLowerCase().includes(key.toLowerCase())) {
            return icon;
        }
    }
    return '🌤️'; // Default icon
}

// Format time from 24h to 12h format
function formatTime(time24) {
    const [hours, minutes] = time24.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
}

// Get day name from date string
function getDayName(dateString) {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const date = new Date(dateString);
    return days[date.getDay()];
}

// Calculate time ago
function getTimeAgo(epochTime) {
    const now = Date.now();
    const diff = now - (epochTime * 1000);
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes === 1) return '1 minute ago';
    if (minutes < 60) return `${minutes} minutes ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours === 1) return '1 hour ago';
    return `${hours} hours ago`;
}

// Get UV Index description
function getUVDescription(uvIndex) {
    if (uvIndex <= 2) return 'Low';
    if (uvIndex <= 5) return 'Moderate';
    if (uvIndex <= 7) return 'High';
    if (uvIndex <= 10) return 'Very High';
    return 'Extreme';
}

// Get AQI description and color
function getAQIInfo(aqi) {
    const aqiValue = aqi['us-epa-index'] || 1;
    const descriptions = ['Good', 'Moderate', 'Unhealthy for Sensitive', 'Unhealthy', 'Very Unhealthy', 'Hazardous'];
    const colors = ['#0f7b6c', '#dfab01', '#e8850f', '#e03e3e', '#9b2c2c', '#742a2a'];
    
    return {
        value: aqiValue,
        description: descriptions[aqiValue - 1] || 'Good',
        color: colors[aqiValue - 1] || '#0f7b6c',
        percentage: Math.min((aqiValue / 6) * 100, 100)
    };
}

// Update current weather display
function updateCurrentWeather(data) {
    const current = data.current;
    const location = data.location;
    
    // Update location info
    document.querySelector('.location-name').textContent = location.name;
    document.querySelector('.location-detail').textContent = `${location.region}, ${location.country}`;
    document.querySelector('.last-updated').textContent = `Updated ${getTimeAgo(current.last_updated_epoch)}`;
    
    // Update temperature
    document.querySelector('.temp-value').textContent = Math.round(current.temp_c);
    document.querySelector('.temp-unit').textContent = '°C';
    document.querySelector('.condition').textContent = current.condition.text;
    document.querySelector('.feels-like').textContent = `Feels like ${Math.round(current.feelslike_c)}°C`;
    
    // Update weather icon
    document.querySelector('.weather-icon-large').textContent = getWeatherIcon(current.condition.text);
    
    // Update stats
    updateStats(current, data);
}

// Update weather statistics
function updateStats(current, data) {
    // Get all stat cards
    const statCards = document.querySelectorAll('.stat-card');
    
    if (statCards.length >= 6) {
        // Update each stat value
        statCards[0].querySelector('.stat-value').textContent = `${current.humidity}%`;
        statCards[1].querySelector('.stat-value').textContent = `${Math.round(current.wind_kph)} km/h`;
        statCards[2].querySelector('.stat-value').textContent = `${current.uv} (${getUVDescription(current.uv)})`;
        statCards[3].querySelector('.stat-value').textContent = `${Math.round(current.pressure_mb)} mb`;
        statCards[4].querySelector('.stat-value').textContent = `${current.vis_km} km`;
        statCards[5].querySelector('.stat-value').textContent = `${Math.round(current.dewpoint_c)}°C`;
    }
    
    // Update AQI if available
    if (current.air_quality) {
        const aqiInfo = getAQIInfo(current.air_quality);
        const aqiValueEl = document.querySelector('.aqi-value');
        const aqiLabelEl = document.querySelector('.aqi-label');
        const aqiFillEl = document.querySelector('.aqi-fill');
        
        if (aqiValueEl) {
            aqiValueEl.textContent = aqiInfo.value;
            aqiValueEl.style.color = aqiInfo.color;
        }
        if (aqiLabelEl) aqiLabelEl.textContent = aqiInfo.description;
        if (aqiFillEl) {
            aqiFillEl.style.width = `${aqiInfo.percentage}%`;
            aqiFillEl.style.background = `linear-gradient(90deg, ${aqiInfo.color}, #dfab01)`;
        }
    }
}

// Update 7-day forecast
function updateForecast(data) {
    const forecastDays = data.forecast.forecastday;
    const forecastCards = document.querySelectorAll('.forecast-card');
    
    forecastCards.forEach((card, index) => {
        if (index < forecastDays.length) {
            const day = forecastDays[index];
            const dayName = index === 0 ? 'Today' : getDayName(day.date);
            
            card.querySelector('.forecast-day').textContent = dayName;
            card.querySelector('.forecast-icon').textContent = getWeatherIcon(day.day.condition.text);
            card.querySelector('.temp-high').textContent = `${Math.round(day.day.maxtemp_c)}°`;
            card.querySelector('.temp-low').textContent = `${Math.round(day.day.mintemp_c)}°`;
            card.querySelector('.forecast-condition').textContent = day.day.condition.text;
        }
    });
}

// Update hourly forecast
function updateHourlyForecast(data) {
    const hourlyScroll = document.querySelector('.hourly-scroll');
    if (!hourlyScroll) return;
    
    hourlyScroll.innerHTML = '';
    
    // Get current hour
    const currentHour = new Date().getHours();
    const today = data.forecast.forecastday[0];
    const tomorrow = data.forecast.forecastday[1];
    
    // Combine today's remaining hours and tomorrow's hours
    let allHours = [];
    
    // Add remaining hours from today
    today.hour.forEach((hour, index) => {
        if (index >= currentHour) {
            allHours.push({ ...hour, isToday: true, hourIndex: index });
        }
    });
    
    // Add hours from tomorrow if needed
    if (allHours.length < 10 && tomorrow) {
        tomorrow.hour.forEach((hour, index) => {
            if (allHours.length < 10) {
                allHours.push({ ...hour, isToday: false, hourIndex: index });
            }
        });
    }
    
    // Display first 10 hours
    allHours.slice(0, 10).forEach((hour, index) => {
        const hourCard = document.createElement('div');
        hourCard.className = 'hourly-card';
        
        const timeLabel = index === 0 ? 'Now' : formatTime(hour.time.split(' ')[1]);
        
        hourCard.innerHTML = `
            <div class="hour-time">${timeLabel}</div>
            <div class="hour-icon">${getWeatherIcon(hour.condition.text)}</div>
            <div class="hour-temp">${Math.round(hour.temp_c)}°</div>
        `;
        
        hourlyScroll.appendChild(hourCard);
    });
}

// Update sunrise/sunset and moon info
function updateAdditionalInfo(data) {
    const astronomy = data.forecast.forecastday[0].astro;
    
    // Get all info-rows in the first info-card (Sunrise & Sunset)
    const infoCards = document.querySelectorAll('.info-card');
    
    if (infoCards.length >= 1) {
        const sunsetCard = infoCards[0];
        const infoRows = sunsetCard.querySelectorAll('.info-row');
        
        if (infoRows.length >= 3) {
            // Update sunrise/sunset
            const sunriseEl = infoRows[0].querySelector('.info-value');
            const sunsetEl = infoRows[1].querySelector('.info-value');
            
            if (sunriseEl) sunriseEl.textContent = astronomy.sunrise;
            if (sunsetEl) sunsetEl.textContent = astronomy.sunset;
            
            // Calculate day duration
            const sunrise = new Date(`2000-01-01 ${astronomy.sunrise}`);
            const sunset = new Date(`2000-01-01 ${astronomy.sunset}`);
            const durationMs = sunset - sunrise;
            const hours = Math.floor(durationMs / 3600000);
            const minutes = Math.floor((durationMs % 3600000) / 60000);
            
            const durationEl = infoRows[2].querySelector('.info-value');
            if (durationEl) durationEl.textContent = `${hours}h ${minutes}m`;
        }
    }
    
    // Update moon phase
    const moonPhases = {
        'New Moon': '🌑',
        'Waxing Crescent': '🌒',
        'First Quarter': '🌓',
        'Waxing Gibbous': '🌔',
        'Full Moon': '🌕',
        'Waning Gibbous': '🌖',
        'Last Quarter': '🌗',
        'Waning Crescent': '🌘'
    };
    
    const moonDisplayEl = document.querySelector('.moon-display');
    const moonInfoEl = document.querySelector('.moon-info');
    const moonDetailEl = document.querySelector('.moon-detail');
    
    if (moonDisplayEl) moonDisplayEl.textContent = moonPhases[astronomy.moon_phase] || '🌓';
    if (moonInfoEl) moonInfoEl.textContent = astronomy.moon_phase;
    if (moonDetailEl) moonDetailEl.textContent = `Illumination: ${astronomy.moon_illumination}%`;
}

// Show error message
function showError(message) {
    console.error('Weather API Error:', message);
    showNotification(`❌ ${message}`, 'error');
}

// Fetch weather data from WeatherAPI.com
async function fetchWeatherData(location = CONFIG.DEFAULT_LOCATION) {
    if (CONFIG.API_KEY === 'YOUR_API_KEY_HERE') {
        showError('Please add your WeatherAPI.com API key in weather.js');
        return Promise.reject('No API key');
    }
    
    try {
        console.log(`🌍 Fetching weather for: ${location}`);
        
        const response = await fetch(
            `https://api.weatherapi.com/v1/forecast.json?key=${CONFIG.API_KEY}&q=${location}&days=7&aqi=yes&alerts=no`
        );
        
        if (!response.ok) {
            if (response.status === 400) {
                throw new Error('Location not found. Please try a different city name.');
            }
            throw new Error(`API Error: ${response.status} - ${response.statusText}`);
        }
        
        const data = await response.json();
        
        console.log('✅ Weather data received:', data.location.name);
        
        // Update all components
        updateCurrentWeather(data);
        updateForecast(data);
        updateHourlyForecast(data);
        updateAdditionalInfo(data);
        
        return data;
        
    } catch (error) {
        showError(error.message || 'Failed to fetch weather data');
        throw error;
    }
}

// Search location functionality
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchButton = document.getElementById('searchButton');
    
    // Function to perform search
    const performSearch = async () => {
        const location = searchInput.value.trim();
        if (location) {
            showLoadingIndicator(true);
            try {
                await fetchWeatherData(location);
                // Setup card interactions after new data loads
                setupForecastCards();
                setupHourlyCards();
                showNotification(`📍 Weather updated for ${location}`, 'success');
                
                // Clear search input
                searchInput.value = '';
            } catch (error) {
                // Error already handled by fetchWeatherData
            } finally {
                showLoadingIndicator(false);
            }
        } else {
            showNotification('⚠️ Please enter a location', 'warning');
        }
    };
    
    // Search on Enter key
    if (searchInput) {
        searchInput.addEventListener('keypress', async (e) => {
            if (e.key === 'Enter') {
                await performSearch();
            }
        });
    }
    
    // Search on button click
    if (searchButton) {
        searchButton.addEventListener('click', async () => {
            await performSearch();
        });
    }
}

// Setup main weather card refresh
function setupMainWeatherCard() {
    const mainWeatherCard = document.querySelector('.main-weather');
    
    if (mainWeatherCard) {
        mainWeatherCard.style.cursor = 'pointer';
        mainWeatherCard.addEventListener('click', async () => {
            showLoadingIndicator(true);
            try {
                const currentLocation = document.querySelector('.location-name').textContent;
                await fetchWeatherData(currentLocation);
                setupForecastCards();
                setupHourlyCards();
                showNotification('🔄 Weather data refreshed!', 'success');
            } catch (error) {
                // Error already handled
            } finally {
                showLoadingIndicator(false);
            }
        });
        
        // Add tooltip
        mainWeatherCard.title = 'Click to refresh weather data';
    }
}

// Setup forecast card interactions
function setupForecastCards() {
    const forecastCards = document.querySelectorAll('.forecast-card');
    
    forecastCards.forEach((card, index) => {
        card.addEventListener('click', () => {
            const day = card.querySelector('.forecast-day').textContent;
            const condition = card.querySelector('.forecast-condition').textContent;
            const high = card.querySelector('.temp-high').textContent;
            const low = card.querySelector('.temp-low').textContent;
            
            showNotification(`📅 ${day}: ${condition} (H: ${high}, L: ${low})`, 'info');
        });
    });
}

// Setup hourly card interactions
function setupHourlyCards() {
    // This will be called after hourly cards are created
    setTimeout(() => {
        const hourlyCards = document.querySelectorAll('.hourly-card');
        
        hourlyCards.forEach((card) => {
            card.addEventListener('click', () => {
                const time = card.querySelector('.hour-time').textContent;
                const temp = card.querySelector('.hour-temp').textContent;
                
                showNotification(`⏰ ${time}: ${temp}`, 'info');
            });
        });
    }, 1000);
}

// Setup notification button
function setupNotificationButton() {
    const notificationBtn = document.querySelector('.icon-button');
    
    if (notificationBtn) {
        notificationBtn.addEventListener('click', () => {
            showNotification('🔔 Weather notifications are coming soon!', 'info');
        });
    }
}

// Show notification with different types
function showNotification(message, type = 'success') {
    const colors = {
        success: '#0f7b6c',
        error: '#e03e3e',
        info: '#2383e2',
        warning: '#dfab01'
    };
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'notification-toast';
    errorDiv.textContent = message;
    errorDiv.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${colors[type]};
        color: white;
        padding: 16px 24px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideIn 0.3s ease;
        font-size: 14px;
        font-weight: 500;
        max-width: 350px;
    `;
    
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        errorDiv.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => errorDiv.remove(), 300);
    }, 4000);
}

// Smooth scroll to section
function scrollToSection(sectionSelector, offset = 100) {
    const section = document.querySelector(sectionSelector);
    if (section) {
        const top = section.getBoundingClientRect().top + window.pageYOffset - offset;
        window.scrollTo({
            top: top,
            behavior: 'smooth'
        });
    }
}

// Highlight section temporarily
function highlightSection(sectionSelector) {
    const section = document.querySelector(sectionSelector);
    if (section) {
        section.style.transition = 'all 0.3s ease';
        section.style.transform = 'scale(1.02)';
        section.style.boxShadow = '0 0 0 4px rgba(35, 131, 226, 0.2)';
        
        setTimeout(() => {
            section.style.transform = 'scale(1)';
            section.style.boxShadow = '';
        }, 1000);
    }
}

// Setup sidebar navigation
function setupSidebarNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach((item, index) => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Remove active class from all items
            navItems.forEach(nav => nav.classList.remove('active'));
            
            // Add active class to clicked item
            item.classList.add('active');
            
            const itemText = item.querySelector('span').textContent;
            
            switch(index) {
                case 0: // Dashboard
                    // Scroll to top and show main view
                    window.scrollTo({
                        top: 0,
                        behavior: 'smooth'
                    });
                    showNotification('📊 Showing main dashboard overview', 'info');
                    break;
                    
                case 1: // Today
                    // Scroll to and highlight current weather section
                    scrollToSection('.current-weather', 80);
                    setTimeout(() => {
                        highlightSection('.main-weather');
                    }, 300);
                    showNotification('☀️ Viewing today\'s weather details', 'success');
                    break;
                    
                case 2: // Weekly
                    // Scroll to and highlight 7-day forecast
                    scrollToSection('.forecast-section', 80);
                    setTimeout(() => {
                        const forecastGrid = document.querySelector('.forecast-grid');
                        if (forecastGrid) {
                            forecastGrid.style.transition = 'all 0.3s ease';
                            forecastGrid.style.transform = 'scale(1.02)';
                            setTimeout(() => {
                                forecastGrid.style.transform = 'scale(1)';
                            }, 800);
                        }
                    }, 300);
                    showNotification('📅 Viewing 7-day forecast', 'success');
                    break;
                    
                case 3: // Locations
                    // Focus search box and show helpful message
                    const searchInput = document.querySelector('.search-box input');
                    if (searchInput) {
                        // Scroll to top first
                        window.scrollTo({
                            top: 0,
                            behavior: 'smooth'
                        });
                        
                        // Focus and highlight search box
                        setTimeout(() => {
                            searchInput.focus();
                            const searchBox = document.querySelector('.search-box');
                            if (searchBox) {
                                searchBox.style.transition = 'all 0.3s ease';
                                searchBox.style.boxShadow = '0 0 0 3px rgba(35, 131, 226, 0.3)';
                                setTimeout(() => {
                                    searchBox.style.boxShadow = '';
                                }, 1500);
                            }
                        }, 500);
                        
                        showNotification('🌍 Search for any location worldwide', 'info');
                    }
                    break;
                    
                default:
                    showNotification(`📍 ${itemText} view`, 'info');
            }
        });
    });
}

// Add loading indicator
function showLoadingIndicator(show = true) {
    let loader = document.querySelector('.loading-indicator');
    
    if (show) {
        if (!loader) {
            loader = document.createElement('div');
            loader.className = 'loading-indicator';
            loader.innerHTML = `
                <div class="loader-spinner"></div>
                <div class="loader-text">Loading weather data...</div>
            `;
            loader.style.cssText = `
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: rgba(255, 255, 255, 0.95);
                padding: 30px 40px;
                border-radius: 12px;
                box-shadow: 0 10px 40px rgba(0,0,0,0.1);
                z-index: 2000;
                text-align: center;
            `;
            document.body.appendChild(loader);
        }
        loader.style.display = 'block';
    } else {
        if (loader) {
            loader.style.display = 'none';
        }
    }
}

// Initialize dashboard
function init() {
    console.log('🌤️ Weather Dashboard Initializing...');
    
    // Setup all interactive elements
    setupSearch();
    setupNotificationButton();
    setupSidebarNavigation();
    setupMainWeatherCard();
    
    // Show loading and fetch initial data
    showLoadingIndicator(true);
    fetchWeatherData()
        .then(() => {
            // Setup card interactions after data is loaded
            setupForecastCards();
            setupHourlyCards();
            showNotification('✨ Weather dashboard loaded successfully!', 'success');
        })
        .catch(() => {
            // Error already handled
        })
        .finally(() => {
            showLoadingIndicator(false);
        });
    
    // Auto-update every 5 minutes
    setInterval(() => {
        console.log('🔄 Auto-refreshing weather data...');
        fetchWeatherData().then(() => {
            setupForecastCards();
            setupHourlyCards();
        });
    }, CONFIG.UPDATE_INTERVAL);
    
    console.log('✅ Weather Dashboard Ready!');
    console.log(`📍 Default location: ${CONFIG.DEFAULT_LOCATION}`);
    console.log(`⏰ Auto-refresh interval: ${CONFIG.UPDATE_INTERVAL / 1000}s`);
}

// Load when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// Add CSS animations and loading spinner
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
    
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
    
    .loader-spinner {
        width: 50px;
        height: 50px;
        border: 4px solid #f1f0ed;
        border-top: 4px solid #2383e2;
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin: 0 auto 20px;
    }
    
    .loader-text {
        color: #37352f;
        font-size: 14px;
        font-weight: 500;
        font-family: 'Inter', sans-serif;
    }
    
    .notification-toast {
        font-family: 'Inter', sans-serif;
    }
    
    /* Add pulse animation to weather icon */
    .weather-icon-large {
        animation: pulse 2s ease-in-out infinite;
    }
    
    @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.05); }
    }
    
    /* Hover effects for interactive elements */
    .forecast-card, .hourly-card, .stat-card, .info-card {
        cursor: pointer;
        user-select: none;
    }
    
    .forecast-card:active, .hourly-card:active {
        transform: translateY(-2px) scale(0.98);
    }
`;
document.head.appendChild(style);
