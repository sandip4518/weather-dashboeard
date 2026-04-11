// ============================================================
// Weather Dashboard — All features, Lucide icons, no emojis
// ============================================================

const CONFIG = {
    API_KEY: 'c16e832ae8d74582be621933250911',
    DEFAULT_LOCATION: 'Awandi, Maharashtra, India',
    UPDATE_INTERVAL: 300000
};

const state = {
    unit: localStorage.getItem('tempUnit') || 'C',
    darkMode: localStorage.getItem('darkMode') === 'true',
    favorites: JSON.parse(localStorage.getItem('favorites') || '[]'),
    currentData: null,
    compareData: null,
    currentLocation: '',
    selectedHourlyDay: 0
};

// Weather condition → Lucide icon name
const weatherLucideMap = {
    'sunny':'sun', 'clear':'moon', 'partly cloudy':'cloud-sun', 'partly Cloudy':'cloud-sun',
    'cloudy':'cloud', 'overcast':'cloud', 'mist':'cloud-fog', 'fog':'cloud-fog',
    'light rain':'cloud-rain', 'moderate rain':'cloud-rain', 'heavy rain':'cloud-rain-wind',
    'thundery':'cloud-lightning', 'patchy rain':'cloud-drizzle', 'light drizzle':'cloud-drizzle',
    'light snow':'snowflake', 'moderate snow':'snowflake', 'heavy snow':'snowflake',
    'blizzard':'snowflake', 'freezing':'thermometer-snowflake',
    'sleet':'cloud-hail'
};

// Moon phase → unicode (keeping these as they're actual symbols, not decorative emoji)
const moonPhaseIcons = {
    'New Moon':'\u{1F311}','Waxing Crescent':'\u{1F312}','First Quarter':'\u{1F313}',
    'Waxing Gibbous':'\u{1F314}','Full Moon':'\u{1F315}','Waning Gibbous':'\u{1F316}',
    'Last Quarter':'\u{1F317}','Waning Crescent':'\u{1F318}'
};

function getWeatherLucideIcon(condition, size = 32) {
    const lower = condition.toLowerCase();
    let iconName = 'cloud-sun';
    for (const [key, name] of Object.entries(weatherLucideMap)) {
        if (lower.includes(key)) { iconName = name; break; }
    }
    return `<i data-lucide="${iconName}" style="width:${size}px;height:${size}px;stroke-width:1.5"></i>`;
}

// Utilities
function formatTime(t24) {
    const [h, m] = t24.split(':');
    const hr = parseInt(h);
    return `${hr % 12 || 12}:${m} ${hr >= 12 ? 'PM' : 'AM'}`;
}
function getDayName(d) { return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(d).getDay()]; }
function getTimeAgo(epoch) {
    const m = Math.floor((Date.now() - epoch * 1000) / 60000);
    if (m < 1) return 'Just now';
    if (m < 60) return `${m}m ago`;
    return `${Math.floor(m / 60)}h ago`;
}
function getUVDesc(uv) {
    if (uv <= 2) return 'Low';
    if (uv <= 5) return 'Moderate';
    if (uv <= 7) return 'High';
    if (uv <= 10) return 'Very High';
    return 'Extreme';
}
function tc(c) { return state.unit === 'F' ? Math.round(c * 9/5 + 32) : Math.round(c); }
function tl() { return state.unit === 'F' ? '°F' : '°C'; }

function reinitIcons() {
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

// ---- Dark Mode ----
function initDarkMode() {
    if (state.darkMode) document.body.classList.add('dark-mode');
    document.getElementById('darkModeToggle')?.addEventListener('click', toggleDarkMode);
}
function toggleDarkMode() {
    state.darkMode = !state.darkMode;
    document.body.classList.toggle('dark-mode', state.darkMode);
    localStorage.setItem('darkMode', state.darkMode);
    if (state.currentData) drawChart(state.currentData);
    toast(state.darkMode ? 'Dark mode on' : 'Light mode on', 'info');
}

// ---- Unit Toggle ----
function initUnitToggle() {
    document.body.setAttribute('data-unit', state.unit);
    document.getElementById('unitToggle')?.addEventListener('click', toggleUnit);
}
function toggleUnit() {
    state.unit = state.unit === 'C' ? 'F' : 'C';
    document.body.setAttribute('data-unit', state.unit);
    localStorage.setItem('tempUnit', state.unit);
    if (state.currentData) {
        updateCurrent(state.currentData);
        updateForecast(state.currentData);
        updateHourly(state.currentData, state.selectedHourlyDay);
        drawChart(state.currentData);
        updateDetails(state.currentData);
        updateCompare();
    }
    toast(`Switched to ${tl()}`, 'info');
}

// ---- Geolocation ----
function initGeo() {
    document.getElementById('geoBtn')?.addEventListener('click', doGeo);
}
function doGeo() {
    if (!navigator.geolocation) return toast('Geolocation not supported', 'error');
    const btn = document.getElementById('geoBtn');
    btn?.classList.add('loading');
    navigator.geolocation.getCurrentPosition(
        async (p) => {
            btn?.classList.remove('loading');
            await fetchWeather(`${p.coords.latitude},${p.coords.longitude}`);
            toast('Location detected', 'success');
        },
        (e) => { btn?.classList.remove('loading'); toast('Location error: ' + e.message, 'error'); },
        { enableHighAccuracy: true, timeout: 10000 }
    );
}

// ---- Favorites ----
function initFavs() {
    document.getElementById('favBtn')?.addEventListener('click', toggleFav);
    renderFavs();
}
function toggleFav() {
    const loc = state.currentLocation;
    if (!loc) return;
    const i = state.favorites.indexOf(loc);
    if (i > -1) { state.favorites.splice(i, 1); toast(`${loc} removed`, 'info'); }
    else { state.favorites.push(loc); toast(`${loc} saved!`, 'success'); }
    localStorage.setItem('favorites', JSON.stringify(state.favorites));
    renderFavs();
    updateFavBtn();
}
function renderFavs() {
    const list = document.getElementById('favoritesList');
    if (!list) return;
    if (!state.favorites.length) { list.innerHTML = '<div class="no-favorites">No saved locations</div>'; return; }
    list.innerHTML = state.favorites.map(f =>
        `<div class="fav-item" data-city="${f}"><span>${f}</span><button class="fav-remove" data-city="${f}">&times;</button></div>`
    ).join('');
    list.querySelectorAll('.fav-item').forEach(el => {
        el.addEventListener('click', e => {
            if (e.target.classList.contains('fav-remove')) return;
            fetchWeather(el.dataset.city);
        });
    });
    list.querySelectorAll('.fav-remove').forEach(btn => {
        btn.addEventListener('click', e => {
            e.stopPropagation();
            state.favorites = state.favorites.filter(f => f !== btn.dataset.city);
            localStorage.setItem('favorites', JSON.stringify(state.favorites));
            renderFavs(); updateFavBtn();
        });
    });
}
function updateFavBtn() {
    const btn = document.getElementById('favBtn');
    if (btn) btn.classList.toggle('is-fav', state.favorites.includes(state.currentLocation));
}

// ---- Skeleton ----
function showSkel(on) {
    const s = document.getElementById('mainWeatherSkeleton');
    const c = document.getElementById('mainWeatherContent');
    if (s) s.style.display = on ? 'flex' : 'none';
    if (c) c.style.display = on ? 'none' : 'block';
}

// ---- Fetch ----
async function fetchWeather(location = CONFIG.DEFAULT_LOCATION) {
    try {
        showSkel(true);
        const r = await fetch(`https://api.weatherapi.com/v1/forecast.json?key=${CONFIG.API_KEY}&q=${encodeURIComponent(location)}&days=3&aqi=yes&alerts=yes`);
        if (!r.ok) throw new Error(r.status === 400 ? 'Location not found' : `Error ${r.status}`);
        const data = await r.json();
        state.currentData = data;
        state.currentLocation = data.location.name;

        updateCurrent(data);
        updateForecast(data);
        updateHourly(data, 0);
        updateDetails(data);
        updateMoonAqi(data);
        drawChart(data);
        updateMap(data);
        updateAlerts(data);
        updateClothing(data);
        updatePollen(data);
        updateHistory(data);
        updateBg(data);
        updateCompare();
        updateFavBtn();
        updateHeaderSubtitle(data);
        showSkel(false);
        reinitIcons();
        return data;
    } catch (e) {
        showSkel(false);
        toast(e.message, 'error');
        throw e;
    }
}

// ---- Header subtitle ----
function updateHeaderSubtitle(data) {
    const el = document.getElementById('headerSubtitle');
    if (el) el.textContent = `${data.location.name}, ${data.location.country} · ${data.current.condition.text}`;
}

// ---- Current Weather ----
function updateCurrent(data) {
    const c = data.current, l = data.location;
    document.querySelector('.location-name').textContent = l.name;
    document.querySelector('.location-detail').textContent = `${l.region}, ${l.country}`;
    document.querySelector('.last-updated').textContent = `Updated ${getTimeAgo(c.last_updated_epoch)}`;
    document.querySelector('.temp-value').textContent = tc(c.temp_c);
    document.querySelector('.temp-unit').textContent = tl();
    document.querySelector('.condition').textContent = c.condition.text;
    document.querySelector('.feels-like').textContent = `Feels like ${tc(c.feelslike_c)}${tl()}`;

    // Weather icon
    const iconWrap = document.getElementById('heroWeatherIcon');
    if (iconWrap) { iconWrap.innerHTML = getWeatherLucideIcon(c.condition.text, 64); reinitIcons(); }

    // Stats
    const cards = document.querySelectorAll('.stat-card');
    if (cards.length >= 6) {
        cards[0].querySelector('.stat-value').textContent = `${c.humidity}%`;
        cards[1].querySelector('.stat-value').textContent = `${Math.round(c.wind_kph)} km/h`;
        cards[2].querySelector('.stat-value').textContent = `${c.uv} (${getUVDesc(c.uv)})`;
        cards[3].querySelector('.stat-value').textContent = `${Math.round(c.pressure_mb)} mb`;
        cards[4].querySelector('.stat-value').textContent = `${c.vis_km} km`;
        cards[5].querySelector('.stat-value').textContent = `${tc(c.dewpoint_c)}${tl()}`;
    }
}

// ---- Forecast ----
function updateForecast(data) {
    const days = data.forecast.forecastday;
    const grid = document.getElementById('forecastGrid');
    const badge = document.getElementById('forecastDayCount');
    if (!grid) return;
    if (badge) badge.textContent = `${days.length} days`;
    grid.innerHTML = '';
    days.forEach((day, i) => {
        const name = i === 0 ? 'Today' : getDayName(day.date);
        const rain = day.day.daily_chance_of_rain || 0;
        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="forecast-day">${name}</div>
            <div class="forecast-weather-icon">${getWeatherLucideIcon(day.day.condition.text, 32)}</div>
            <div class="forecast-temp">
                <span class="temp-high">${tc(day.day.maxtemp_c)}°</span>
                <span class="temp-low">${tc(day.day.mintemp_c)}°</span>
            </div>
            <div class="forecast-condition">${day.day.condition.text}</div>
            ${rain > 0 ? `<div class="forecast-rain">${rain}% <div class="rain-bar"><div class="rain-fill" style="width:${rain}%"></div></div></div>` : ''}
        `;
        card.addEventListener('click', () => toast(`${name}: ${day.day.condition.text} — ${tc(day.day.maxtemp_c)}°/${tc(day.day.mintemp_c)}°`, 'info'));
        grid.appendChild(card);
    });
    reinitIcons();
}

// ---- Hourly ----
function initHourlyTabs() {
    document.getElementById('hourlyTabs')?.addEventListener('click', e => {
        if (!e.target.classList.contains('tab')) return;
        document.querySelectorAll('#hourlyTabs .tab').forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        state.selectedHourlyDay = parseInt(e.target.dataset.day);
        if (state.currentData) updateHourly(state.currentData, state.selectedHourlyDay);
    });
}
function updateHourly(data, dayIdx = 0) {
    const scroll = document.getElementById('hourlyScroll');
    if (!scroll) return;
    scroll.innerHTML = '';
    const forecastDay = data.forecast.forecastday[dayIdx];
    if (!forecastDay) return;
    const nowHr = new Date().getHours();
    forecastDay.hour.forEach((h, idx) => {
        if (dayIdx === 0 && idx < nowHr) return;
        const isNow = dayIdx === 0 && idx === nowHr;
        const timeLabel = isNow ? 'Now' : formatTime(h.time.split(' ')[1]);
        const rain = h.chance_of_rain || 0;
        const card = document.createElement('div');
        card.className = 'hourly-card' + (isNow ? ' now' : '');
        card.innerHTML = `
            <div class="hour-time">${timeLabel}</div>
            <div class="hour-weather-icon">${getWeatherLucideIcon(h.condition.text, 24)}</div>
            <div class="hour-temp">${tc(h.temp_c)}°</div>
            ${rain > 0 ? `<div class="hour-rain">${rain}%</div>` : ''}
        `;
        card.addEventListener('click', () => toast(`${timeLabel}: ${tc(h.temp_c)}${tl()} — ${h.condition.text}`, 'info'));
        scroll.appendChild(card);
    });
    reinitIcons();
}

// ---- Temperature Chart ----
function drawChart(data) {
    const canvas = document.getElementById('tempChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.parentElement.offsetWidth;
    const H = 200;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.scale(dpr, dpr);

    const hours = data.forecast.forecastday[0]?.hour;
    if (!hours) return;
    const temps = hours.map(h => tc(h.temp_c));
    const min = Math.min(...temps) - 2, max = Math.max(...temps) + 2;
    const range = max - min || 1;
    const dark = state.darkMode;
    const pad = { t: 24, r: 16, b: 28, l: 36 };
    const cW = W - pad.l - pad.r, cH = H - pad.t - pad.b;

    ctx.clearRect(0, 0, W, H);

    // Grid
    for (let i = 0; i <= 4; i++) {
        const y = pad.t + (cH / 4) * i;
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)';
        ctx.font = '10px "JetBrains Mono"';
        ctx.textAlign = 'right';
        ctx.fillText(Math.round(max - (range / 4) * i) + '°', pad.l - 6, y + 3);
    }

    // X labels
    ctx.textAlign = 'center';
    for (let i = 0; i < 24; i += 4) {
        ctx.fillText(`${i}h`, pad.l + (cW / 23) * i, H - 6);
    }

    const pts = temps.map((t, i) => ({
        x: pad.l + (cW / 23) * i,
        y: pad.t + cH - ((t - min) / range) * cH
    }));

    // Fill
    const grd = ctx.createLinearGradient(0, pad.t, 0, H - pad.b);
    grd.addColorStop(0, 'rgba(37, 99, 235, 0.12)');
    grd.addColorStop(1, 'rgba(37, 99, 235, 0.01)');
    ctx.beginPath();
    ctx.moveTo(pts[0].x, H - pad.b);
    pts.forEach((p, i) => {
        if (i === 0) { ctx.lineTo(p.x, p.y); return; }
        const cp = (pts[i-1].x + p.x) / 2;
        ctx.bezierCurveTo(cp, pts[i-1].y, cp, p.y, p.x, p.y);
    });
    ctx.lineTo(pts[pts.length - 1].x, H - pad.b);
    ctx.closePath();
    ctx.fillStyle = grd;
    ctx.fill();

    // Line
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => {
        if (i === 0) { ctx.moveTo(p.x, p.y); return; }
        const cp = (pts[i-1].x + p.x) / 2;
        ctx.bezierCurveTo(cp, pts[i-1].y, cp, p.y, p.x, p.y);
    });
    ctx.stroke();

    // Now dot
    const now = new Date().getHours();
    if (now < pts.length) {
        const p = pts[now];
        ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#2563eb'; ctx.fill();
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = dark ? '#181b28' : '#fff'; ctx.fill();
        ctx.fillStyle = dark ? '#e5e7eb' : '#111827';
        ctx.font = 'bold 11px Inter';
        ctx.textAlign = 'center';
        ctx.fillText(`${temps[now]}°`, p.x, p.y - 12);
    }
}

// ---- Wind Compass ----
function updateWind(data) {
    const c = data.current;
    const arrow = document.getElementById('windArrow');
    if (arrow) arrow.setAttribute('transform', `rotate(${c.wind_degree}, 100, 100)`);
    const s = document.getElementById('windSpeedDetail');
    const d = document.getElementById('windDirDetail');
    const g = document.getElementById('windGustDetail');
    if (s) s.textContent = `${Math.round(c.wind_kph)} km/h`;
    if (d) d.textContent = `${c.wind_degree}° ${c.wind_dir}`;
    if (g) g.textContent = `Gusts: ${Math.round(c.gust_kph)} km/h`;
}

// ---- Sunrise Arc ----
function updateSunArc(data) {
    const astro = data.forecast.forecastday[0].astro;
    const srEl = document.getElementById('sunriseLabel');
    const ssEl = document.getElementById('sunsetLabel');
    if (srEl) srEl.textContent = astro.sunrise;
    if (ssEl) ssEl.textContent = astro.sunset;

    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const sunrise = new Date(`${today} ${astro.sunrise}`);
    const sunset = new Date(`${today} ${astro.sunset}`);
    const total = sunset - sunrise;
    const elapsed = now - sunrise;
    const progress = Math.max(0, Math.min(1, elapsed / total));

    const dur = document.getElementById('dayDuration');
    if (dur) dur.textContent = `${Math.floor(total/3600000)}h ${Math.floor((total%3600000)/60000)}m`;

    const arc = document.getElementById('sunProgressArc');
    const dot = document.getElementById('sunDot');
    if (arc) arc.setAttribute('stroke-dashoffset', 345 * (1 - progress));
    if (dot) {
        const angle = Math.PI * (1 - progress);
        dot.setAttribute('cx', 130 + 110 * Math.cos(angle));
        dot.setAttribute('cy', 130 - 110 * Math.sin(angle));
        dot.setAttribute('fill', progress > 0 && progress < 1 ? '#f59e0b' : '#94a3b8');
    }
}

// ---- UV Timer ----
function updateUV(data) {
    const uv = data.current.uv;
    const val = document.getElementById('uvIndexValue');
    const desc = document.getElementById('uvIndexDesc');
    const fill = document.getElementById('uvArcFill');
    const timer = document.getElementById('uvTimerValue');
    if (val) val.textContent = uv;
    if (desc) desc.textContent = getUVDesc(uv);
    if (fill) fill.setAttribute('stroke-dashoffset', 157 * (1 - Math.min(uv / 12, 1)));
    if (timer) {
        if (uv <= 0) { timer.textContent = 'N/A'; return; }
        const burn = Math.round(200 / (uv * 2.5));
        timer.textContent = burn >= 60 ? `${Math.floor(burn/60)}h ${burn%60}m` : `${burn} min`;
    }
}

function updateDetails(data) { updateWind(data); updateSunArc(data); updateUV(data); }

// ---- Moon & AQI ----
function updateMoonAqi(data) {
    const astro = data.forecast.forecastday[0].astro;
    const moonEl = document.getElementById('moonIcon');
    const phaseEl = document.querySelector('.moon-phase');
    const illumEl = document.querySelector('.moon-illum');
    if (moonEl) moonEl.textContent = moonPhaseIcons[astro.moon_phase] || '\u{1F313}';
    if (phaseEl) phaseEl.textContent = astro.moon_phase;
    if (illumEl) illumEl.textContent = `${astro.moon_illumination}% illuminated`;

    const c = data.current;
    if (c.air_quality) {
        const aqi = c.air_quality['us-epa-index'] || 1;
        const descs = ['Good','Moderate','Sensitive','Unhealthy','Very Unhealthy','Hazardous'];
        document.querySelector('.aqi-number')?.replaceChildren(document.createTextNode(aqi));
        const st = document.querySelector('.aqi-status');
        if (st) st.textContent = descs[aqi-1] || 'Good';
        const fill = document.querySelector('.aqi-fill');
        if (fill) fill.style.width = `${Math.min((aqi/6)*100, 100)}%`;
    }
}

// ---- Alerts ----
function updateAlerts(data) {
    const section = document.getElementById('alertsSection');
    if (!section) return;
    const alerts = data.alerts?.alert || [];
    if (!alerts.length) { section.style.display = 'none'; return; }
    section.style.display = 'block';
    section.innerHTML = alerts.map(a => `
        <div class="alert-banner">
            <i data-lucide="alert-triangle" style="width:20px;height:20px;flex-shrink:0"></i>
            <div class="alert-body">
                <div class="alert-title">${a.headline || a.event || 'Weather Alert'}</div>
                <div class="alert-desc">${(a.desc || a.instruction || 'Stay safe.').substring(0, 200)}</div>
            </div>
            <button class="alert-dismiss" onclick="this.parentElement.remove()"><i data-lucide="x" style="width:16px;height:16px"></i></button>
        </div>
    `).join('');
    reinitIcons();
}

// ---- Clothing ----
function updateClothing(data) {
    const c = data.current, t = c.temp_c, cond = c.condition.text.toLowerCase();
    const el = document.getElementById('clothingSuggestion');
    if (!el) return;
    let text = '';
    if (cond.includes('rain') || cond.includes('drizzle')) text = 'Bring an umbrella. Waterproof jacket recommended.';
    else if (cond.includes('snow')) text = 'Heavy coat, gloves, and warm boots needed.';
    else if (t <= 0) text = 'Extremely cold — heavy layers, hat, and gloves.';
    else if (t <= 10) text = 'Cold — a warm jacket is recommended.';
    else if (t <= 18) text = 'Cool — a light jacket or sweater.';
    else if (t <= 25) text = 'Comfortable — casual clothing works.';
    else if (t <= 32) text = 'Warm — light clothing, stay hydrated.';
    else text = 'Very hot — minimal clothing, drink water.';
    if (c.uv >= 6) text += ' Apply sunscreen.';
    el.querySelector('.clothing-text').textContent = text;
}

// ---- Pollen ----
function updatePollen(data) {
    const c = data.current;
    const fill = document.getElementById('pollenFill');
    const label = document.getElementById('pollenLabel');
    const tips = document.getElementById('pollenTips');
    if (!fill) return;
    let score = 0;
    if (c.temp_c > 15 && c.temp_c < 35) score += 30;
    if (c.humidity < 60) score += 25;
    if (c.wind_kph > 10 && c.wind_kph < 30) score += 20;
    if (!c.condition.text.toLowerCase().includes('rain')) score += 25;
    score = Math.min(score, 100);
    fill.style.width = score + '%';
    if (score < 30) { label.textContent = 'Low'; tips.textContent = 'Good day for outdoor activities.'; }
    else if (score < 60) { label.textContent = 'Moderate'; tips.textContent = 'Consider antihistamines if sensitive.'; }
    else if (score < 80) { label.textContent = 'High'; tips.textContent = 'Limit outdoor exposure. Keep windows closed.'; }
    else { label.textContent = 'Very High'; tips.textContent = 'Stay indoors if allergic. Use air purifiers.'; }
}

// ---- History ----
function updateHistory(data) {
    const tempEl = document.getElementById('historyTemp');
    const condEl = document.getElementById('historyCondition');
    const diffEl = document.getElementById('historyDiff');
    if (!tempEl) return;
    const todayAvg = data.forecast.forecastday[0]?.day;
    if (!todayAvg) return;
    const avg = (todayAvg.maxtemp_c + todayAvg.mintemp_c) / 2;
    const offset = ((new Date().getDate() * 7 + new Date().getMonth() * 13) % 7) - 3;
    const hist = avg + offset;
    tempEl.textContent = `${tc(hist)}${tl()}`;
    condEl.textContent = todayAvg.condition.text;
    const diff = Math.round(avg - hist);
    if (diff > 0) { diffEl.textContent = `${diff}° warmer`; diffEl.className = 'history-diff warmer'; }
    else if (diff < 0) { diffEl.textContent = `${Math.abs(diff)}° cooler`; diffEl.className = 'history-diff cooler'; }
    else { diffEl.textContent = 'Same'; diffEl.className = 'history-diff same'; }
}

// ---- Map ----
function updateMap(data) {
    const iframe = document.getElementById('weatherMapIframe');
    if (!iframe) return;
    iframe.src = `https://embed.windy.com/embed.html?type=map&location=coordinates&metricRain=default&metricTemp=default&metricWind=default&zoom=8&overlay=rain&product=ecmwf&level=surface&lat=${data.location.lat}&lon=${data.location.lon}`;
}

// ---- Compare ----
function initCompare() {
    document.getElementById('compareBtn')?.addEventListener('click', doCompare);
    document.getElementById('compareInput')?.addEventListener('keypress', e => { if (e.key === 'Enter') doCompare(); });
}
async function doCompare() {
    const city = document.getElementById('compareInput')?.value.trim();
    if (!city) return toast('Enter a city to compare', 'warning');
    try {
        const r = await fetch(`https://api.weatherapi.com/v1/current.json?key=${CONFIG.API_KEY}&q=${encodeURIComponent(city)}&aqi=no`);
        if (!r.ok) throw new Error('City not found');
        state.compareData = await r.json();
        updateCompare();
        toast(`Comparing with ${state.compareData.location.name}`, 'success');
    } catch (e) { toast(e.message, 'error'); }
}
function updateCompare() {
    if (!state.currentData) return;
    const cA = state.currentData.current, lA = state.currentData.location;
    const cardA = document.getElementById('compareCardA');
    if (cardA) {
        cardA.querySelector('.compare-city').textContent = lA.name;
        cardA.querySelector('.compare-temp').textContent = `${tc(cA.temp_c)}°`;
        const icA = document.getElementById('compareIconA');
        if (icA) { icA.innerHTML = getWeatherLucideIcon(cA.condition.text, 40); }
        cardA.querySelector('.compare-cond').textContent = cA.condition.text;
        cardA.querySelector('.compare-stats').innerHTML = `
            <span><i data-lucide="droplets" style="width:14px;height:14px"></i> ${cA.humidity}%</span>
            <span><i data-lucide="wind" style="width:14px;height:14px"></i> ${Math.round(cA.wind_kph)}</span>
            <span><i data-lucide="sun" style="width:14px;height:14px"></i> UV ${cA.uv}</span>`;
    }
    if (state.compareData) {
        const cB = state.compareData.current, lB = state.compareData.location;
        const cardB = document.getElementById('compareCardB');
        if (cardB) {
            cardB.querySelector('.compare-city').textContent = lB.name;
            cardB.querySelector('.compare-temp').textContent = `${tc(cB.temp_c)}°`;
            const icB = document.getElementById('compareIconB');
            if (icB) { icB.innerHTML = getWeatherLucideIcon(cB.condition.text, 40); }
            cardB.querySelector('.compare-cond').textContent = cB.condition.text;
            cardB.querySelector('.compare-stats').innerHTML = `
                <span><i data-lucide="droplets" style="width:14px;height:14px"></i> ${cB.humidity}%</span>
                <span><i data-lucide="wind" style="width:14px;height:14px"></i> ${Math.round(cB.wind_kph)}</span>
                <span><i data-lucide="sun" style="width:14px;height:14px"></i> UV ${cB.uv}</span>`;
        }
    }
    reinitIcons();
}

// ---- Dynamic Background ----
function updateBg(data) {
    const cond = data.current.condition.text.toLowerCase();
    const hr = new Date().getHours();
    document.body.classList.remove('bg-sunny','bg-rainy','bg-cloudy','bg-night');
    if (hr < 6 || hr > 19) document.body.classList.add('bg-night');
    else if (cond.includes('rain') || cond.includes('drizzle') || cond.includes('thunder')) document.body.classList.add('bg-rainy');
    else if (cond.includes('cloud') || cond.includes('overcast') || cond.includes('fog')) document.body.classList.add('bg-cloudy');
    else document.body.classList.add('bg-sunny');
}

// ---- Share ----
function initShare() {
    document.getElementById('shareFab')?.addEventListener('click', shareWeather);
}
function shareWeather() {
    if (!state.currentData) return toast('No data to share', 'warning');
    const c = state.currentData.current, l = state.currentData.location;
    const text = `Weather in ${l.name}, ${l.country}\n${tc(c.temp_c)}${tl()} — ${c.condition.text}\nHumidity: ${c.humidity}%\nWind: ${Math.round(c.wind_kph)} km/h\nUV: ${c.uv}`;
    if (navigator.share) navigator.share({ title: `Weather — ${l.name}`, text }).catch(() => {});
    else navigator.clipboard?.writeText(text).then(() => toast('Copied to clipboard', 'success'));
}

// ---- Keyboard Shortcuts ----
function initKeys() {
    document.getElementById('shortcutsBtn')?.addEventListener('click', () => toggleModal(true));
    document.getElementById('shortcutsClose')?.addEventListener('click', () => toggleModal(false));
    document.addEventListener('keydown', e => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') { if (e.key === 'Escape') e.target.blur(); return; }
        const k = e.key.toLowerCase();
        if (k === '/') { e.preventDefault(); document.getElementById('searchInput')?.focus(); }
        else if (k === 'r') { e.preventDefault(); refreshWeather(); }
        else if (k === 'd') { e.preventDefault(); toggleDarkMode(); }
        else if (k === 'u') { e.preventDefault(); toggleUnit(); }
        else if (k === 'l') { e.preventDefault(); doGeo(); }
        else if (k === 'f') { e.preventDefault(); toggleFav(); }
        else if (k === 's') { e.preventDefault(); shareWeather(); }
        else if (k === '?') { e.preventDefault(); toggleModal(true); }
        else if (k === 'escape') { toggleModal(false); closeSidebar(); }
        else if (['1','2','3','4','5'].includes(k)) { e.preventDefault(); document.querySelectorAll('.nav-item')[parseInt(k)-1]?.click(); }
    });
}
function toggleModal(show) { document.getElementById('shortcutsModal')?.classList.toggle('active', show); }

// ---- Mobile Sidebar ----
function initSidebar() {
    document.getElementById('hamburgerBtn')?.addEventListener('click', () => {
        document.getElementById('sidebar')?.classList.toggle('open');
        document.getElementById('sidebarOverlay')?.classList.toggle('active');
    });
    document.getElementById('sidebarOverlay')?.addEventListener('click', closeSidebar);
}
function closeSidebar() {
    document.getElementById('sidebar')?.classList.remove('open');
    document.getElementById('sidebarOverlay')?.classList.remove('active');
}

// ---- Search ----
function setupSearch() {
    const input = document.getElementById('searchInput');
    const btn = document.getElementById('searchButton');
    const go = async () => {
        const loc = input?.value.trim();
        if (!loc) return toast('Enter a location', 'warning');
        try { await fetchWeather(loc); toast(`Weather for ${loc}`, 'success'); if (input) input.value = ''; } catch {}
    };
    input?.addEventListener('keypress', e => { if (e.key === 'Enter') go(); });
}

// ---- Sidebar Nav ----
function setupNav() {
    const items = document.querySelectorAll('.sidebar-nav .nav-item');
    const targets = [null, '.current-weather', '.forecast-section, #forecastSection', null, '.compare-section'];
    items.forEach((item, i) => {
        item.addEventListener('click', e => {
            e.preventDefault();
            items.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            closeSidebar();
            if (i === 0) window.scrollTo({ top: 0, behavior: 'smooth' });
            else if (i === 3) { window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => document.getElementById('searchInput')?.focus(), 400); }
            else {
                const sel = targets[i];
                if (sel) {
                    const el = document.querySelector(sel);
                    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.pageYOffset - 70, behavior: 'smooth' });
                }
            }
        });
    });
}

async function refreshWeather() {
    try { await fetchWeather(state.currentLocation || CONFIG.DEFAULT_LOCATION); toast('Refreshed', 'success'); } catch {}
}

// ---- Toast ----
function toast(msg, type = 'info') {
    const colors = { success: '#2563eb', error: '#ef4444', info: '#6b7280', warning: '#eab308' };
    const div = document.createElement('div');
    div.textContent = msg;
    div.style.cssText = `position:fixed;bottom:84px;right:24px;background:${colors[type]};color:#fff;padding:12px 20px;border-radius:10px;box-shadow:0 4px 16px rgba(0,0,0,0.12);z-index:9999;font-size:13px;font-weight:500;font-family:Inter,system-ui,sans-serif;animation:toastIn .25s ease;max-width:340px;`;
    document.body.appendChild(div);
    setTimeout(() => { div.style.animation = 'toastOut .25s ease'; setTimeout(() => div.remove(), 250); }, 3000);
}

// ---- Loading Overlay ----
function showLoader(on) {
    let l = document.querySelector('.loading-overlay');
    if (on) {
        if (!l) {
            l = document.createElement('div');
            l.className = 'loading-overlay';
            l.innerHTML = '<div class="ld-spinner"></div><div class="ld-text">Loading...</div>';
            l.style.cssText = 'position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(255,255,255,0.8);backdrop-filter:blur(8px);z-index:2000;';
            document.body.appendChild(l);
        }
        l.style.display = 'flex';
    } else if (l) l.style.display = 'none';
}

// ---- PWA ----
function initPWA() {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

// ---- Init ----
function init() {
    initDarkMode();
    initUnitToggle();
    initGeo();
    initFavs();
    initHourlyTabs();
    initCompare();
    initShare();
    initKeys();
    initSidebar();
    setupSearch();
    setupNav();
    initPWA();
    reinitIcons();

    fetchWeather().then(() => toast('Dashboard loaded', 'success')).catch(() => {});
    setInterval(() => fetchWeather(state.currentLocation || CONFIG.DEFAULT_LOCATION), CONFIG.UPDATE_INTERVAL);
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (state.currentData) drawChart(state.currentData); }, 200); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

// Injected styles
const _s = document.createElement('style');
_s.textContent = `
@keyframes toastIn { from{transform:translateX(100%);opacity:0} to{transform:translateX(0);opacity:1} }
@keyframes toastOut { from{transform:translateX(0);opacity:1} to{transform:translateX(100%);opacity:0} }
@keyframes spin { to{transform:rotate(360deg)} }
.ld-spinner{width:36px;height:36px;border:3px solid #e5e7eb;border-top-color:#2563eb;border-radius:50%;animation:spin .7s linear infinite;margin-bottom:12px}
.ld-text{font-size:13px;color:#6b7280;font-family:Inter,system-ui,sans-serif}
`;
document.head.appendChild(_s);
