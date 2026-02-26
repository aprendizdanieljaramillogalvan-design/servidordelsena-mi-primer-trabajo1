// ===================== TAB NAVIGATION =====================
function showTab(name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById('screen-' + name).classList.add('active');
    document.getElementById('tab-' + name).classList.add('active');
}

// ===================== ECOCALC API =====================
const API_URL = 'http://localhost:3000';

function obtenerInputs() {
    const n1     = parseFloat(document.getElementById('movilNum1').value);
    const n2     = parseFloat(document.getElementById('movilNum2').value);
    const nombre = document.getElementById('movilNombre').value || "Anónimo";
    return { n1, n2, nombre };
}

function mostrar(texto) {
    document.getElementById('movilPantalla').innerText = texto;
}

function hablar(texto) {
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(texto);
    utt.lang = 'es-ES';
    const sel = document.getElementById('voice-select');
    if (voices && voices[sel.value]) utt.voice = voices[sel.value];
    utt.rate  = parseFloat(document.getElementById('rate').value) || 1;
    utt.pitch = parseFloat(document.getElementById('pitch').value) || 1;
    utt.onstart = () => {
        vizEl.classList.add('speaking');
        const st = document.getElementById('speech-status');
        st.textContent = 'Hablando...';
        st.className = 'speech-status on';
    };
    utt.onend = utt.onerror = () => {
        vizEl.classList.remove('speaking');
        const st = document.getElementById('speech-status');
        st.textContent = 'Listo.';
        st.className = 'speech-status';
    };
    window.speechSynthesis.speak(utt);
}

async function speakResult(contexto) {
    const st = document.getElementById('speech-status');
    st.textContent = 'IA generando respuesta...';
    st.className = 'speech-status on';
    try {
        const response = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: "claude-sonnet-4-20250514",
                max_tokens: 1000,
                system: "Eres una asistente de voz amable y simpática de una calculadora llamada EcoCalc. Cuando el usuario haga una operación, anuncia el resultado de forma natural, breve y conversacional en español. Responde SOLO con el texto a leer en voz alta, sin comillas, sin emojis, sin explicaciones extra. Máximo 2 oraciones.",
                messages: [{ role: "user", content: contexto }]
            })
        });
        const data = await response.json();
        const texto = data.content?.[0]?.text?.trim() || contexto;
        hablar(texto);
    } catch (e) {
        hablar(contexto);
        st.textContent = 'Sin IA, usando texto directo.';
    }
}

function setConexion(online) {
    const el = document.getElementById('apiStatus');
    if (online) {
        el.className = 'api-status status-connected';
        el.innerText = 'API Online';
    } else {
        el.className = 'api-status status-disconnected';
        el.innerText = 'API Error';
    }
}

async function enviarAlServidor(operacion, resultado) {
    const { n1, n2, nombre } = obtenerInputs();
    const datos = {
        usuario: nombre, operacion,
        entrada: [n1, n2], resultado,
        timestamp: new Date()
    };
    try {
        const respuesta = await fetch(`${API_URL}/calculos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(datos)
        });
        setConexion(respuesta.ok);
    } catch (error) {
        setConexion(false);
    }
}

function movilSumar()       { const {n1,n2}=obtenerInputs(); if(isNaN(n1)||isNaN(n2)){mostrar("Ingresa números");speakResult("Por favor ingresa números");return;} const r=n1+n2;         mostrar(r); speakResult(`El resultado de la suma es ${r}`);              enviarAlServidor("suma",r); }
function movilRestar()      { const {n1,n2}=obtenerInputs(); if(isNaN(n1)||isNaN(n2)){mostrar("Ingresa números");speakResult("Por favor ingresa números");return;} const r=n1-n2;         mostrar(r); speakResult(`El resultado de la resta es ${r}`);              enviarAlServidor("resta",r); }
function movilMultiplicar() { const {n1,n2}=obtenerInputs(); if(isNaN(n1)||isNaN(n2)){mostrar("Ingresa números");speakResult("Por favor ingresa números");return;} const r=n1*n2;         mostrar(r); speakResult(`El resultado de la multiplicación es ${r}`);    enviarAlServidor("multiplicacion",r); }
function movilDividir()     { const {n1,n2}=obtenerInputs(); if(isNaN(n1)||isNaN(n2)){mostrar("Ingresa números");speakResult("Por favor ingresa números");return;} if(n2===0){mostrar("Error: Div/0");speakResult("Error: división entre cero");return;} const r=n1/n2; mostrar(r.toFixed(2)); speakResult(`El resultado de la división es ${r.toFixed(2)}`); enviarAlServidor("division",r); }
function movilPorcentaje()  { const {n1,n2}=obtenerInputs(); if(isNaN(n1)||isNaN(n2)){mostrar("Ingresa números");speakResult("Por favor ingresa números");return;} const r=n1%n2;         mostrar(r); speakResult(`El módulo es ${r}`);                            enviarAlServidor("modulo",r); }
function movilSaludar()     { const {nombre}=obtenerInputs(); mostrar(`¡Hola, ${nombre}! 🌿`); speakResult(`¡Hola, ${nombre}! Bienvenido a EcoCalc`); }
function movilRaiz()        { const {n1}=obtenerInputs();     if(isNaN(n1)){mostrar("Ingresa un número");speakResult("Por favor ingresa un número");return;} if(n1<0){mostrar("Error: negativo");speakResult("Error: no se puede calcular la raíz de un número negativo");return;} const r=Math.sqrt(n1); mostrar(r.toFixed(4)); speakResult(`La raíz cuadrada es ${r.toFixed(4)}`); enviarAlServidor("raiz",r); }
function movilPotencia()    { const {n1,n2}=obtenerInputs(); if(isNaN(n1)||isNaN(n2)){mostrar("Ingresa números");speakResult("Por favor ingresa números");return;} const r=Math.pow(n1,n2); mostrar(r); speakResult(`El resultado de la potencia es ${r}`);       enviarAlServidor("potencia",r); }

async function obtenerUltimoCalculo() {
    try {
        const res = await fetch(`${API_URL}/calculos/ultimo`);
        if (res.ok) {
            const data = await res.json();
            document.getElementById('ultimoPantalla').innerText = `Último: ${data.resultado} (${data.operacion})`;
            mostrar(`Último: ${data.resultado} (${data.operacion})`);
            speakResult(`El último cálculo fue una ${data.operacion} con resultado ${data.resultado}`);
            setConexion(true);
        } else {
            const err = await res.json();
            document.getElementById('ultimoPantalla').innerText = err.error || "No hay datos";
        }
    } catch (e) {
        setConexion(false);
        document.getElementById('ultimoPantalla').innerText = "Error de conexión";
    }
}

document.addEventListener('DOMContentLoaded', () => {
    fetch(`${API_URL}/calculos`)
        .then(res => setConexion(res.ok))
        .catch(() => setConexion(false));
});

// ===================== WEB SPEECH API =====================
const vizEl = document.getElementById('visualizer');
for (let i = 0; i < 22; i++) {
    const b = document.createElement('div');
    b.className = 'vbar';
    b.style.animationDelay = `${Math.random()*0.4}s`;
    vizEl.appendChild(b);
}

let voices = [];
function loadVoices() {
    voices = window.speechSynthesis.getVoices();
    const sel = document.getElementById('voice-select');
    sel.innerHTML = '';
    const spanish = voices.filter(v => v.lang.startsWith('es'));
    const list = spanish.length ? spanish : voices.slice(0, 15);
    list.forEach((v, i) => {
        const o = document.createElement('option');
        o.value = i;
        o.textContent = `${v.name.substring(0,22)} (${v.lang})`;
        sel.appendChild(o);
    });
    const femaleKeywords = ['female','mujer','paulina','mónica','monica','elena','lucia','lucía','conchita','marisol','paloma','ximena','valentina','isabela','sabina','sara','laura','maria','sofía','sofia'];
    const femaleIdx = list.findIndex(v => femaleKeywords.some(k => v.name.toLowerCase().includes(k)));
    if (femaleIdx !== -1) {
        sel.selectedIndex = femaleIdx;
    } else {
        const mxIdx = list.findIndex(v => v.lang === 'es-MX' || v.lang === 'es-ES');
        if (mxIdx !== -1) sel.selectedIndex = mxIdx;
    }
    if (!list.length) sel.innerHTML = '<option>Sin voces</option>';
    voices = list;
}
window.speechSynthesis.onvoiceschanged = loadVoices;
loadVoices();

document.getElementById('rate').oninput = function() {
    document.getElementById('rate-val').textContent = parseFloat(this.value).toFixed(1) + '×';
};
document.getElementById('pitch').oninput = function() {
    document.getElementById('pitch-val').textContent = parseFloat(this.value).toFixed(1);
};

function speak() {
    const text = document.getElementById('speech-text').value.trim();
    if (!text) return;
    hablar(text);
}

function stopSpeech() {
    window.speechSynthesis.cancel();
    vizEl.classList.remove('speaking');
    document.getElementById('speech-status').textContent = 'Detenido.';
    document.getElementById('speech-status').className = 'speech-status';
}

// ===================== IoT SIMULATION =====================
let iotInterval = null;
const hist = { temp: [], hum: [], air: [] };
const MAX_H = 18;

function sensorClass(type, val) {
    if (type==='temp') return val>35?'bad':val>28?'warn':'';
    if (type==='hum')  return (val>80||val<25)?'warn':'';
    if (type==='air')  return val>150?'bad':val>100?'warn':'';
    return '';
}

function updateSensor(id, raw, type) {
    const el   = document.getElementById('val-' + id);
    const card = document.getElementById('card-' + id);
    el.textContent = raw;
    el.className = 'sensor-val ' + sensorClass(type, parseFloat(raw));
    card.classList.toggle('alert', sensorClass(type, parseFloat(raw)) === 'bad');
    card.classList.remove('flash');
    void card.offsetWidth;
    card.classList.add('flash');
}

function drawSpark(svgId, data) {
    const svg = document.getElementById(svgId);
    if (!svg || data.length < 2) return;
    const w = svg.clientWidth || 60, h = svg.clientHeight || 20;
    const min = Math.min(...data), max = Math.max(...data), range = max - min || 1;
    const pts = data.map((v, i) => {
        const x = (i/(data.length-1))*w;
        const y = h - ((v-min)/range)*(h-4) - 2;
        return `${x},${y}`;
    }).join(' ');
    svg.innerHTML = `<polyline points="${pts}" fill="none" stroke="rgba(0,245,196,0.55)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function readSensors() {
    const temp = (Math.random()*35+10).toFixed(1);
    const hum  = Math.floor(Math.random()*60+20);
    const air  = Math.floor(Math.random()*200+10);

    hist.temp.push(parseFloat(temp));
    hist.hum.push(hum);
    hist.air.push(air);
    ['temp','hum','air'].forEach(k => { if(hist[k].length>MAX_H) hist[k].shift(); });

    updateSensor('temp', temp, 'temp');
    updateSensor('hum',  hum,  'hum');
    updateSensor('air',  air,  'air');

    drawSpark('spark-temp', hist.temp);
    drawSpark('spark-hum',  hist.hum);
    drawSpark('spark-air',  hist.air);

    const now = new Date().toLocaleTimeString('es-CO',{hour12:false});
    const airTxt = air>150?`<span class="wrn">⚠ AQI ALTO</span>`:air>100?`<span class="wrn">~ MOD</span>`:'';
    addIoTLog(`<span class="ts">[${now}]</span> temp=<span class="val">${temp}°C</span> hum=<span class="val">${hum}%</span> aqi=<span class="val">${air}</span> ${airTxt}`);
}

function addIoTLog(html) {
    const log  = document.getElementById('iot-log');
    const line = document.createElement('div');
    line.className = 'log-entry';
    line.innerHTML = html;
    log.appendChild(line);
    log.scrollTop = log.scrollHeight;
    while (log.children.length > 40) log.removeChild(log.firstChild);
}

function toggleIoT() {
    if (iotInterval) {
        clearInterval(iotInterval);
        iotInterval = null;
        document.getElementById('iot-btn').textContent = '▶ INICIAR';
        document.getElementById('iot-status').textContent = 'OFFLINE';
        document.getElementById('dot').classList.remove('live');
        addIoTLog('<span style="color:#ff3d6b">// Simulación detenida.</span>');
    } else {
        readSensors();
        iotInterval = setInterval(readSensors, 2000);
        document.getElementById('iot-btn').textContent = '■ DETENER';
        document.getElementById('iot-status').textContent = 'EN VIVO · 2s';
        document.getElementById('dot').classList.add('live');
        addIoTLog('<span style="color:#00f5c4">// Sensores iniciados...</span>');
    }
}

function clearIoTLog() {
    document.getElementById('iot-log').innerHTML = '';
}
