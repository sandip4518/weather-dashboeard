# 🌤️ Weather Dashboard - Notion Style

> A beautiful, modern weather dashboard inspired by Notion's clean and minimal design aesthetic.

![Status](https://img.shields.io/badge/Status-Fully%20Functional-success)
![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)

---

## 📸 Overview

A fully functional weather dashboard with real-time data, featuring:
- 🎨 Beautiful Notion-inspired UI
- 🌍 Search any location worldwide
- 📊 7-day forecast with hourly details
- 🌅 Sunrise/sunset & moon phases
- 💨 Air quality index (AQI)
- 🔄 Auto-refresh every 5 minutes
- 📱 Fully responsive design


## 🚀 Quick Start

### 1️⃣ Get API Key (2 minutes)

1. Visit [WeatherAPI.com](https://www.weatherapi.com/signup.aspx) and sign up for **FREE**
2. Copy your API key from the dashboard
3. Free tier includes: 1M calls/month (more than enough!)

### 2️⃣ Configure (1 minute)

1. Open `weather.js`
2. Find line 5: `API_KEY: 'YOUR_API_KEY_HERE'`
3. Replace with your actual API key:
   ```javascript
   API_KEY: 'your_actual_api_key_here'
   ```
4. Optionally change the default location (line 6)

### 3️⃣ Run (1 minute)

Choose any method:

```bash
# Option A: VS Code Live Server (Recommended)
Right-click index.html → "Open with Live Server"

# Option B: Python HTTP Server
python -m http.server 8000
# Then visit: http://localhost:8000

# Option C: Direct Open
Double-click index.html
# Note: May have CORS issues with some browsers
```

### ✨ That's it! Your dashboard is ready!

---

## 💻 Technology Stack

- **HTML5**: Semantic markup
- **CSS3**: Modern styling with CSS Grid and Flexbox
- **JavaScript ES6+**: Async/await, Fetch API
- **WeatherAPI.com**: Real-time weather data
- **Google Fonts**: Inter font family

---

## ✨ Features

### 🌡️ Weather Data
- **Current Weather**: Real-time temperature, conditions, humidity, wind speed
- **7-Day Forecast**: Week-long outlook with high/low temperatures
- **Hourly Forecast**: Next 10 hours of detailed weather data
- **Weather Stats**: UV index, pressure, visibility, dew point
- **Air Quality**: Real-time AQI with quality descriptions
- **Astronomy**: Sunrise/sunset times, moon phase & illumination

### 🎯 Interactive Features
- **🔍 Location Search**: Type any city name and press Enter
- **🗂️ Sidebar Navigation**: 
  - Dashboard → Scroll to top overview
  - Today → Highlight current weather with animation
  - Weekly → Jump to 7-day forecast with zoom effect
  - Locations → Focus search box with glow effect
- **🔄 Click to Refresh**: Click main weather card to update data
- **📱 Responsive Cards**: Click forecast/hourly cards for details
- **🔔 Notifications**: Toast messages for all actions
- **⏰ Auto-Refresh**: Updates every 5 minutes automatically

### 🎨 UI/UX
- **Notion-Inspired Design**: Clean, minimal, professional
- **Smooth Animations**: Fade-ins, hover effects, transitions
- **Loading States**: Professional spinner during data fetch
- **Error Handling**: User-friendly error messages
- **Visual Feedback**: Hover states, active states, highlights
- **Staggered Animations**: Cards fade in sequentially

## 📖 Usage Guide

### Search for a Location
1. Click in the search box (top-right)
2. Type a city name (e.g., "London", "Tokyo", "New York")
3. Press **Enter**
4. Watch the dashboard update with new data!

### Navigation
- **Dashboard**: Click to return to top view
- **Today**: Click to view current weather details (highlights with blue outline)
- **Weekly**: Click to view 7-day forecast (animates cards)
- **Locations**: Click to search new locations (focuses search box)

### Interactive Elements
- **Main Weather Card**: Click to manually refresh data
- **Forecast Cards**: Click any day to see details in notification
- **Hourly Cards**: Click any hour to see temperature tooltip
- **All Cards**: Hover for subtle scale and shadow effects

---

## 📁 File Structure

```
weather-dashboard/
├── index.html          # Main HTML structure
├── styles.css          # Notion-themed styles
├── weather.js          # API integration & functionality
└── README.md           # Complete documentation (this file)
```

**Note**: All documentation has been consolidated into this single README file for easier navigation.

---

## 🎨 Customization

### Change Colors

Edit CSS variables in `styles.css`:

```css
:root {
    --bg-primary: #ffffff;      /* Main background */
    --text-primary: #37352f;    /* Main text color */
    --accent-blue: #2383e2;     /* Links & accents */
    --accent-green: #0f7b6c;    /* Success states */
    /* ... more variables */
}
```

### Change Default Location

Edit `weather.js` line 6:

```javascript
DEFAULT_LOCATION: 'Your City, Country',
```

### Change Update Interval

Edit `weather.js` line 7 (in milliseconds):

```javascript
UPDATE_INTERVAL: 300000  // 5 minutes (300,000ms)
```

---

## 🔧 Troubleshooting

### Weather data not loading?

**Check:**
1. ✅ API key is correctly added in `weather.js`
2. ✅ No extra spaces or quotes around API key
3. ✅ Internet connection is active
4. ✅ Browser console for error messages (F12)

**Solution:**
- Open browser DevTools (F12) → Console tab
- Look for error messages
- Common issue: "No API key" → Add your key
- If "Location not found" → Try different city name

### CORS errors?

**Solution:**
- Don't open `index.html` directly
- Use Live Server or Python HTTP server
- Run from a local web server

### Search not working?

**Check:**
- Type exact city name
- Press **Enter** key after typing
- Wait for loading indicator
- Check spelling of location

---

## 🌐 Browser Support

- ✅ Chrome/Edge (Recommended)
- ✅ Firefox
- ✅ Safari
- ✅ Opera
- ⚠️ IE11 (Not supported - use modern browser)

---

## 📊 API Information

**Provider**: [WeatherAPI.com](https://www.weatherapi.com)

**Free Tier Limits:**
- 1,000,000 calls/month
- Real-time weather data
- 7-day forecast
- Hourly forecast
- Air quality data
- Astronomy data

**Rate Limit:**
- Dashboard updates every 5 minutes
- ~8,640 calls/month per user
- Well within free tier limits!

---

## 🚀 Future Enhancements

Possible improvements:
- 🌡️ Temperature unit toggle (°C/°F)
- 🌙 Dark mode theme
- 📍 Geolocation for auto-detection
- 📊 Weather charts and graphs
- 🔔 Weather alerts
- 💾 Save favorite locations
- 📱 Progressive Web App (PWA)
- 🌐 Multiple languages
- ⌨️ Keyboard shortcuts

---

## 📝 License

Free to use for personal and educational projects.

---

## 🙏 Credits

- **Design Inspiration**: [Notion](https://notion.so)
- **Weather Data**: [WeatherAPI.com](https://www.weatherapi.com)
- **Font**: [Inter by Rasmus Andersson](https://rsms.me/inter/)
- **Icons**: Custom SVG icons

---

## 💡 Tips

- 🔍 Search works with city names, ZIP codes, and coordinates
- ⏰ Dashboard auto-refreshes - no need to reload page
- 📱 Works perfectly on mobile devices
- 🎨 Fully customizable colors via CSS variables
- 🚀 Lightweight and fast - no heavy frameworks

---

**Built with ❤️ | Enjoy your weather dashboard! 🌤️**
