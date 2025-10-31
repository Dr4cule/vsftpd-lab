// vsftpd Lab Backend Server
const express = require('express');
const cors = require('cors');
const Docker = require('dockerode');
const path = require('path');
const crypto = require('crypto');

const app = express();
const docker = new Docker();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'web')));

// Store active containers
const activeContainers = new Map();

// Container configuration
let containerCount = 0;
const CONTAINER_CONFIG = {
    Image: 'vsftpd-vulnerable:2.3.4',
    name: '',  // Will be set dynamically
    ExposedPorts: {
        '21/tcp': {},
        '6200/tcp': {}
    },
    HostConfig: {
        PortBindings: {
            '21/tcp': [{ HostPort: '' }],    // Will be set dynamically
            '6200/tcp': [{ HostPort: '' }]   // Will be set dynamically
        },
        AutoRemove: false,
        Memory: 512 * 1024 * 1024,  // 512MB limit
        CpuShares: 512,
        NetworkMode: 'bridge'
    },
    AttachStdin: false,
    AttachStdout: true,
    AttachStderr: true,
    Tty: false,
    OpenStdin: false,
    StdinOnce: false
};

// Helper function to get container IP and ports
async function getContainerIP(container) {
    const data = await container.inspect();
    const ipAddr = data.NetworkSettings.IPAddress;
    return {
        ip: ipAddr || '127.0.0.1',
        ftpPort: '21',
        backdoorPort: '6200',
        display: `${ipAddr || '127.0.0.1'} (FTP:21, Backdoor:6200)`
    };
}

// Build Docker image if it doesn't exist
async function buildDockerImage() {
    console.log('Checking for vsftpd vulnerable image...');
    
    try {
        const images = await docker.listImages();
        const imageExists = images.some(img => 
            img.RepoTags && img.RepoTags.includes('vsftpd-vulnerable:2.3.4')
        );
        
        if (!imageExists) {
            console.log('Building vsftpd vulnerable image...');
            
            const dockerfilePath = path.join(__dirname, '../docker');
            const stream = await docker.buildImage({
                context: dockerfilePath,
                src: ['Dockerfile', 'vsftpd.conf', 'build.sh']
            }, {
                t: 'vsftpd-vulnerable:2.3.4',
                dockerfile: 'Dockerfile'
            });
            
            // Wait for build to complete
            await new Promise((resolve, reject) => {
                docker.modem.followProgress(stream, (err, res) => {
                    if (err) {
                        console.error('Build error:', err);
                        reject(err);
                    } else {
                        console.log('Image built successfully');
                        resolve(res);
                    }
                }, (event) => {
                    if (event.stream) {
                        process.stdout.write(event.stream);
                    }
                });
            });
        } else {
            console.log('vsftpd vulnerable image already exists');
        }
    } catch (error) {
        console.error('Error building image:', error);
        throw error;
    }
}

// API Routes

// Start a new lab container
app.post('/api/lab/start', async (req, res) => {
    try {
        // Generate unique container name
        const uniqueId = crypto.randomBytes(4).toString('hex');
        const containerName = `vsftpd-lab-${uniqueId}`;
        
        // Calculate port mappings (increment for each container)
        const ftpPort = 2121 + (containerCount * 2);
        const backdoorPort = 6200; // container internal backdoor port (no host publish)
        containerCount++;
        
        // Update config with unique name and ports
        const config = JSON.parse(JSON.stringify(CONTAINER_CONFIG));
        config.name = containerName;
        config.HostConfig.PortBindings = {
            '21/tcp': [{ HostPort: String(ftpPort) }]
            // Do NOT publish 6200 to host; MSF will connect to container IP:6200
        };
        
        console.log(`Starting container: ${containerName} with ports FTP:${ftpPort}, Backdoor:${backdoorPort}`);
        
        // Create and start container
        const container = await docker.createContainer(config);
        await container.start();
        
        // Get container info
        const containerInfo = await container.inspect();
        const containerId = containerInfo.Id;
        
        // Wait a bit for network to be ready
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Get container IP and ports
        const containerAccess = await getContainerIP(container);
        
        // Store container reference
        activeContainers.set(containerId, {
            container,
            name: containerName,
            ftpPort: ftpPort,
            backdoorPort: backdoorPort,
            startTime: new Date()
        });
        
        console.log(`Container started: ${containerId.substring(0, 12)}`);
        console.log(`Access via: localhost:${ftpPort} (FTP) and localhost:${backdoorPort} (Backdoor)`);
        
        res.json({
            success: true,
            containerId: containerId,
            ip: `localhost:${ftpPort}`,
            name: containerName,
            ports: {
                ftp: ftpPort,
                backdoor: backdoorPort
            },
            accessInfo: `FTP: localhost:${ftpPort}, Backdoor: localhost:${backdoorPort}`
        });
        
    } catch (error) {
        console.error('Error starting container:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to start container',
            details: error.message
        });
    }
});

// Get container status
app.get('/api/lab/status/:containerId?', async (req, res) => {
    try {
        const { containerId } = req.params;
        
        if (containerId) {
            // Get specific container
            const containerData = activeContainers.get(containerId);
            if (!containerData) {
                return res.status(404).json({
                    success: false,
                    error: 'Container not found'
                });
            }
            
            const info = await containerData.container.inspect();
            const ip = await getContainerIP(containerData.container);
            
            res.json({
                success: true,
                running: info.State.Running,
                containerId: info.Id,
                ip: ip,
                name: containerData.name,
                uptime: Date.now() - containerData.startTime.getTime()
            });
        } else {
            // Get all active containers
            const containers = [];
            for (const [id, data] of activeContainers) {
                try {
                    const info = await data.container.inspect();
                    if (info.State.Running) {
                        containers.push({
                            containerId: id,
                            name: data.name,
                            running: true,
                            ip: await getContainerIP(data.container)
                        });
                    }
                } catch (e) {
                    // Container might have been removed
                    activeContainers.delete(id);
                }
            }
            
            res.json({
                success: true,
                containers: containers,
                running: containers.length > 0,
                containerId: containers.length > 0 ? containers[0].containerId : null,
                ip: containers.length > 0 ? containers[0].ip : null
            });
        }
        
    } catch (error) {
        console.error('Error getting status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get container status'
        });
    }
});

// Stop and remove container
app.delete('/api/lab/stop/:containerId', async (req, res) => {
    try {
        const { containerId } = req.params;
        const containerData = activeContainers.get(containerId);
        
        if (!containerData) {
            return res.status(404).json({
                success: false,
                error: 'Container not found'
            });
        }
        
        console.log(`Stopping container: ${containerId.substring(0, 12)}`);
        
        // Stop and remove container
        await containerData.container.stop();
        await containerData.container.remove();
        
        // Remove from active containers
        activeContainers.delete(containerId);
        
        res.json({
            success: true,
            message: 'Container stopped and removed'
        });
        
    } catch (error) {
        console.error('Error stopping container:', error);
        
        // Try to force remove
        try {
            const container = docker.getContainer(req.params.containerId);
            await container.remove({ force: true });
            activeContainers.delete(req.params.containerId);
            
            res.json({
                success: true,
                message: 'Container force removed'
            });
        } catch (forceError) {
            res.status(500).json({
                success: false,
                error: 'Failed to stop container'
            });
        }
    }
});

// Get container IP
app.get('/api/lab/ip/:containerId', async (req, res) => {
    try {
        const { containerId } = req.params;
        const containerData = activeContainers.get(containerId);
        
        if (!containerData) {
            return res.status(404).json({
                success: false,
                error: 'Container not found'
            });
        }
        
        const ip = await getContainerIP(containerData.container);
        
        res.json({
            success: true,
            ip: ip
        });
        
    } catch (error) {
        console.error('Error getting IP:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to get container IP'
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        activeContainers: activeContainers.size,
        uptime: process.uptime()
    });
});

// Cleanup inactive containers periodically
setInterval(async () => {
    for (const [id, data] of activeContainers) {
        try {
            const info = await data.container.inspect();
            if (!info.State.Running) {
                activeContainers.delete(id);
            }
            
            // Auto-cleanup containers older than 2 hours
            const age = Date.now() - data.startTime.getTime();
            if (age > 2 * 60 * 60 * 1000) {
                console.log(`Auto-cleaning old container: ${id.substring(0, 12)}`);
                await data.container.stop();
                await data.container.remove();
                activeContainers.delete(id);
            }
        } catch (e) {
            // Container might have been removed
            activeContainers.delete(id);
        }
    }
}, 60000); // Check every minute

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('Shutting down gracefully...');
    
    // Stop all active containers
    for (const [id, data] of activeContainers) {
        try {
            await data.container.stop();
            await data.container.remove();
        } catch (e) {
            console.error(`Error stopping container ${id}:`, e);
        }
    }
    
    process.exit(0);
});

// Start server
async function startServer() {
    try {
        // Build Docker image if needed
        await buildDockerImage();
        
        // Start Express server
        app.listen(PORT, () => {
            console.log(`vsftpd Lab Backend Server running on port ${PORT}`);
            console.log(`Access the lab at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

startServer();
