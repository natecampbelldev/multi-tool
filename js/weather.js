// Weather tool using Open-Meteo (no API key) with Chart.js
(function(){
    const inEl = document.getElementById('weather-city');
    const btn = document.getElementById('weather-search');
    const out = document.getElementById('weather-result');

    async function geocode(name){
        const u = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1`;
        const r = await fetch(u); const j = await r.json(); return j.results && j.results[0];
    }

    async function fetchWeather(lat,lon){
        const hourly = ['temperature_2m','apparent_temperature','relativehumidity_2m','precipitation','weathercode','windspeed_10m','winddirection_10m'].join(',');
        const daily = ['temperature_2m_max','temperature_2m_min','precipitation_sum','sunrise','sunset','weathercode'].join(',');
        const u = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=${hourly}&daily=${daily}&timezone=auto`;
        const r = await fetch(u); return r.json();
    }

    const weatherCodeMap = {
        0:['Clear','☀️'],1:['Mainly clear','🌤️'],2:['Partly cloudy','⛅'],3:['Overcast','☁️'],
        45:['Fog','🌫️'],48:['Depositing rime fog','🌫️'],
        51:['Light drizzle','🌦️'],53:['Moderate drizzle','🌦️'],55:['Dense drizzle','🌧️'],
        61:['Light rain','🌧️'],63:['Moderate rain','🌧️'],65:['Heavy rain','⛈️'],
        71:['Light snow','🌨️'],73:['Moderate snow','🌨️'],75:['Heavy snow','❄️'],
        80:['Rain showers','🌦️'],81:['Rain showers','🌦️'],82:['Violent rain showers','⛈️'],
        95:['Thunderstorm','⛈️'],96:['Thunderstorm with hail','⛈️'],99:['Severe thunderstorm','⛈️']
    };

    function codeToLabel(code){ return (weatherCodeMap[code] && weatherCodeMap[code][0]) || 'Unknown' }
    function codeToIcon(code){ return (weatherCodeMap[code] && weatherCodeMap[code][1]) || '❓' }

    function buildCurrentCard(geo, data){
        const cw = data.current_weather || {};
        const hourly = data.hourly || {};
        const idx = (hourly.time || []).indexOf(cw.time);
        const humidity = (hourly.relativehumidity_2m && idx>=0) ? hourly.relativehumidity_2m[idx] : '—';
        const precip = (hourly.precipitation && idx>=0) ? hourly.precipitation[idx] : '—';
        const ic = codeToIcon(cw.weathercode);
        return `
            <div class="card">
                <div style="display:flex;align-items:center;gap:1rem">
                    <div style="font-size:2.2rem">${ic}</div>
                    <div>
                        <strong style="font-size:1.15rem">${geo.name}, ${geo.country}</strong>
                        <div class="muted">Lat ${geo.latitude.toFixed(3)} · Lon ${geo.longitude.toFixed(3)}</div>
                    </div>
                </div>
                <div style="display:flex;gap:1.25rem;margin-top:.8rem;align-items:center">
                    <div style="font-size:1.6rem"><strong>${cw.temperature ?? '—'} °C</strong></div>
                    <div class="muted">Feels: ${ (hourly.apparent_temperature && idx>=0) ? hourly.apparent_temperature[idx] + ' °C' : '—' }</div>
                    <div class="muted">Humidity: ${humidity}%</div>
                    <div class="muted">Precip: ${precip} mm</div>
                    <div class="muted">Wind: ${cw.windspeed ?? '—'} m/s</div>
                </div>
            </div>
        `;
    }

    function buildDailyHtml(data){
        const days = data.daily || {};
        const count = Math.min((days.time||[]).length, 3);
        let out = '<div style="display:flex;gap:0.6rem;margin-top:1rem">';
        for(let i=0;i<count;i++){
            const wcode = days.weathercode ? days.weathercode[i] : null;
            out += `<div class="card" style="flex:1;text-align:center">
                <div class="muted">${days.time[i]}</div>
                <div style="font-size:1.2rem">${codeToIcon(wcode)} ${codeToLabel(wcode)}</div>
                <div><strong>${days.temperature_2m_max[i]}° / ${days.temperature_2m_min[i]}°</strong></div>
                <div class="muted">Precip: ${days.precipitation_sum[i]} mm</div>
            </div>`;
        }
        out += '</div>';
        return out;
    }

    function buildHourlyList(data){
        const hourly = data.hourly || {};
        const t = hourly.time || [];
        const temps = hourly.temperature_2m || [];
        const codes = hourly.weathercode || [];
        const nowIdx = 0;
        const slice = t.slice(nowIdx, nowIdx+24);
        let html = '<div style="display:flex;gap:.4rem;overflow:auto;padding-top:1rem">';
        slice.forEach((time,i)=>{
            const ti = time.split('T')[1] || time;
            html += `<div class="card" style="min-width:96px;text-align:center">
                <div class="muted">${ti}</div>
                <div style="font-size:1.1rem">${codeToIcon(codes[nowIdx+i])}</div>
                <div><strong>${temps[nowIdx+i]}°</strong></div>
            </div>`;
        });
        html += '</div>';
        return html;
    }

    function renderChart(canvas, labels, dataPoints){
        if(typeof Chart === 'undefined') return null;
        // ensure canvas sizing
        canvas.style.width = '100%';
        canvas.style.height = '220px';
        const ctx = canvas.getContext('2d');
        // destroy if exists
        if(canvas._chartInstance){ canvas._chartInstance.destroy(); canvas._chartInstance = null }
        canvas._chartInstance = new Chart(ctx, {
            type:'line',
            data:{ labels, datasets:[{ label:'Temperature (°C)', data:dataPoints, borderColor:'rgba(37,99,235,0.9)', backgroundColor:'rgba(37,99,235,0.12)', tension:0.25, pointRadius:2 }]},
            options:{ maintainAspectRatio:false, responsive:true, plugins:{ legend:{ display:false } }, scales:{ x:{ display:true }, y:{ display:true } } }
        });
        return canvas._chartInstance;
    }

    btn.addEventListener('click', async ()=>{
        const q = inEl.value.trim(); if(!q) return; out.textContent = 'Loading...';
        try{
            const geo = await geocode(q); if(!geo){ out.textContent = 'Location not found'; return }
            const data = await fetchWeather(geo.latitude, geo.longitude);
            out.innerHTML = '';
            // current card
            out.insertAdjacentHTML('beforeend', buildCurrentCard(geo, data));
            // daily 3-day
            out.insertAdjacentHTML('beforeend', buildDailyHtml(data));
            // hourly list
            out.insertAdjacentHTML('beforeend', buildHourlyList(data));
            // chart canvas
            const chartWrap = document.createElement('div'); chartWrap.style.marginTop = '1rem';
            const canvas = document.createElement('canvas'); chartWrap.appendChild(canvas); out.appendChild(chartWrap);
            const hourly = data.hourly || {};
            const labels = (hourly.time||[]).slice(0,24).map(s=>s.split('T')[1]||s);
            const points = (hourly.temperature_2m||[]).slice(0,24);
            renderChart(canvas, labels, points);
        }catch(e){ console.error(e); out.textContent = 'Error fetching weather' }
    });

    inEl.addEventListener('keyup', (e)=>{ if(e.key==='Enter') btn.click() });
})();
