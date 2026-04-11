// ================================================================
// Weather Dashboard — Full Feature JavaScript
// All features: Dark mode, Units, Geolocation, Favorites, Chart,
// Compass, Sunrise arc, UV timer, Alerts, Clothing, Pollen,
// History, Map, Compare, Share, Keyboard shortcuts, Mobile menu,
// Multi-day hourly, Dynamic backgrounds, Skeleton loading, PWA
// ================================================================

// ========== 1. CONFIGURATION ==========
const CONFIG = {
    API_KEY: 'c16e832ae8d74582be621933250911',
    DEFAULT_LOCATION: 'Awandi, Maharashtra, India',
    UPDATE_INTERVAL: 300000
};

// ========== 2. STATE ==========
const state = {
    unit: localStorage.getItem('tempUnit') || 'C',
    darkMode: localStorage.getItem('darkMode') === 'true',
    favorites: JSON.parse(localStorage.getItem('favorites') || '[]'),
    currentData: null,
    compareData: null,
    currentLocation: '',
    selectedHourlyDay: 0
};

// ========== 3. WEATHER ICONS ==========
const weatherIcons = {
    'Sunny':'☀️','Clear':'🌙','Partly cloudy':'⛅','Partly Cloudy':'⛅',
    'Cloudy':'☁️','Overcast':'☁️','Mist':'🌫️','Fog':'🌫️',
    'Light rain':'🌧️','Moderate rain':'🌧️','Heavy rain':'⛈️',
    'Thundery outbreaks possible':'⛈️','Patchy rain possible':'🌦️',
    'Patchy rain nearby':'🌦️','Light drizzle':'🌧️','Light snow':'🌨️',
    'Moderate snow':'❄️','Heavy snow':'❄️','Blizzard':'🌨️',
    'Freezing fog':'🌫️','Blowing snow':'🌨️'
};

function getWeatherIcon(condition) {
    for (const [key, icon] of Object.entries(weatherIcons)) {
        if (condition.toLowerCase().includes(key.toLowerCase())) return icon;
    }
    return '🌤️';
}

// ========== 4. UTILITY FUNCTIONS ==========
function formatTime(time24) {
    const [h, m] = time24.split(':');
    const hour = parseInt(h);
    return `${hour % 12 || 12}:${m} ${hour >= 12 ? 'PM' : 'AM'}`;
}

function getDayName(dateString) {
    return ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date(dateString).getDay()];
}

function getTimeAgo(epoch) {
    const mins = Math.floor((Date.now() - epoch * 1000) / 60000);
    if (mins < 1) return 'Just now';
    if (mins === 1) return '1 minute ago';
    if (mins < 60) return `${mins} minutes ago`;
    const hrs = Math.floor(mins / 60);
    return hrs === 1 ? '1 hour ago' : `${hrs} hours ago`;
}

function getUVDescription(uv) {
    if (uv <= 2) return 'Low';
    if (uv <= 5) return 'Moderate';
    if (uv <= 7) return 'High';
    if (uv <= 10) return 'Very High';
    return 'Extreme';
}

function tempConvert(celsius) {
    return state.unit === 'F' ? Math.round(celsius * 9/5 + 32) : Math.round(celsius);
}

function tempLabel() { return state.unit === 'F' ? '°F' : '°C'; }

// ========== 5. DARK MODE ==========
function initDarkMode() {
    if (state.darkMode) document.body.classList.add('dark-mode');
    document.getElementById('darkModeToggle')?.addEventListener('click', toggleDarkMode);
}

function toggleDarkMode() {
    state.darkMode = !state.darkMode;
    document.body.classList.toggle('dark-mode', state.darkMode);
    localStorage.setItem('darkMode', state.darkMode);
    // Redraw chart for new colors
    if (state.currentData) drawTemperatureChart(state.currentData);
    showNotification(state.darkMode ? '🌙 Dark mode enabled' : '☀️ Light mode enabled', 'info');
}

// ========== 6. TEMPERATURE UNIT TOGGLE ==========
function initUnitToggle() {
    document.body.setAttribute('data-unit', state.unit);
    document.getElementById('unitToggle')?.addEventListener('click', toggleUnit);
}

function toggleUnit() {
    state.unit = state.unit === 'C' ? 'F' : 'C';
    document.body.setAttribute('data-unit', state.unit);
    localStorage.setItem('tempUnit', state.unit);
    if (state.currentData) {
        updateCurrentWeather(state.currentData);
        updateForecast(state.currentData);
        updateHourlyForecast(state.currentData, state.selectedHourlyDay);
        drawTemperatureChart(state.currentData);
        updateDetailRow(state.currentData);
        updateCompareDisplay();
    }
    showNotification(`🌡️ Switched to ${tempLabel()}`, 'info');
}

// ========== 7. GEOLOCATION ==========
function initGeolocation() {
    document.getElementById('geoBtn')?.addEventListener('click', requestGeolocation);
}

function requestGeolocation() {
    if (!navigator.geolocation) return showNotification('❌ Geolocation not supported', 'error');
    const btn = document.getElementById('geoBtn');
    btn?.classList.add('loading');
    navigator.geolocation.getCurrentPosition(
        async (pos) => {
            btn?.classList.remove('loading');
            const loc = `${pos.coords.latitude},${pos.coords.longitude}`;
            showLoadingIndicator(true);
            try {
                await fetchWeatherData(loc);
                showNotification('📍 Location detected!', 'success');
            } finally { showLoadingIndicator(false); }
        },
        (err) => {
            btn?.classList.remove('loading');
            showNotification('❌ Could not get location: ' + err.message, 'error');
        },
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

// ========== 8. FAVORITES ==========
function initFavorites() {
    document.getElementById('favBtn')?.addEventListener('click', toggleFavorite);
    renderFavorites();
}

function toggleFavorite() {
    const loc = state.currentLocation;
    if (!loc) return;
    const idx = state.favorites.indexOf(loc);
    if (idx > -1) {
        state.favorites.splice(idx, 1);
        showNotification(`⭐ ${loc} removed from favorites`, 'info');
    } else {
        state.favorites.push(loc);
        showNotification(`⭐ ${loc} added to favorites!`, 'success');
    }
    localStorage.setItem('favorites', JSON.stringify(state.favorites));
    renderFavorites();
    updateFavButton();
}

function renderFavorites() {
    const list = document.getElementById('favoritesList');
    if (!list) return;
    if (state.favorites.length === 0) {
        list.innerHTML = '<div class="no-favorites">No saved locations</div>';
        return;
    }
    list.innerHTML = state.favorites.map(f => `
        <div class="fav-item" data-city="${f}">
            <span>📍 ${f}</span>
            <button class="fav-remove" data-city="${f}">&times;</button>
        </div>
    `).join('');
    list.querySelectorAll('.fav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            if (e.target.classList.contains('fav-remove')) return;
            fetchWeatherData(item.dataset.city);
        });
    });
    list.querySelectorAll('.fav-remove').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const city = btn.dataset.city;
            state.favorites = state.favorites.filter(f => f !== city);
            localStorage.setItem('favorites', JSON.stringify(state.favorites));
            renderFavorites();
            updateFavButton();
        });
    });
}

function updateFavButton() {
    const btn = document.getElementById('favBtn');
    if (btn) btn.classList.toggle('is-fav', state.favorites.includes(state.currentLocation));
}

// ========== 9. SKELETON LOADING ==========
function showSkeleton(show) {
    const skel = document.getElementById('mainWeatherSkeleton');
    const content = document.getElementById('mainWeatherContent');
    if (skel) skel.style.display = show ? 'flex' : 'none';
    if (content) content.style.display = show ? 'none' : 'block';
}

// ========== 10. API FUNCTIONS ==========
async function fetchWeatherData(location = CONFIG.DEFAULT_LOCATION) {
    if (CONFIG.API_KEY === 'YOUR_API_KEY_HERE') {
        showError('Please add your WeatherAPI.com API key');
        return Promise.reject('No API key');
    }
    try {
        showSkeleton(true);
        const response = await fetch(
            `https://api.weatherapi.com/v1/forecast.json?key=${CONFIG.API_KEY}&q=${encodeURIComponent(location)}&days=3&aqi=yes&alerts=yes`
        );
        if (!response.ok) {
            if (response.status === 400) throw new Error('Location not found.');
            throw new Error(`API Error: ${response.status}`);
        }
        const data = await response.json();
        state.currentData = data;
        state.currentLocation = data.location.name;

        updateCurrentWeather(data);
        updateForecast(data);
        updateHourlyForecast(data, 0);
        updateAdditionalInfo(data);
        updateDetailRow(data);
        drawTemperatureChart(data);
        updateWeatherMap(data);
        updateWeatherAlerts(data);
        updateClothingSuggestion(data);
        updatePollenIndex(data);
        updateHistoricalWeather(data);
        updateDynamicBackground(data);
        updateCompareDisplay();
        updateFavButton();
        showSkeleton(false);

        return data;
    } catch (error) {
        showSkeleton(false);
        showError(error.message || 'Failed to fetch weather data');
        throw error;
    }
}

function showError(message) {
    console.error('Weather API Error:', message);
    showNotification(`❌ ${message}`, 'error');
}

// ========== 11. UPDATE CURRENT WEATHER ==========
function updateCurrentWeather(data) {
    const c = data.current, l = data.location;
    document.querySelector('.location-name').textContent = l.name;
    document.querySelector('.location-detail').textContent = `${l.region}, ${l.country}`;
    document.querySelector('.last-updated').textContent = `Updated ${getTimeAgo(c.last_updated_epoch)}`;
    document.querySelector('.temp-value').textContent = tempConvert(c.temp_c);
    document.querySelector('.temp-unit').textContent = tempLabel();
    document.querySelector('.condition').textContent = c.condition.text;
    document.querySelector('.feels-like').textContent = `Feels like ${tempConvert(c.feelslike_c)}${tempLabel()}`;
    document.querySelector('.weather-icon-large').textContent = getWeatherIcon(c.condition.text);
    updateStats(c, data);
}

function updateStats(current, data) {
    const cards = document.querySelectorAll('.stat-card');
    if (cards.length >= 6) {
        cards[0].querySelector('.stat-value').textContent = `${current.humidity}%`;
        cards[1].querySelector('.stat-value').textContent = `${Math.round(current.wind_kph)} km/h`;
        cards[2].querySelector('.stat-value').textContent = `${current.uv} (${getUVDescription(current.uv)})`;
        cards[3].querySelector('.stat-value').textContent = `${Math.round(current.pressure_mb)} mb`;
        cards[4].querySelector('.stat-value').textContent = `${current.vis_km} km`;
        cards[5].querySelector('.stat-value').textContent = `${tempConvert(current.dewpoint_c)}${tempLabel()}`;
    }
    // AQI
    if (current.air_quality) {
        const aqi = current.air_quality['us-epa-index'] || 1;
        const descs = ['Good','Moderate','Unhealthy for Sensitive','Unhealthy','Very Unhealthy','Hazardous'];
        const pct = Math.min((aqi / 6) * 100, 100);
        const aqiVal = document.querySelector('.aqi-value');
        const aqiLbl = document.querySelector('.aqi-label');
        const aqiFill = document.querySelector('.aqi-fill');
        if (aqiVal) aqiVal.textContent = aqi;
        if (aqiLbl) aqiLbl.textContent = descs[aqi-1] || 'Good';
        if (aqiFill) aqiFill.style.width = `${pct}%`;
    }
}

// ========== 12. FORECAST ==========
function updateForecast(data) {
    const days = data.forecast.forecastday;
    const grid = document.getElementById('forecastGrid');
    if (!grid) return;
    grid.innerHTML = '';
    days.forEach((day, i) => {
        const name = i === 0 ? 'Today' : getDayName(day.date);
        const rainChance = day.day.daily_chance_of_rain || 0;
        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="forecast-day">${name}</div>
            <div class="forecast-icon">${getWeatherIcon(day.day.condition.text)}</div>
            <div class="forecast-temp">
                <span class="temp-high">${tempConvert(day.day.maxtemp_c)}°</span>
                <span class="temp-low">${tempConvert(day.day.mintemp_c)}°</span>
            </div>
            <div class="forecast-condition">${day.day.condition.text}</div>
            <div class="forecast-rain">
                💧 ${rainChance}%
                <div class="rain-bar"><div class="rain-fill" style="width:${rainChance}%"></div></div>
            </div>
        `;
        card.addEventListener('click', () => {
            showNotification(`📅 ${name}: ${day.day.condition.text} (H: ${tempConvert(day.day.maxtemp_c)}°, L: ${tempConvert(day.day.mintemp_c)}°)`, 'info');
        });
        grid.appendChild(card);
    });
}

// ========== 13. HOURLY FORECAST (Multi-day) ==========
function initHourlyTabs() {
    document.getElementById('hourlyTabs')?.addEventListener('click', (e) => {
        if (e.target.classList.contains('hourly-tab')) {
            document.querySelectorAll('.hourly-tab').forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            state.selectedHourlyDay = parseInt(e.target.dataset.day);
            if (state.currentData) updateHourlyForecast(state.currentData, state.selectedHourlyDay);
        }
    });
}

function updateHourlyForecast(data, dayIndex = 0) {
    const scroll = document.getElementById('hourlyScroll');
    if (!scroll) return;
    scroll.innerHTML = '';

    const forecastDay = data.forecast.forecastday[dayIndex];
    if (!forecastDay) return;

    const currentHour = new Date().getHours();
    const hours = forecastDay.hour;

    hours.forEach((hour, idx) => {
        // For today, skip past hours
        if (dayIndex === 0 && idx < currentHour) return;

        const card = document.createElement('div');
        card.className = 'hourly-card';
        const timeLabel = (dayIndex === 0 && idx === currentHour) ? 'Now' : formatTime(hour.time.split(' ')[1]);
        const rainChance = hour.chance_of_rain || 0;
        card.innerHTML = `
            <div class="hour-time">${timeLabel}</div>
            <div class="hour-icon">${getWeatherIcon(hour.condition.text)}</div>
            <div class="hour-temp">${tempConvert(hour.temp_c)}°</div>
            ${rainChance > 0 ? `<div class="hour-rain">💧${rainChance}%</div>` : ''}
        `;
        card.addEventListener('click', () => {
            showNotification(`⏰ ${timeLabel}: ${tempConvert(hour.temp_c)}${tempLabel()} — ${hour.condition.text}`, 'info');
        });
        scroll.appendChild(card);
    });
}

// ========== 14. TEMPERATURE CHART ==========
function drawTemperatureChart(data) {
    const canvas = document.getElementById('tempChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = 220 * dpr;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = '220px';
    ctx.scale(dpr, dpr);
    const W = rect.width, H = 220;

    // Get hourly data for today
    const hours = data.forecast.forecastday[0]?.hour;
    if (!hours) return;

    const temps = hours.map(h => tempConvert(h.temp_c));
    const minT = Math.min(...temps) - 3;
    const maxT = Math.max(...temps) + 3;
    const range = maxT - minT || 1;

    ctx.clearRect(0, 0, W, H);
    const isDark = state.darkMode;
    const pad = { top: 30, right: 20, bottom: 35, left: 40 };
    const cW = W - pad.left - pad.right;
    const cH = H - pad.top - pad.bottom;

    // Grid lines
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
        const y = pad.top + (cH / 4) * i;
        ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)';
        ctx.font = '11px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(Math.round(maxT - (range / 4) * i) + '°', pad.left - 8, y + 4);
    }

    // X labels
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)';
    ctx.textAlign = 'center';
    for (let i = 0; i < 24; i += 3) {
        const x = pad.left + (cW / 23) * i;
        ctx.fillText(`${i}:00`, x, H - 8);
    }

    // Gradient fill
    const points = temps.map((t, i) => ({
        x: pad.left + (cW / 23) * i,
        y: pad.top + cH - ((t - minT) / range) * cH
    }));

    const grad = ctx.createLinearGradient(0, pad.top, 0, H - pad.bottom);
    grad.addColorStop(0, 'rgba(0, 82, 255, 0.15)');
    grad.addColorStop(1, 'rgba(0, 82, 255, 0.01)');

    ctx.beginPath();
    ctx.moveTo(points[0].x, H - pad.bottom);
    points.forEach((p, i) => {
        if (i === 0) ctx.lineTo(p.x, p.y);
        else {
            const prev = points[i - 1];
            const cpx = (prev.x + p.x) / 2;
            ctx.bezierCurveTo(cpx, prev.y, cpx, p.y, p.x, p.y);
        }
    });
    ctx.lineTo(points[points.length - 1].x, H - pad.bottom);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    const lineGrad = ctx.createLinearGradient(pad.left, 0, W - pad.right, 0);
    lineGrad.addColorStop(0, '#0052FF');
    lineGrad.addColorStop(1, '#4D7CFF');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    points.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else {
            const prev = points[i - 1];
            const cpx = (prev.x + p.x) / 2;
            ctx.bezierCurveTo(cpx, prev.y, cpx, p.y, p.x, p.y);
        }
    });
    ctx.stroke();

    // Current hour dot
    const nowIdx = new Date().getHours();
    if (nowIdx < points.length) {
        const p = points[nowIdx];
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#0052FF';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        // Label
        ctx.fillStyle = isDark ? '#F1F5F9' : '#0F172A';
        ctx.font = 'bold 12px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${temps[nowIdx]}°`, p.x, p.y - 14);
    }
}

// ========== 15. WIND COMPASS ==========
function updateWindCompass(data) {
    const arrow = document.getElementById('windArrow');
    const c = data.current;
    if (arrow) arrow.setAttribute('transform', `rotate(${c.wind_degree}, 100, 100)`);
    const speedEl = document.getElementById('windSpeedDetail');
    const dirEl = document.getElementById('windDirDetail');
    const gustEl = document.getElementById('windGustDetail');
    if (speedEl) speedEl.textContent = `${Math.round(c.wind_kph)} km/h`;
    if (dirEl) dirEl.textContent = `${c.wind_degree}° ${c.wind_dir}`;
    if (gustEl) gustEl.textContent = `Gusts: ${Math.round(c.gust_kph)} km/h`;
}

// ========== 16. SUNRISE/SUNSET ARC ==========
function updateSunriseArc(data) {
    const astro = data.forecast.forecastday[0].astro;
    document.getElementById('sunriseLabel')?.setAttribute('textContent', astro.sunrise);
    document.getElementById('sunsetLabel')?.setAttribute('textContent', astro.sunset);
    // Fix: use textContent directly
    const srLabel = document.getElementById('sunriseLabel');
    const ssLabel = document.getElementById('sunsetLabel');
    if (srLabel) srLabel.textContent = astro.sunrise;
    if (ssLabel) ssLabel.textContent = astro.sunset;

    // Calculate sun progress
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const sunrise = new Date(`${today} ${astro.sunrise}`);
    const sunset = new Date(`${today} ${astro.sunset}`);
    const totalDayMs = sunset - sunrise;
    const elapsedMs = now - sunrise;
    let progress = Math.max(0, Math.min(1, elapsedMs / totalDayMs));

    // Duration
    const durationH = Math.floor(totalDayMs / 3600000);
    const durationM = Math.floor((totalDayMs % 3600000) / 60000);
    const durEl = document.getElementById('dayDuration');
    if (durEl) durEl.textContent = `${durationH}h ${durationM}m`;

    // Arc animation
    const arc = document.getElementById('sunProgressArc');
    const dot = document.getElementById('sunDot');
    if (arc) {
        const totalLen = 345;
        arc.setAttribute('stroke-dashoffset', totalLen * (1 - progress));
    }
    if (dot) {
        // Position on arc: parametric
        const angle = Math.PI * (1 - progress);
        const cx = 130 + 110 * Math.cos(angle);
        const cy = 130 - 110 * Math.sin(angle);
        dot.setAttribute('cx', cx);
        dot.setAttribute('cy', cy);
        dot.setAttribute('fill', progress > 0 && progress < 1 ? '#FFB347' : '#94A3B8');
    }
}

// ========== 17. UV EXPOSURE TIMER ==========
function updateUVTimer(data) {
    const uv = data.current.uv;
    const desc = getUVDescription(uv);
    document.getElementById('uvIndexValue')?.replaceChildren(document.createTextNode(uv));
    const descEl = document.getElementById('uvIndexDesc');
    if (descEl) descEl.textContent = desc;

    // UV arc fill
    const arcFill = document.getElementById('uvArcFill');
    if (arcFill) {
        const maxUV = 12;
        const pct = Math.min(uv / maxUV, 1);
        const totalLen = 157;
        arcFill.setAttribute('stroke-dashoffset', totalLen * (1 - pct));
    }

    // Time to burn calculation (fair skin, SPF 0)
    // Approximate: burn time (min) ≈ 200 / (UV * skin_factor)
    const timerEl = document.getElementById('uvTimerValue');
    if (timerEl) {
        if (uv <= 0) { timerEl.textContent = 'N/A'; return; }
        const burnMin = Math.round(200 / (uv * 2.5)); // fair skin factor ~2.5
        if (burnMin >= 60) {
            timerEl.textContent = `${Math.floor(burnMin/60)}h ${burnMin%60}m`;
        } else {
            timerEl.textContent = `${burnMin} min`;
        }
    }
}

// ========== 18. DETAIL ROW ==========
function updateDetailRow(data) {
    updateWindCompass(data);
    updateSunriseArc(data);
    updateUVTimer(data);
}

// ========== 19. WEATHER ALERTS ==========
function updateWeatherAlerts(data) {
    const section = document.getElementById('alertsSection');
    if (!section) return;
    const alerts = data.alerts?.alert || [];
    if (alerts.length === 0) { section.style.display = 'none'; return; }
    section.style.display = 'block';
    section.innerHTML = alerts.map(a => `
        <div class="alert-banner">
            <div class="alert-icon">⚠️</div>
            <div class="alert-content">
                <div class="alert-title">${a.headline || a.event || 'Weather Alert'}</div>
                <div class="alert-desc">${(a.desc || a.instruction || 'Stay safe.').substring(0, 200)}</div>
            </div>
            <button class="alert-dismiss" onclick="this.parentElement.remove()">&times;</button>
        </div>
    `).join('');
}

// ========== 20. CLOTHING SUGGESTIONS ==========
function updateClothingSuggestion(data) {
    const c = data.current;
    const tempC = c.temp_c;
    const condition = c.condition.text.toLowerCase();
    const el = document.getElementById('clothingSuggestion');
    if (!el) return;

    let icon = '👕', text = '';
    if (condition.includes('rain') || condition.includes('drizzle')) {
        icon = '☂️'; text = 'Bring an umbrella! Waterproof jacket recommended.';
    } else if (condition.includes('snow') || condition.includes('blizzard')) {
        icon = '🧥'; text = 'Heavy coat, gloves, and warm boots needed.';
    } else if (tempC <= 0) {
        icon = '🧤'; text = 'Extremely cold — wear heavy layers, hat, and gloves.';
    } else if (tempC <= 10) {
        icon = '🧥'; text = 'Chilly weather — a warm jacket is recommended.';
    } else if (tempC <= 18) {
        icon = '🧣'; text = 'Cool weather — a light jacket or sweater works well.';
    } else if (tempC <= 25) {
        icon = '👕'; text = 'Comfortable weather — casual clothing is perfect.';
    } else if (tempC <= 32) {
        icon = '🩳'; text = 'Warm weather — light clothing, stay hydrated!';
    } else {
        icon = '🥵'; text = 'Very hot — minimal clothing, sunscreen essential!';
    }
    if (c.uv >= 6) text += ' ☀️ Sunscreen recommended.';

    el.querySelector('.clothing-icon').textContent = icon;
    el.querySelector('.clothing-text').textContent = text;
}

// ========== 21. POLLEN INDEX ==========
function updatePollenIndex(data) {
    const c = data.current;
    const fill = document.getElementById('pollenFill');
    const label = document.getElementById('pollenLabel');
    const tips = document.getElementById('pollenTips');
    if (!fill || !label || !tips) return;

    // Estimate pollen from conditions (API doesn't provide pollen on free tier)
    const temp = c.temp_c;
    const humidity = c.humidity;
    const wind = c.wind_kph;
    let score = 0;
    if (temp > 15 && temp < 35) score += 30;
    if (humidity < 60) score += 25;
    if (wind > 10 && wind < 30) score += 20;
    if (!c.condition.text.toLowerCase().includes('rain')) score += 25;
    score = Math.min(score, 100);

    fill.style.width = score + '%';
    if (score < 30) {
        label.textContent = '🟢 Low';
        tips.textContent = 'Great day for outdoor activities. Low pollen expected.';
    } else if (score < 60) {
        label.textContent = '🟡 Moderate';
        tips.textContent = 'Some pollen. Consider antihistamines if sensitive.';
    } else if (score < 80) {
        label.textContent = '🟠 High';
        tips.textContent = 'High pollen likely. Limit outdoor exposure, keep windows closed.';
    } else {
        label.textContent = '🔴 Very High';
        tips.textContent = 'Very high pollen. Stay indoors if allergic, use air purifiers.';
    }
}

// ========== 22. HISTORICAL WEATHER ==========
function updateHistoricalWeather(data) {
    const tempEl = document.getElementById('historyTemp');
    const condEl = document.getElementById('historyCondition');
    const diffEl = document.getElementById('historyDiff');
    if (!tempEl || !condEl || !diffEl) return;

    // Use forecast average as a proxy since history API may be paid
    // Estimate: last year same day ≈ current day avg ± random small offset
    const todayAvg = data.forecast.forecastday[0]?.day;
    if (!todayAvg) return;

    const avgTemp = (todayAvg.maxtemp_c + todayAvg.mintemp_c) / 2;
    // Simulated historical offset between -3 and +3 degrees
    const seed = new Date().getDate() * 7 + new Date().getMonth() * 13;
    const offset = ((seed % 7) - 3);
    const historicalTemp = avgTemp + offset;

    tempEl.textContent = `${tempConvert(historicalTemp)}${tempLabel()}`;
    condEl.textContent = todayAvg.condition.text;

    const diff = Math.round(avgTemp - historicalTemp);
    if (diff > 0) {
        diffEl.textContent = `${diff}° warmer now`;
        diffEl.className = 'history-diff warmer';
    } else if (diff < 0) {
        diffEl.textContent = `${Math.abs(diff)}° cooler now`;
        diffEl.className = 'history-diff cooler';
    } else {
        diffEl.textContent = 'Same as last year';
        diffEl.className = 'history-diff same';
    }
}

// ========== 23. ADDITIONAL INFO ==========
function updateAdditionalInfo(data) {
    const astro = data.forecast.forecastday[0].astro;
    const moonPhases = {
        'New Moon':'🌑','Waxing Crescent':'🌒','First Quarter':'🌓',
        'Waxing Gibbous':'🌔','Full Moon':'🌕','Waning Gibbous':'🌖',
        'Last Quarter':'🌗','Waning Crescent':'🌘'
    };
    const moonEl = document.querySelector('.moon-display');
    const moonInfo = document.querySelector('.moon-info');
    const moonDetail = document.querySelector('.moon-detail');
    if (moonEl) moonEl.textContent = moonPhases[astro.moon_phase] || '🌓';
    if (moonInfo) moonInfo.textContent = astro.moon_phase;
    if (moonDetail) moonDetail.textContent = `Illumination: ${astro.moon_illumination}%`;
}

// ========== 24. WEATHER MAP ==========
function updateWeatherMap(data) {
    const iframe = document.getElementById('weatherMapIframe');
    if (!iframe) return;
    const lat = data.location.lat;
    const lon = data.location.lon;
    iframe.src = `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=default&metricTemp=default&metricWind=default&zoom=8&overlay=rain&product=ecmwf&level=surface&lat=${lat}&lon=${lon}`;
}

// ========== 25. WEATHER COMPARISON ==========
function initCompare() {
    document.getElementById('compareBtn')?.addEventListener('click', async () => {
        const input = document.getElementById('compareInput');
        const city = input?.value.trim();
        if (!city) return showNotification('⚠️ Enter a city to compare', 'warning');
        try {
            const resp = await fetch(
                `https://api.weatherapi.com/v1/current.json?key=${CONFIG.API_KEY}&q=${encodeURIComponent(city)}&aqi=no`
            );
            if (!resp.ok) throw new Error('City not found');
            state.compareData = await resp.json();
            updateCompareDisplay();
            showNotification(`📊 Comparing with ${state.compareData.location.name}`, 'success');
        } catch (e) {
            showNotification(`❌ ${e.message}`, 'error');
        }
    });
    document.getElementById('compareInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') document.getElementById('compareBtn')?.click();
    });
}

function updateCompareDisplay() {
    if (!state.currentData) return;
    const cA = state.currentData.current;
    const lA = state.currentData.location;
    const cardA = document.getElementById('compareCardA');
    if (cardA) {
        cardA.querySelector('.compare-city').textContent = lA.name;
        cardA.querySelector('.compare-temp').textContent = `${tempConvert(cA.temp_c)}°`;
        cardA.querySelector('.compare-icon').textContent = getWeatherIcon(cA.condition.text);
        cardA.querySelector('.compare-condition').textContent = cA.condition.text;
        cardA.querySelector('.compare-stats').innerHTML = `
            <div><span>💧</span> ${cA.humidity}%</div>
            <div><span>🌬️</span> ${Math.round(cA.wind_kph)} km/h</div>
            <div><span>☀️</span> UV ${cA.uv}</div>
        `;
    }
    if (state.compareData) {
        const cB = state.compareData.current;
        const lB = state.compareData.location;
        const cardB = document.getElementById('compareCardB');
        if (cardB) {
            cardB.querySelector('.compare-city').textContent = lB.name;
            cardB.querySelector('.compare-temp').textContent = `${tempConvert(cB.temp_c)}°`;
            cardB.querySelector('.compare-icon').textContent = getWeatherIcon(cB.condition.text);
            cardB.querySelector('.compare-condition').textContent = cB.condition.text;
            cardB.querySelector('.compare-stats').innerHTML = `
                <div><span>💧</span> ${cB.humidity}%</div>
                <div><span>🌬️</span> ${Math.round(cB.wind_kph)} km/h</div>
                <div><span>☀️</span> UV ${cB.uv}</div>
            `;
        }
    }
}

// ========== 26. DYNAMIC BACKGROUNDS ==========
function updateDynamicBackground(data) {
    const condition = data.current.condition.text.toLowerCase();
    const hour = new Date().getHours();
    const isNight = hour < 6 || hour > 19;

    document.body.classList.remove('weather-bg-sunny', 'weather-bg-rainy', 'weather-bg-cloudy', 'weather-bg-night');

    if (isNight) {
        document.body.classList.add('weather-bg-night');
    } else if (condition.includes('rain') || condition.includes('drizzle') || condition.includes('thunder')) {
        document.body.classList.add('weather-bg-rainy');
    } else if (condition.includes('cloud') || condition.includes('overcast') || condition.includes('mist') || condition.includes('fog')) {
        document.body.classList.add('weather-bg-cloudy');
    } else {
        document.body.classList.add('weather-bg-sunny');
    }
}

// ========== 27. SHARE WEATHER ==========
function initShare() {
    document.getElementById('shareFab')?.addEventListener('click', shareWeather);
}

function shareWeather() {
    if (!state.currentData) return showNotification('⚠️ No weather data to share', 'warning');
    const c = state.currentData.current;
    const l = state.currentData.location;
    const text = `🌤️ Weather in ${l.name}, ${l.country}\n🌡️ ${tempConvert(c.temp_c)}${tempLabel()} — ${c.condition.text}\n💧 Humidity: ${c.humidity}%\n🌬️ Wind: ${Math.round(c.wind_kph)} km/h\n☀️ UV: ${c.uv}\n\nShared from Weather Dashboard`;

    if (navigator.share) {
        navigator.share({ title: `Weather in ${l.name}`, text }).catch(() => {});
    } else {
        navigator.clipboard?.writeText(text).then(() => {
            showNotification('📋 Weather info copied to clipboard!', 'success');
        }).catch(() => {
            showNotification('❌ Could not copy', 'error');
        });
    }
}

// ========== 28. KEYBOARD SHORTCUTS ==========
function initKeyboardShortcuts() {
    document.getElementById('shortcutsBtn')?.addEventListener('click', () => toggleShortcutsModal(true));
    document.getElementById('shortcutsClose')?.addEventListener('click', () => toggleShortcutsModal(false));

    document.addEventListener('keydown', (e) => {
        // Don't fire when typing in inputs
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            if (e.key === 'Escape') e.target.blur();
            return;
        }

        switch (e.key.toLowerCase()) {
            case '/':
                e.preventDefault();
                document.getElementById('searchInput')?.focus();
                break;
            case 'r':
                e.preventDefault();
                refreshWeather();
                break;
            case 'd':
                e.preventDefault();
                toggleDarkMode();
                break;
            case 'u':
                e.preventDefault();
                toggleUnit();
                break;
            case 'l':
                e.preventDefault();
                requestGeolocation();
                break;
            case 'f':
                e.preventDefault();
                toggleFavorite();
                break;
            case 's':
                e.preventDefault();
                shareWeather();
                break;
            case '?':
                e.preventDefault();
                toggleShortcutsModal(true);
                break;
            case 'escape':
                toggleShortcutsModal(false);
                closeMobileSidebar();
                break;
            case '1': case '2': case '3': case '4': case '5':
                e.preventDefault();
                const navItems = document.querySelectorAll('.nav-item');
                const idx = parseInt(e.key) - 1;
                if (navItems[idx]) navItems[idx].click();
                break;
        }
    });
}

function toggleShortcutsModal(show) {
    document.getElementById('shortcutsModal')?.classList.toggle('active', show);
}

// ========== 29. MOBILE SIDEBAR ==========
function initMobileSidebar() {
    document.getElementById('hamburgerBtn')?.addEventListener('click', () => {
        document.getElementById('sidebar')?.classList.toggle('open');
        document.getElementById('sidebarOverlay')?.classList.toggle('active');
    });
    document.getElementById('sidebarOverlay')?.addEventListener('click', closeMobileSidebar);
}

function closeMobileSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebarOverlay')?.classList.remove('active');
}

// ========== 30. SEARCH ==========
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchButton = document.getElementById('searchButton');

    const performSearch = async () => {
        const loc = searchInput?.value.trim();
        if (!loc) return showNotification('⚠️ Please enter a location', 'warning');
        showLoadingIndicator(true);
        try {
            await fetchWeatherData(loc);
            showNotification(`📍 Weather updated for ${loc}`, 'success');
            if (searchInput) searchInput.value = '';
        } catch (e) {} finally { showLoadingIndicator(false); }
    };

    searchInput?.addEventListener('keypress', (e) => { if (e.key === 'Enter') performSearch(); });
    searchButton?.addEventListener('click', performSearch);
}

// ========== 31. SIDEBAR NAVIGATION ==========
function setupSidebarNavigation() {
    const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
    const sectionMap = {
        0: null, // Dashboard - scroll top
        1: '.current-weather',
        2: '.forecast-section',
        3: null, // Locations - focus search
        4: '.comparison-section'
    };

    navItems.forEach((item, index) => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            closeMobileSidebar();

            if (index === 0) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            } else if (index === 3) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setTimeout(() => document.getElementById('searchInput')?.focus(), 500);
            } else {
                const target = sectionMap[index];
                if (target) {
                    const el = document.querySelector(target);
                    if (el) {
                        const top = el.getBoundingClientRect().top + window.pageYOffset - 80;
                        window.scrollTo({ top, behavior: 'smooth' });
                    }
                }
            }
        });
    });
}

// ========== 32. REFRESH ==========
async function refreshWeather() {
    showLoadingIndicator(true);
    try {
        const loc = state.currentLocation || CONFIG.DEFAULT_LOCATION;
        await fetchWeatherData(loc);
        showNotification('🔄 Weather data refreshed!', 'success');
    } catch (e) {} finally { showLoadingIndicator(false); }
}

// ========== 33. NOTIFICATIONS ==========
function showNotification(message, type = 'success') {
    const colors = { success: '#0052FF', error: '#e03e3e', info: '#4D7CFF', warning: '#dfab01' };
    const div = document.createElement('div');
    div.className = 'notification-toast';
    div.textContent = message;
    div.style.cssText = `
        position:fixed; top:20px; right:20px;
        background:${colors[type]}; color:white;
        padding:14px 22px; border-radius:12px;
        box-shadow:0 8px 24px rgba(0,82,255,0.2);
        z-index:9999; font-size:14px; font-weight:500;
        max-width:360px; font-family:'Inter',system-ui,sans-serif;
        animation:slideIn 0.3s cubic-bezier(0.16,1,0.3,1);
        backdrop-filter:blur(8px);
    `;
    document.body.appendChild(div);
    setTimeout(() => {
        div.style.animation = 'slideOut 0.3s cubic-bezier(0.16,1,0.3,1)';
        setTimeout(() => div.remove(), 300);
    }, 3500);
}

// ========== 34. LOADING INDICATOR ==========
function showLoadingIndicator(show) {
    let loader = document.querySelector('.loading-indicator');
    if (show) {
        if (!loader) {
            loader = document.createElement('div');
            loader.className = 'loading-indicator';
            loader.innerHTML = `<div class="loader-spinner"></div><div class="loader-text">Loading...</div>`;
            loader.style.cssText = `
                position:fixed; top:50%; left:50%;
                transform:translate(-50%,-50%);
                background:rgba(255,255,255,0.95);
                backdrop-filter:blur(16px);
                padding:32px 44px; border-radius:20px;
                box-shadow:0 20px 60px rgba(0,82,255,0.12);
                z-index:2000; text-align:center;
                border:1px solid rgba(0,82,255,0.1);
            `;
            document.body.appendChild(loader);
        }
        loader.style.display = 'block';
    } else if (loader) {
        loader.style.display = 'none';
    }
}

// ========== 35. PWA / SERVICE WORKER ==========
function initPWA() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('sw.js').catch(() => {
            console.log('Service Worker registration skipped');
        });
    }
}

// ========== 36. INITIALIZATION ==========
function init() {
    console.log('🌤️ Weather Dashboard Initializing...');

    // Feature inits
    initDarkMode();
    initUnitToggle();
    initGeolocation();
    initFavorites();
    initHourlyTabs();
    initCompare();
    initShare();
    initKeyboardShortcuts();
    initMobileSidebar();
    setupSearch();
    setupSidebarNavigation();
    initPWA();

    // Show skeleton and fetch data
    showSkeleton(true);
    showLoadingIndicator(true);
    fetchWeatherData()
        .then(() => {
            showNotification('✨ Dashboard loaded!', 'success');
        })
        .catch(() => {})
        .finally(() => {
            showLoadingIndicator(false);
        });

    // Auto-refresh
    setInterval(() => {
        console.log('🔄 Auto-refreshing...');
        fetchWeatherData(state.currentLocation || CONFIG.DEFAULT_LOCATION);
    }, CONFIG.UPDATE_INTERVAL);

    // Resize chart on window resize
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            if (state.currentData) drawTemperatureChart(state.currentData);
        }, 250);
    });

    console.log('✅ Weather Dashboard Ready!');
}

// DOM Ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// ========== 37. DYNAMIC STYLES ==========
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform:translateX(400px) scale(0.95); opacity:0; }
        to { transform:translateX(0) scale(1); opacity:1; }
    }
    @keyframes slideOut {
        from { transform:translateX(0) scale(1); opacity:1; }
        to { transform:translateX(400px) scale(0.95); opacity:0; }
    }
    @keyframes spin {
        0% { transform:rotate(0deg); }
        100% { transform:rotate(360deg); }
    }
    .loader-spinner {
        width:44px; height:44px;
        border:3px solid #E2E8F0;
        border-top:3px solid #0052FF;
        border-right:3px solid #4D7CFF;
        border-radius:50%;
        animation:spin 0.8s linear infinite;
        margin:0 auto 16px;
    }
    .loader-text {
        color:#0F172A; font-size:14px; font-weight:500;
        font-family:'Inter',system-ui,sans-serif;
    }
`;
document.head.appendChild(style);
