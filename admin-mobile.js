// web-server/public/js/admin-mobile.js
class AdminDashboard {
    
    static init() {
        this.loadStats();
        this.setupEventListeners();
        this.startAutoRefresh();
    }
    
    static async loadStats() {
        try {
            const response = await fetch('/api/admin/stats', {
                headers: {
                    'Authorization': `Bearer ${this.getAdminToken()}`
                }
            });
            
            if (response.ok) {
                const stats = await response.json();
                this.updateDashboard(stats);
            }
        } catch (error) {
            console.error('Failed to load admin stats:', error);
        }
    }
    
    static updateDashboard(stats) {
        // Update device count
        document.getElementById('totalDevices').textContent = 
            stats.active_devices || 0;
        document.getElementById('connectedDevices').textContent = 
            `${stats.active_devices || 0} devices`;
        
        // Update delta operations
        document.getElementById('totalDeltaOps').textContent = 
            stats.delta_operations?.toLocaleString() || '0';
        
        // Update storage
        const storageGB = (stats.storage_used / 1024 / 1024 / 1024).toFixed(2);
        document.getElementById('totalStorage').textContent = 
            `${storageGB} GB`;
        
        // Update system health
        const health = stats.system_health || 100;
        document.getElementById('systemHealth').textContent = 
            `${health}%`;
        
        // Update status indicator
        const statusEl = document.getElementById('systemStatus');
        statusEl.className = 'admin-status ' + 
            (health >= 90 ? 'healthy' : health >= 70 ? 'warning' : 'critical');
    }
    
    static setupEventListeners() {
        // Delta slider
        const deltaSlider = document.getElementById('maxDeltaSlider');
        const deltaValue = document.getElementById('maxDeltaValue');
        
        deltaSlider.addEventListener('input', (e) => {
            deltaValue.textContent = e.target.value;
            this.updateMaxDelta(e.target.value);
        });
        
        // Device search
        const deviceSearch = document.getElementById('deviceSearch');
        deviceSearch.addEventListener('input', this.searchDevices.bind(this));
        
        // Menu toggle
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', this.handleNavClick.bind(this));
        });
    }
    
    static async updateMaxDelta(value) {
        try {
            await fetch('/api/admin/delta/config', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.getAdminToken()}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ max_delta: value })
            });
        } catch (error) {
            console.error('Failed to update max delta:', error);
        }
    }
    
    static async searchDevices(event) {
        const query = event.target.value.toLowerCase();
        
        // Filter devices locally first
        const devices = await this.getDevices();
        const filtered = devices.filter(device => 
            device.name.toLowerCase().includes(query) ||
            device.id.toLowerCase().includes(query)
        );
        
        this.displayDevices(filtered);
    }
    
    static async getDevices() {
        try {
            const response = await fetch('/api/admin/devices', {
                headers: {
                    'Authorization': `Bearer ${this.getAdminToken()}`
                }
            });
            
            if (response.ok) {
                return await response.json();
            }
        } catch (error) {
            console.error('Failed to get devices:', error);
        }
        
        return [];
    }
    
    static displayDevices(devices) {
        const container = document.getElementById('devicesList');
        container.innerHTML = '';
        
        devices.forEach(device => {
            const deviceEl = this.createDeviceElement(device);
            container.appendChild(deviceEl);
        });
    }
    
    static createDeviceElement(device) {
        const div = document.createElement('div');
        div.className = 'device-item';
        div.innerHTML = `
            <div class="device-icon">📱</div>
            <div class="device-info">
                <h4>${device.name || 'Unknown Device'}</h4>
                <p>ID: ${device.id}</p>
                <p>Last seen: ${this.formatTime(device.last_seen)}</p>
                <p>Delta: ${device.current_delta || 'N/A'}</p>
            </div>
            <div class="device-actions">
                <button class="btn-action" onclick="AdminDashboard.revokeDevice('${device.id}')">
                    Revoke
                </button>
            </div>
        `;
        
        return div;
    }
    
    static startAutoRefresh() {
        // Refresh stats every 30 seconds
        setInterval(() => {
            this.loadStats();
        }, 30000);
    }
    
    static getAdminToken() {
        // Get token from secure storage
        return localStorage.getItem('admin_token');
    }
    
    static formatTime(timestamp) {
        return new Date(timestamp).toLocaleString();
    }
}
