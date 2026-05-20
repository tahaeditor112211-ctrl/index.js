const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const WebSocket = require('ws');

// 1. Cloud App Server Configuration
const app = express();
const server = http.createServer(app);

// CORS Policy bypass karna taake aap ki Netlify website is se bina ruke connect ho sake
const io = new Server(server, {
    cors: {
        origin: "*", 
        methods: ["GET", "POST"]
    }
});

// Test Message: Check karne ke liye ke cloud server live chal raha hai ya nahi
app.get('/', (req, res) => {
    res.send('🚀 TradeX Engine is Running 24/7 on Railway Cloud! Everything is Perfect.');
});

// ========================================================
// 2. BINANCE WEBSOCKET (Live Crypto Data Engine)
// ========================================================
const binanceUrl = 'wss://stream.binance.com:9443/ws/btcusdt@ticker/ethusdt@ticker';
let binanceWS = new WebSocket(binanceUrl);

function connectBinance() {
    binanceWS.on('open', () => console.log('☁️ Cloud Engine connected to Binance Stream!'));

    binanceWS.on('message', (data) => {
        try {
            const streamData = JSON.parse(data);
            const cleanData = {
                pair: streamData.s,               // e.g., "BTCUSDT"
                price: parseFloat(streamData.c), // Live Price
                time: streamData.E                // Live Timestamp
            };
            
            // 🔥 Netlify par majood aap ki website ko live price bhej do!
            io.emit('market-data', cleanData);
        } catch (err) {
            console.error('Error parsing Binance data:', err);
        }
    });

    binanceWS.on('close', () => {
        console.log('Binance stream closed. Reconnecting in 5 seconds...');
        setTimeout(connectBinance, 5000);
    });

    binanceWS.on('error', (err) => console.error('Binance WebSocket Error:', err));
}
connectBinance();

// ========================================================
// 3. TWELVE DATA WEBSOCKET (Live Forex Data Engine)
// ========================================================
// 💡 NOTE: Is key par direct demo data chalega. Agar band ho jaye, to Twelve Data se free key le kar yahan daal dena.
const TWELVE_DATA_API_KEY = 'demo'; 
const forexUrl = `wss://ws.twelvedata.com/v1/quotes/price?apikey=${TWELVE_DATA_API_KEY}`;
let forexWS = new WebSocket(forexUrl);

function connectForex() {
    forexWS.on('open', () => {
        console.log('☁️ Cloud Engine connected to Twelve Data Forex Stream!');
        // Forex pairs subscribe karein
        forexWS.send(JSON.stringify({
            "action": "subscribe",
            "params": { "symbols": "EUR/USD,GBP/USD,USD/CHF" }
        }));
    });

    forexWS.on('message', (data) => {
        try {
            const streamData = JSON.parse(data);
            if (streamData.event === 'price') {
                const cleanData = {
                    pair: streamData.symbol.replace('/', ''), // "EUR/USD" -> "EURUSD"
                    price: parseFloat(streamData.price),
                    time: Date.now()
                };
                // 🔥 Netlify website par live forex push karo
                io.emit('market-data', cleanData);
            }
        } catch (err) {
            console.error('Error parsing Forex data:', err);
        }
    });

    forexWS.on('close', () => {
        console.log('Forex stream closed. Reconnecting in 5 seconds...');
        setTimeout(connectForex, 5000);
    });

    forexWS.on('error', (err) => console.error('Forex WebSocket Error:', err));
}
connectForex();

// ========================================================
// 4. SERVER BINDING (Railway Compatible)
// ========================================================
const PORT = process.env.PORT || 4000;
server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server successfully deployed on port ${PORT} 🚀`);
});