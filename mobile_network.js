// mobile_network.js - Mobile app network handling
import NetInfo from '@react-native-community/netinfo';
import BackgroundTimer from 'react-native-background-timer';

class MobileNetworkManager {
    constructor() {
        this.networkState = {
            isConnected: false,
            type: null,
            effectiveType: null,
            isWifi: false,
            isCellular: false,
            isEthernet: false,
            isUnknown: true
        };
        
        this.qualityMetrics = {
            latency: 0,
            downloadSpeed: 0,
            uploadSpeed: 0,
            packetLoss: 0,
            jitter: 0
        };
        
        this.regionPreferences = [];
        this.connectionHistory = [];
        
        this.init();
    }
    
    init() {
        // Subscribe to network state changes
        this.unsubscribe = NetInfo.addEventListener(state => {
            this.handleNetworkChange(state);
        });
        
        // Start periodic quality checks
        this.startQualityMonitoring();
        
        // Load region preferences
        this.loadRegionPreferences();
    }
    
    handleNetworkChange(state) {
        this.networkState = {
            isConnected: state.isConnected,
            type: state.type,
            effectiveType: state.details?.effectiveType,
            isWifi: state.type === 'wifi',
            isCellular: state.type === 'cellular',
            isEthernet: state.type === 'ethernet',
            isUnknown: state.type === 'unknown'
        };
        
        console.log('Network changed:', this.networkState);
        
        // Adjust settings based on network
        this.adjustForNetwork();
        
        // Notify app components
        this.emitNetworkChange();
        
        // Log connection event
        this.logConnectionEvent();
    }
    
    adjustForNetwork() {
        if (this.networkState.isWifi) {
            // High bandwidth settings
            this.configureForHighBandwidth();
        } else if (this.networkState.isCellular) {
            // Cellular settings
            switch (this.networkState.effectiveType) {
                case '4g':
                    this.configureFor4G();
                    break;
                case '3g':
                    this.configureFor3G();
                    break;
                case '2g':
                    this.configureFor2G();
                    break;
                default:
                    this.configureForLowBandwidth();
            }
        } else {
            // Conservative settings
            this.configureForLowBandwidth();
        }
    }
    
    configureForHighBandwidth() {
        // Optimal settings for WiFi
        this.connectionSettings = {
            uploadChunkSize: 1024 * 1024, // 1MB chunks
            downloadBufferSize: 1024 * 512, // 512KB buffer
            maxParallelUploads: 3,
            maxParallelDownloads: 2,
            preloadDistance: 3, // Preload 3 items ahead
            cacheSize: 1024 * 1024 * 100, // 100MB cache
            retryDelay: 1000,
            timeout: 30000
        };
    }
    
    configureFor4G() {
        // Balanced settings for 4G
        this.connectionSettings = {
            uploadChunkSize: 256 * 1024, // 256KB chunks
            downloadBufferSize: 128 * 1024, // 128KB buffer
            maxParallelUploads: 2,
            maxParallelDownloads: 1,
            preloadDistance: 1,
            cacheSize: 1024 * 1024 * 50, // 50MB cache
            retryDelay: 2000,
            timeout: 15000
        };
    }
    
    configureForLowBandwidth() {
        // Conservative settings for poor connections
        this.connectionSettings = {
            uploadChunkSize: 64 * 1024, // 64KB chunks
            downloadBufferSize: 32 * 1024, // 32KB buffer
            maxParallelUploads: 1,
            maxParallelDownloads: 1,
            preloadDistance: 0,
            cacheSize: 1024 * 1024 * 10, // 10MB cache
            retryDelay: 5000,
            timeout: 10000,
            enableCompression: true,
            reduceQuality: true
        };
    }
    
    async checkNetworkQuality() {
        const tests = [];
        
        // Latency test
        const latency = await this.testLatency();
        tests.push({ type: 'latency', value: latency });
        
        // Download speed test
        if (this.networkState.isConnected) {
            const downloadSpeed = await this.testDownloadSpeed();
            tests.push({ type: 'download', value: downloadSpeed });
            
            // Upload speed test (small payload)
            const uploadSpeed = await this.testUploadSpeed();
            tests.push({ type: 'upload', value: uploadSpeed });
        }
        
        // Calculate quality score
        const score = this.calculateQualityScore(tests);
        
        this.qualityMetrics = {
            latency: tests.find(t => t.type === 'latency')?.value || 0,
            downloadSpeed: tests.find(t => t.type === 'download')?.value || 0,
            uploadSpeed: tests.find(t => t.type === 'upload')?.value || 0,
            score: score,
            timestamp: Date.now()
        };
        
        return this.qualityMetrics;
    }
    
    async selectOptimalRegion() {
        const quality = await this.checkNetworkQuality();
        
        // Prioritize regions based on network quality
        if (quality.downloadSpeed > 10) { // Mbps
            // High speed - use nearest region
            return await this.getNearestRegion();
        } else if (quality.downloadSpeed > 2) {
            // Medium speed - use region with best compression
            return await this.getCompressionOptimizedRegion();
        } else {
            // Low speed - use region with low-latency CDN
            return await this.getCDNOptimizedRegion();
        }
    }
    
    async uploadWithAdaptiveStrategy(file, metadata) {
        let attempts = 0;
        const maxAttempts = 3;
        
        while (attempts < maxAttempts) {
            try {
                // Select region based on current network
                const region = await this.selectOptimalRegion();
                
                // Configure upload based on network
                const chunkSize
