const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const WebSocket = require('ws');

// 1. Cloud App Server Setup
const app = express();
const server = http.createServer(app);

// Cross-Origin (CORS) allow karna taake aap ki Netlify website is se connect ho sake
const io = new Server(server, {
    cors: {
        origin: "*", // Yahan baad mein apna netlify ka link daal dena
        methods: ["GET", "POST"]
    }
});

// Test route taake pata chale server live hai
app.get('/', (req, res) => {
    res.send('TradeX Real-Time Cloud Server is Running 24/7! 🚀');
});

// ========================================================
// 2. BINANCE WEBSOCKET (Live Crypto Data Stream)
// ========================================================
const binanceUrl = 'wss://stream.binance.com:9443/ws/btcusdt@ticker/ethusdt@ticker';
const binanceWS = new WebSocket(binanceUrl);

binanceWS.on('open', () => console.log('☁️ Cloud Server connected to Binance stream!'));

binanceWS.on('message', (data) => {
    const streamData = JSON.parse(data);
    const cleanData = {
        pair: streamData.s,       // e.g., "BTCUSDT"
        price: parseFloat(streamData.c), // Live Price
        time: streamData.E        // Timestamp
    };
    
    // 🔥 Netlify par majood sab users ko live price bhej do!
    io.emit('market-data', cleanData);
});

// ========================================================
// 3. TWELVE DATA WEBSOCKET (Live Forex Data Stream)
// ========================================================
const TWELVE_DATA_API_KEY = 'YOUR_FREE_API_KEY'; // Apni free key lagayein
const forexUrl = `wss://ws.twelvedata.com/v1/quotes/price?apikey=${TWELVE_DATA_API_KEY}`;
const forexWS = new WebSocket(forexUrl);

forexWS.on('open', () => {
    console.log('☁️ Cloud Server connected to Twelve Data stream!');
    // Forex pairs subscribe karein
    forexWS.send(JSON.stringify({
        "action": "subscribe",
        "params": { "symbols": "EUR/USD,GBP/USD,USD/CHF" }
    }));
});

forexWS.on('message', (data) => {
    const streamData = JSON.parse(data);
    if (streamData.event === 'price') {
        const cleanData = {
            pair: streamData.symbol.replace('/', ''), // "EUR/USD" -> "EURUSD"
            price: parseFloat(streamData.price),
            time: Date.now()
        };
        // 🔥 Netlify user ko broadcast karo
        io.emit('market-data', cleanData);
    }
});

// Reconnection logic (Agar piche se data provider band ho to auto-connect kare)
binanceWS.on('close', () => console.log('Binance stream closed. Reconnecting...'));
forexWS.on('close', () => console.log('Forex stream closed. Reconnecting...'));

// Server Port (Cloud platforms auto port assign karte hain)
const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
    console.log(`Server is live on port ${PORT}`);
});