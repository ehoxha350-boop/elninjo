// mobile-server/src/api/mobile/delta.js
const express = require('express');
const router = express.Router();
const DeltaProcessor = require('../../delta/DeltaProcessor');
const PermissionManager = require('../../delta/PermissionManager');

// Mobile delta processing endpoint
router.post('/process', authenticateMobile, async (req, res) => {
    try {
        const { data, delta, operation, metadata } = req.body;
        const userId = req.user.id;
        const deviceId = req.mobileContext.deviceId;
        
        // Check delta permissions
        const hasPermission = await PermissionManager.checkDeltaPermission(
            userId, 
            delta, 
            operation
        );
        
        if (!hasPermission) {
            return res.status(403).json({
                error: 'Insufficient delta permissions',
                required: `Delta level ${delta} not allowed`
            });
        }
        
        // Process data with delta algorithm
        const processed = await DeltaProcessor.processMobile(
            data, 
            delta, 
            metadata,
            deviceId
        );
        
        // Calculate capacity used
        const capacity = DeltaProcessor.calculateCapacity(delta);
        const efficiency = processed.efficiency;
        
        res.json({
            success: true,
            processed_data: processed.data,
            data_hash: processed.hash,
            delta_applied: delta,
            capacity_used: capacity.used_percentage,
            processing_efficiency: efficiency,
            mobile_optimized: true,
            energy_estimate: processed.energy_estimate
        });
        
    } catch (error) {
        res.status(500).json({ 
            error: 'Delta processing failed', 
            details: error.message 
        });
    }
});

// Get delta recommendations for mobile device
router.get('/recommendation', authenticateMobile, async (req, res) => {
    const deviceInfo = req.mobileContext;
    const userId = req.user.id;
    
    // Analyze device capabilities
    const capabilities = await analyzeDeviceCapabilities(deviceInfo);
    
    // Recommend optimal delta based on device
    const recommendation = calculateOptimalDelta(capabilities);
    
    res.json({
        device_capabilities: capabilities,
        recommended_delta: recommendation.delta,
        estimated_performance: recommendation.performance,
        battery_impact: recommendation.battery,
        storage_efficiency: recommendation.storage
    });
});

// Batch delta processing for mobile
router.post('/batch', authenticateMobile, async (req, res) => {
    const { operations } = req.body;
    const userId = req.user.id;
    
    // Process multiple operations
    const results = [];
    const errors = [];
    
    for (const op of operations) {
        try {
            const result = await DeltaProcessor.processMobile(
                op.data,
                op.delta,
                op.metadata,
                req.mobileContext.deviceId
            );
            
            results.push({
                operation_id: op.id,
                success: true,
                result: result
            });
        } catch (error) {
            errors.push({
                operation_id: op.id,
                error: error.message
            });
        }
    }
    
    res.json({
        processed: results.length,
        failed: errors.length,
        results: results,
        errors: errors
    });
});

// Mobile delta capacity calculator
router.get('/capacity/:delta', authenticateMobile, (req, res) => {
    const delta = parseInt(req.params.delta);
    
    if (delta < 1 || delta > 2048) {
        return res.status(400).json({ error: 'Delta must be between 1 and 2048' });
    }
    
    const capacity = DeltaProcessor.calculateCapacity(delta);
    
    // Add mobile-specific optimizations
    capacity.mobile_optimized = optimizeForMobile(delta);
    capacity.estimated_processing_time = estimateProcessingTime(delta);
    capacity.battery_usage = estimateBatteryUsage(delta);
    
    res.json(capacity);
});

// Helper functions
function authenticateMobile(req, res, next) {
    const token = req.headers['authorization']?.replace('Bearer ', '');
    
    if (!token) {
        return res.status(401).json({ error: 'Mobile authentication required' });
    }
    
    // Verify mobile token
    verifyMobileToken(token)
        .then(user => {
            req.user = user;
            next();
        })
        .catch(error => {
            res.status(401).json({ error: 'Invalid mobile token' });
        });
}

function analyzeDeviceCapabilities(deviceInfo) {
    // Analyze device hardware capabilities
    return {
        processor_cores: deviceInfo.cores || 4,
        ram_mb: deviceInfo.ram || 4096,
        storage_mb: deviceInfo.storage || 64000,
        battery_mah: deviceInfo.battery || 4000,
        has_secure_element: deviceInfo.secureElement || false,
        supports_hardware_acceleration: deviceInfo.hardwareAccel || true
    };
}

function calculateOptimalDelta(capabilities) {
    // Calculate optimal delta based on device capabilities
    let baseDelta = 8; // Default
    
    if (capabilities.ram_mb >= 8192) {
        baseDelta = 16;
    } else if (capabilities.ram_mb <= 2048) {
        baseDelta = 4;
    }
    
    // Adjust for battery
    if (capabilities.battery_mah < 3000) {
        baseDelta = Math.max(1, baseDelta - 2);
    }
    
    return {
        delta: baseDelta,
        performance: 'optimal',
        battery: baseDelta <= 8 ? 'low' : 'moderate',
        storage: 'efficient'
    };
}

module.exports = router;
