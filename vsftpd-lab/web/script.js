// vsftpd 2.3.4 Backdoor Lab Controller
class VsftpdLabController {
    constructor() {
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.statusArea = document.getElementById('statusArea');
        this.statusMessage = document.getElementById('statusMessage');
        this.ipDisplay = document.getElementById('ipDisplay');
        this.ipAddress = document.getElementById('ipAddress');
        this.copyBtn = document.getElementById('copyBtn');
        this.containerId = document.getElementById('containerId');
        
        this.isDeploying = false;
        this.currentContainer = null;
        this.targetIP = null;
        
        // Backend API URL - adjust based on your setup
        // Handle localhost and 127.0.0.1 (browser preview proxy)
        const hostname = window.location.hostname;
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
            this.apiUrl = 'http://localhost:3001';
        } else {
            this.apiUrl = `http://${hostname}:3001`;
        }
        
        this.init();
    }
    
    init() {
        // Attach event listeners
        this.startBtn.addEventListener('click', () => this.handleStartExercise());
        this.stopBtn.addEventListener('click', () => this.handleStopExercise());
        this.resetBtn.addEventListener('click', () => this.handleResetExercise());
        this.copyBtn.addEventListener('click', () => this.handleCopyIP());
        
        // Auto-select IP when focused
        this.ipAddress.addEventListener('focus', () => {
            this.ipAddress.select();
        });
        
        // Check if there's an existing container on load
        this.checkExistingContainer();
    }
    
    async checkExistingContainer() {
        try {
            console.log('Checking backend at:', this.apiUrl);
            const response = await fetch(`${this.apiUrl}/api/lab/status`);
            if (response.ok) {
                const data = await response.json();
                console.log('Backend status:', data);
                if (data.running && data.containerId) {
                    this.currentContainer = data.containerId;
                    this.targetIP = data.ip;
                    this.showTargetInfo();
                }
            }
        } catch (error) {
            console.error('Backend connection error:', error);
            this.showMessage('⚠️ Cannot connect to backend server. Please ensure it is running on port 3001.', 'error');
        }
    }
    
    async handleStartExercise() {
        if (this.isDeploying) return;
        
        this.isDeploying = true;
        
        // Update UI to show deploying state
        this.startBtn.classList.add('disabled');
        this.startBtn.innerHTML = `
            <span class="btn-icon">⏳</span>
            <span class="btn-text">DEPLOYING CONTAINER...</span>
        `;
        
        this.showMessage('Deploying vulnerable vsftpd target...', 'info');
        
        try {
            // Call backend API to start container
            const response = await fetch(`${this.apiUrl}/api/lab/start`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.details || errorData.error || 'Failed to deploy container');
            }
            
            const data = await response.json();
            
            // Store container info
            this.currentContainer = data.containerId;
            this.targetIP = data.ip;
            this.ftpPort = data.ports.ftp;
            this.backdoorPort = data.ports.backdoor;
            
            // Simulate deployment time for realistic feel
            await this.delay(3000);
            
            // Update UI with target info
            this.showTargetInfo();
            
            // Show detailed connection info
            const message = `Target deployed! FTP: localhost:${this.ftpPort}, Backdoor: localhost:${this.backdoorPort}`;
            this.showMessage(message, 'success');
            
        } catch (error) {
            console.error('Deployment error:', error);
            const errorMsg = error.message || 'Failed to deploy target. Please check if backend is running.';
            this.showMessage(errorMsg, 'error');
            this.resetUI();
        } finally {
            this.isDeploying = false;
        }
    }
    
    async handleStopExercise() {
        if (!this.currentContainer) return;
        
        this.showMessage('Stopping container...', 'info');
        
        try {
            const response = await fetch(`${this.apiUrl}/api/lab/stop/${this.currentContainer}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                throw new Error('Failed to stop container');
            }
            
            this.showMessage('Exercise stopped successfully.', 'success');
            this.resetUI();
            
        } catch (error) {
            console.error('Stop error:', error);
            this.showMessage('Failed to stop container.', 'error');
        }
    }
    
    async handleResetExercise() {
        if (!this.currentContainer) return;
        
        this.showMessage('Resetting exercise...', 'info');
        
        try {
            // Stop current container
            await fetch(`${this.apiUrl}/api/lab/stop/${this.currentContainer}`, {
                method: 'DELETE'
            });
            
            // Small delay
            await this.delay(1000);
            
            // Start new container
            await this.handleStartExercise();
            
        } catch (error) {
            console.error('Reset error:', error);
            this.showMessage('Failed to reset exercise.', 'error');
        }
    }
    
    handleCopyIP() {
        if (!this.targetIP) return;
        
        // Copy to clipboard
        this.ipAddress.select();
        document.execCommand('copy');
        
        // Visual feedback
        const originalText = this.copyBtn.innerHTML;
        this.copyBtn.innerHTML = '✅';
        this.showMessage('IP address copied to clipboard!', 'success');
        
        setTimeout(() => {
            this.copyBtn.innerHTML = originalText;
        }, 2000);
    }
    
    showTargetInfo() {
        // Update IP display
        this.ipAddress.value = this.targetIP;
        this.containerId.textContent = this.currentContainer.substring(0, 12);
        
        // Show status area
        this.statusArea.style.display = 'block';
        
        // Update button states
        this.startBtn.classList.add('disabled');
        this.startBtn.innerHTML = `
            <span class="btn-icon">✅</span>
            <span class="btn-text">TARGET RUNNING</span>
        `;
        
        // Enable action buttons
        this.stopBtn.disabled = false;
        this.resetBtn.disabled = false;
    }
    
    resetUI() {
        // Hide status area
        this.statusArea.style.display = 'none';
        
        // Reset button
        this.startBtn.classList.remove('disabled');
        this.startBtn.innerHTML = `
            <span class="btn-icon">🚀</span>
            <span class="btn-text">DEPLOY VULNERABLE TARGET</span>
        `;
        
        // Clear container info
        this.currentContainer = null;
        this.targetIP = null;
        this.ipAddress.value = '';
        this.containerId.textContent = '';
    }
    
    showMessage(text, type = 'info') {
        // Remove existing classes
        this.statusMessage.className = 'status-message';
        
        // Add type class
        if (type === 'success') {
            this.statusMessage.classList.add('success');
            text = '✅ ' + text;
        } else if (type === 'error') {
            this.statusMessage.classList.add('error');
            text = '❌ ' + text;
        } else {
            text = 'ℹ️ ' + text;
        }
        
        // Set text and show
        this.statusMessage.textContent = text;
        this.statusMessage.classList.add('show');
        
        // Auto hide after 5 seconds
        setTimeout(() => {
            this.statusMessage.classList.remove('show');
        }, 5000);
    }
    
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize the controller when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new VsftpdLabController();
});

// Add some visual effects
document.addEventListener('DOMContentLoaded', () => {
    // Add glowing effect to buttons on hover
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(btn => {
        btn.addEventListener('mouseenter', function() {
            if (!this.classList.contains('disabled')) {
                this.style.transform = 'scale(1.05)';
            }
        });
        
        btn.addEventListener('mouseleave', function() {
            this.style.transform = 'scale(1)';
        });
    });
    
    // Add typing effect to title (optional)
    const title = document.querySelector('.main-title');
    if (title) {
        title.style.animation = 'fadeIn 1s ease';
    }
});
