export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/") {
      return new Response(
        JSON.stringify({
          name: "elninjo",
          status: "running",
          message: "Hello from your Cloudflare Worker!",
          timestamp: new Date().toISOString(),
        }),
        {
          headers: { "Content-Type": "application/json" },
        }
      );
    }

    if (url.pathname === "/health") {
      return new Response("OK", { status: 200 });
    }

    return new Response("Not Found", { status: 404 });
  },
};
// mobile-server/src/index.js
const express = require('express');
const https = require('https');
const fs = require('fs');
const WebSocket = require('ws');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Configuration
const config = require('./config/mobile-config.json');
const DELTA_CONFIG = require('./config/delta-config.json');

const app = express();
const PORT = process.env.MOBILE_PORT || 8443;

// Security middleware
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            connectSrc: ["'self'", "wss://*.127.0.0.1"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"]
        }
    }
}));

// CORS for mobile apps only
app.use(cors({
    origin: function(origin, callback) {
        // Allow mobile app origins and web server
        const allowedOrigins = [
            'https://delta-system.com',
            'capacitor://localhost',
            'ionic://localhost'
        ];
        
        if (!origin || allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true
}));

// Rate limiting for mobile API
const mobileLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this device'
});

app.use('/api/mobile/', mobileLimiter);

// Mobile-specific middleware
app.use((req, res, next) => {
    // Check for mobile headers
    const deviceId = req.headers['x-device-id'];
    const appVersion = req.headers['x-app-version'];
    const platform = req.headers['x-platform'];
    
    if (!deviceId && req.path.startsWith('/api/mobile/')) {
        return res.status(401).json({ 
            error: 'Mobile device identification required' 
        });
    }
    
    // Attach mobile context to request
    req.mobileContext = {
        deviceId,
        appVersion,
        platform,
        timestamp: Date.now()
    };
    
    next();
});

//
