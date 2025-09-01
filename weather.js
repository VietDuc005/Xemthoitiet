// === OpenWeatherMap config ===
const API_KEY = '0ebfbaa08b1b6b9edc70f69097a00f7c'; // dùng key của bạn
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

// === Helpers ===
function getWeatherIcon(iconCode) {
    // Dùng emoji thay vì icon ảnh
    const iconMap = {
        '01d': '☀️', '01n': '🌙',
        '02d': '⛅', '02n': '☁️',
        '03d': '☁️', '03n': '☁️',
        '04d': '☁️', '04n': '☁️',
        '09d': '🌧️', '09n': '🌧️',
        '10d': '🌦️', '10n': '🌧️',
        '11d': '⛈️', '11n': '⛈️',
        '13d': '❄️', '13n': '❄️',
        '50d': '🌫️', '50n': '🌫️'
    };
    return iconMap[iconCode] || '🌤️';
}

function formatTime(timestampSeconds) {
    // OpenWeather trả giây từ epoch
    return new Date(timestampSeconds * 1000).toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    return days[date.getDay()];
}

// === API calls ===
async function fetchWeatherData(city) {
    try {
        const url = `${BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=vi`;
        const res = await fetch(url);
        if (!res.ok) {
            const msg = res.status === 404 ? 'Không tìm thấy thành phố' : `Lỗi ${res.status}`;
            throw new Error(msg);
        }
        return await res.json();
    } catch (err) {
        throw new Error('Không thể lấy dữ liệu thời tiết: ' + err.message);
    }
}

async function fetchForecastData(city) {
    try {
        const url = `${BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=metric&lang=vi`;
        const res = await fetch(url);
        if (!res.ok) {
            const msg = res.status === 404 ? 'Không tìm thấy dự báo cho thành phố' : `Lỗi ${res.status}`;
            throw new Error(msg);
        }
        const data = await res.json();
        // Lọc 5 bản ghi tại mốc 12:00:00 (OpenWeather trả dữ liệu mỗi 3 giờ)
        const dailyNoon = data.list.filter(item => item.dt_txt.includes('12:00:00')).slice(0, 5);
        return { list: dailyNoon };
    } catch (err) {
        throw new Error('Không thể lấy dữ liệu dự báo: ' + err.message);
    }
}

// === UI renderers ===
function displayWeather(data) {
    const temp = Math.round(data.main.temp);
    const feelsLike = Math.round(data.main.feels_like);
    const weather = data.weather[0];
    const iconEmoji = getWeatherIcon(weather.icon);

    // KHÔNG chia /1000 — formatTime đã nhân 1000 bên trong
    const sunrise = formatTime(data.sys.sunrise);
    const sunset  = formatTime(data.sys.sunset);

    return `
        <div class="weather-card">
            <div class="current-weather">
                <div class="weather-main">
                    <div class="weather-icon" style="font-size: 4rem;">${iconEmoji}</div>
                    <div class="weather-info">
                        <h2>${data.name}</h2>
                        <div class="location">${data.sys.country}</div>
                        <div class="description">${weather.description}</div>
                    </div>
                </div>
                <div class="temperature">${temp}°C</div>
            </div>
            
            <div class="weather-details">
                <div class="detail-item">
                    <div class="label">Cảm giác như</div>
                    <div class="value">${feelsLike}°C</div>
                </div>
                <div class="detail-item">
                    <div class="label">Độ ẩm</div>
                    <div class="value">${data.main.humidity}%</div>
                </div>
                <div class="detail-item">
                    <div class="label">Áp suất</div>
                    <div class="value">${data.main.pressure} hPa</div>
                </div>
                <div class="detail-item">
                    <div class="label">Tốc độ gió</div>
                    <div class="value">${data.wind.speed} m/s</div>
                </div>
                <div class="detail-item">
                    <div class="label">Tầm nhìn</div>
                    <div class="value">${(data.visibility / 1000).toFixed(1)} km</div>
                </div>
                <div class="detail-item">
                    <div class="label">Mặt trời mọc</div>
                    <div class="value">${sunrise}</div>
                </div>
            </div>
        </div>
    `;
}

function displayForecast(data) {
    const forecast = data.list.slice(0, 5);
    const forecastHTML = forecast.map(item => {
        const temp = Math.round(item.main.temp);
        const iconEmoji = getWeatherIcon(item.weather[0].icon);
        const day = formatDate(item.dt_txt);
        return `
            <div class="forecast-item">
                <div class="day">${day}</div>
                <div class="forecast-icon" style="font-size: 2rem;">${iconEmoji}</div>
                <div class="temp">${temp}°C</div>
            </div>
        `;
    }).join('');

    return `
        <div class="weather-card">
            <h3 style="margin-bottom: 20px; text-align: center;">Dự báo 5 ngày tới</h3>
            <div class="forecast-container">
                ${forecastHTML}
            </div>
        </div>
    `;
}

// === Actions ===
async function searchWeather() {
    const city = document.getElementById('cityInput').value.trim();
    if (!city) {
        alert('Vui lòng nhập tên thành phố');
        return;
    }
    
    document.getElementById('weatherContent').innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            Đang tải thời tiết cho ${city}...
        </div>
    `;
    
    try {
        const [weatherData, forecastData] = await Promise.all([
            fetchWeatherData(city),
            fetchForecastData(city)
        ]);
        
        const weatherHTML = displayWeather(weatherData);
        const forecastHTML = displayForecast(forecastData);
        document.getElementById('weatherContent').innerHTML = weatherHTML + forecastHTML;
    } catch (error) {
        document.getElementById('weatherContent').innerHTML = `
            <div class="error">
                ❌ ${error.message}
                <br><br>
                <small>Không thể tải dữ liệu từ OpenWeatherMap.</small>
            </div>
        `;
    }
}

async function getCurrentLocationWeather() {
    if (!navigator.geolocation) {
        alert('Trình duyệt không hỗ trợ định vị');
        return;
    }
    
    document.getElementById('weatherContent').innerHTML = `
        <div class="loading">
            <div class="spinner"></div>
            Đang xác định vị trí của bạn...
        </div>
    `;
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            try {
                const { latitude, longitude } = position.coords;

                const weatherUrl = `${BASE_URL}/weather?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric&lang=vi`;
                const forecastUrl = `${BASE_URL}/forecast?lat=${latitude}&lon=${longitude}&appid=${API_KEY}&units=metric&lang=vi`;

                const [weatherRes, forecastRes] = await Promise.all([fetch(weatherUrl), fetch(forecastUrl)]);
                if (!weatherRes.ok || !forecastRes.ok) throw new Error('Lỗi khi gọi API');

                const weatherData = await weatherRes.json();
                const forecastRaw = await forecastRes.json();
                const dailyNoon = forecastRaw.list.filter(item => item.dt_txt.includes('12:00:00')).slice(0, 5);
                const forecastData = { list: dailyNoon };

                const weatherHTML = displayWeather(weatherData);
                const forecastHTML = displayForecast(forecastData);
                document.getElementById('weatherContent').innerHTML = weatherHTML + forecastHTML;
            } catch (error) {
                document.getElementById('weatherContent').innerHTML = `
                    <div class="error">❌ ${error.message}</div>
                `;
            }
        },
        (error) => {
            document.getElementById('weatherContent').innerHTML = `
                <div class="error">
                    ❌ Không thể xác định vị trí: ${error.message}
                    <br><br>
                    Vui lòng cho phép truy cập vị trí hoặc tìm kiếm thành phố thủ công.
                </div>
            `;
        }
    );
}

// === Boot & events ===
window.onload = function() {
    getCurrentLocationWeather();
};

document.getElementById('cityInput').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        searchWeather();
    }
});
