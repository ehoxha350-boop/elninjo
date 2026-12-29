// distributed_client.js - Smart client for distributed network
class DistributedMediaClient {
    constructor() {
        this.regions = {
            'us-east': 'https://www.elninjo.net',
            'us-west': 'https://wwww.elnonjo.online', 
            'eu-central': 'https://www.elninjo.xyz',        };
        
        this.currentRegion = null;
        this.fallbackRegions = [];
        this.connectionStats = {};
        this.autoRetry = true;
        this.maxRetries = 3;
        
        this.init();
    }
    
    async init() {
        // Detect best region
        await this.detectBestRegion();
        
        // Start connection monitoring
        this.startConnectionMonitoring();
        
        // Pre-warm connections
        await this.preWarmConnections();
    }
    
    async detectBestRegion() {
        // Test latency to all regions
        const latencies = {};
        
        await Promise.all(
            Object.keys(this.regions).map(async (region) => {
                const latency = await this.pingRegion(region);
                latencies[region] = latency;
            })
        );
        
        // Select region with lowest latency
        const bestRegion = Object.keys(latencies).reduce((a, b) => 
            latencies[a] < latencies[b] ? a : b
        );
        
        this.currentRegion = bestRegion;
        
        // Set fallback regions (next best)
        const sortedRegions = Object.keys(latencies).sort(
            (a, b) => latencies[a] - latencies[b]
        );
        this.fallbackRegions = sortedRegions.slice(1, 3);
        
        console.log(`Selected region: ${bestRegion} (${latencies[bestRegion]}ms)`);
        console.log(`Fallbacks: ${this.fallbackRegions.join(', ')}`);
    }
    
    async pingRegion(region) {
        const start = performance.now();
        
        try {
            const response = await fetch(`${this.regions[region]}/ping`, {
                method: 'HEAD',
                cache: 'no-store',
                signal: AbortSignal.timeout(5000)
            });
            
            return Math.round(performance.now() - start);
        } catch {
            return Infinity;
        }
    }
    
    async uploadMedia(file, metadata = {}) {
        let retries = 0;
        
        while (retries <= this.maxRetries) {
            try {
                const region = retries === 0 ? 
                    this.currentRegion : 
                    this.fallbackRegions[retries - 1];
                
                const formData = new FormData();
                formData.append('media', file);
                formData.append('metadata', JSON.stringify({
                    ...metadata,
                    upload_region: region,
                    client_timestamp: Date.now(),
                    retry_count: retries
                }));
                
                const response = await fetch(`${this.regions[region]}/upload`, {
                    method: 'POST',
                    body: formData,
                    signal: AbortSignal.timeout(30000)
                });
                
                if (!response.ok) {
                    throw new Error(`Upload failed: ${response.status}`);
                }
                
                const result = await response.json();
                
                // Store replication info
                await this.storeReplicationInfo(result.media_id, result.replicas);
                
                return {
                    ...result,
                    primary_region: region,
                    uploaded_from: await this.getClientLocation()
                };
                
            } catch (error) {
                retries++;
                console.warn(`Upload attempt ${retries} failed:`, error);
                
                if (retries > this.maxRetries) {
                    throw new Error(`All upload attempts failed: ${error.message}`);
                }
                
                // Wait before retry
                await this.delay(1000 * Math.pow(2, retries)); // Exponential backoff
            }
        }
    }
    
    async streamMedia(mediaId, options = {}) {
        // Try primary region first
        let region = this.currentRegion;
        let stream = null;
        
        for (let attempt = 0; attempt <= this.fallbackRegions.length; attempt++) {
            try {
                const url = `${this.regions[region]}/stream/${mediaId}`;
                
                if (options.startByte) {
                    // Range request for partial content
                    const headers = { 'Range': `bytes=${options.startByte}-` };
                    stream = await fetch(url, { headers });
                } else {
                    stream = await fetch(url);
                }
                
                if (stream.status === 200 || stream.status === 206) {
                    // Success
                    this.connectionStats[region] = {
                        success: (this.connectionStats[region]?.success || 0) + 1,
                        lastSuccess: Date.now()
                    };
                    
                    return {
                        stream: stream.body,
                        region: region,
                        contentLength: stream.headers.get('content-length'),
                        contentType: stream.headers.get('content-type')
                    };
                } else if (stream.status === 404) {
                    // Media not found in this region, try fallback
                    region = this.fallbackRegions[attempt] || null;
                    continue;
                }
            } catch (error) {
                console.warn(`Stream from ${region} failed:`, error);
                region = this.fallbackRegions[attempt] || null;
            }
        }
        
        throw new Error('Failed to stream from all regions');
    }
    
    startConnectionMonitoring() {
        // Monitor connection quality periodically
        setInterval(async () => {
            const quality = await this.checkConnectionQuality();
            
            if (quality.score < 0.7 && this.autoRetry) {
                console.log('Connection quality poor, switching region...');
                await this.detectBestRegion();
            }
            
            // Send stats to server
            this.reportConnectionStats(quality);
            
        }, 60000); // Check every minute
    }
    
    async checkConnectionQuality() {
        const tests = [];
        
        // Test download speed
        const downloadTest = await this.testDownloadSpeed();
        tests.push(downloadTest);
        
        // Test latency
        const latency = await this.pingRegion(this.currentRegion);
        tests.push({ type: 'latency', value: latency });
        
        // Test upload (small payload)
        const uploadTest = await this.testUploadSpeed();
        tests.push(uploadTest);
        
        // Calculate overall score (0-1)
        const score = this.calculateQualityScore(tests);
        
        return {
            score,
            tests,
            region: this.currentRegion,
            timestamp: Date.now()
        };
    }
    
    async replicateToRegions(mediaId, targetRegions) {
        // Request replication to additional regions
        const replicationRequests = targetRegions.map(async (region) => {
            const response = await fetch(`${this.regions[region]}/replicate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    media_id: mediaId,
                    source_region: this.currentRegion,
                    priority: 'high'
                })
            });
            
            return {
                region,
                success: response.ok,
                response: await response.json()
            };
        });
        
        return Promise.all(replicationRequests);
    }
}
