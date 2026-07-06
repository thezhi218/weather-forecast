/* ===== 天气描述 → Emoji 映射 ===== */
const WEATHER_MAP = {
  sunny:         ['晴','Sunny','Clear','sunny','clear'],
  partly_cloudy: ['多云','Partly cloudy','Partly Cloudy','partly_cloudy'],
  cloudy:        ['阴','Cloudy','Overcast','cloudy','overcast'],
  rain:          ['雨','Rain','rain','shower','drizzle','Drizzle','Light rain','Moderate rain','Heavy rain','Patchy rain'],
  snow:          ['雪','Snow','snow','Sleet','sleet'],
  thunder:       ['雷','Thunder','thunder','Storm'],
  fog:           ['雾','Fog','fog','Mist','mist','Haze'],
};

const EMOJI_MAP = {
  sunny: '☀️', partly_cloudy: '⛅', cloudy: '☁️',
  rain: '🌧️', snow: '❄️', thunder: '⛈️', fog: '🌫️',
};

/* ===== 天气描述 → Emoji ===== */
function weatherEmoji(desc) {
  if (!desc) return '🌈';
  for (const [key, words] of Object.entries(WEATHER_MAP)) {
    if (words.some(w => desc.includes(w))) return EMOJI_MAP[key] || '🌤️';
  }
  return '🌤️';
}

/* ===== 天气描述 → 背景主题 ===== */
function weatherBg(desc) {
  if (!desc) return 'clear';
  for (const [key, words] of Object.entries(WEATHER_MAP)) {
    if (words.some(w => desc.includes(w))) {
      if (key === 'rain' || key === 'thunder') return 'rainy';
      if (key === 'snow') return 'snow';
      if (key === 'cloudy') return 'cloudy';
      return 'clear';
    }
  }
  const h = new Date().getHours();
  if (h < 6 || h > 19) return 'night';
  return 'clear';
}

/* ===== 切换页面状态 ===== */
function toggleState(state) {
  ['content', 'loading', 'error', 'empty'].forEach(s => {
    document.getElementById(s).classList.toggle('hidden', s !== state);
  });
}

/* ===== 渲染天气数据 ===== */
function render(data) {
  const c = data.current_condition[0];
  const weather = data.weather || [];
  const loc = data.nearest_area?.[0] || {};
  const area = [loc.areaName?.value, loc.region?.value, loc.country?.value]
    .filter(Boolean).join(', ');

  document.getElementById('locationText').textContent =
    '📍 ' + (area || '未知位置') + '  更新于 ' + (c.observation_time || '');

  const desc = c.weatherDesc?.[0]?.value || '';
  document.getElementById('weatherIcon').textContent = weatherEmoji(desc);
  document.getElementById('tempNow').textContent = c.temp_C || '--';
  document.getElementById('weatherDesc').textContent = desc;
  document.getElementById('feelsLike').textContent = (c.FeelsLikeC || '--') + '°C';
  document.getElementById('humidity').textContent = (c.humidity || '--') + '%';
  document.getElementById('windSpeed').textContent = c.windspeedKmph || '--';
  document.getElementById('visibility').textContent = c.visibility || '--';

  // 三天预报
  const row = document.getElementById('forecastRow');
  const dayMap = ['周日','周一','周二','周三','周四','周五','周六'];
  row.innerHTML = weather.slice(0, 3).map(d => {
    const icon = weatherEmoji(d.hourly?.[4]?.weatherDesc?.[0]?.value || '');
    const dayName = dayMap[new Date(d.date).getDay()] || '';
    return `<div class="fc-day">
      <div class="day">${dayName}</div>
      <div class="date">${d.date}</div>
      <div class="icon">${icon}</div>
      <div class="hi">${d.maxtempC || '--'}°</div>
      <div class="lo">${d.mintempC || '--'}°</div>
    </div>`;
  }).join('');

  // 切换背景
  document.body.className = weatherBg(desc);
}

/* ===== 搜索城市 ===== */
async function searchCity(city) {
  document.getElementById('cityInput').value = city;
  await search();
}

async function search() {
  const city = document.getElementById('cityInput').value.trim();
  if (!city) return;

  document.querySelectorAll('.cities button').forEach(b => {
    b.classList.toggle('active', b.textContent.trim() === city);
  });

  toggleState('loading');
  try {
    const res = await fetch(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
    if (!res.ok) throw new Error('城市未找到');
    const data = await res.json();
    render(data);
    toggleState('content');
  } catch (e) {
    toggleState('error');
    document.getElementById('errorText').textContent =
      e.message === 'Failed to fetch'
        ? '网络异常，请检查网络连接'
        : '未找到该城市，请检查拼写';
  }
}

/* ===== GPS 定位 ===== */
function locate() {
  if (!navigator.geolocation) {
    alert('浏览器不支持定位');
    return;
  }
  toggleState('loading');
  navigator.geolocation.getCurrentPosition(async pos => {
    const { latitude, longitude } = pos.coords;
    try {
      const res = await fetch(`https://wttr.in/${latitude},${longitude}?format=j1`);
      const data = await res.json();
      const city = data.nearest_area?.[0]?.areaName?.[0]?.value || '当前城市';
      document.getElementById('cityInput').value = city;
      render(data);
      toggleState('content');
    } catch (e) {
      toggleState('error');
      document.getElementById('errorText').textContent = '定位查询失败';
    }
  }, () => {
    toggleState('error');
    document.getElementById('errorText').textContent = '定位失败，请手动搜索';
  });
}

// 回车搜索
document.getElementById('cityInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') search();
});

// 默认加载北京
searchCity('Beijing');
