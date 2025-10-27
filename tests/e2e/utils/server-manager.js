/**
 * Server Manager Utility for E2E Tests
 * Manages Express server lifecycle during testing
 */

const { spawn } = require('child_process');
const http = require('http');

class ServerManager {
  constructor(port = 3000) {
    this.port = port;
    this.serverProcess = null;
    this.baseURL = `http://localhost:${port}`;
  }

  /**
   * Check if port is available
   */
  async isPortAvailable() {
    return new Promise((resolve) => {
      const server = http.createServer();
      
      server.once('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          resolve(false);
        } else {
          resolve(false);
        }
      });
      
      server.once('listening', () => {
        server.close();
        resolve(true);
      });
      
      server.listen(this.port);
    });
  }

  /**
   * Wait for server to be ready by checking health endpoint
   */
  async waitForServer(maxAttempts = 30, interval = 1000) {
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const response = await fetch(`${this.baseURL}/health`);
        if (response.ok) {
          const data = await response.json();
          if (data.status === 'ok') {
            console.log(`✓ Server ready at ${this.baseURL}`);
            return true;
          }
        }
      } catch (error) {
        // Server not ready yet, continue waiting
      }
      
      await new Promise(resolve => setTimeout(resolve, interval));
    }
    
    throw new Error(`Server failed to start within ${maxAttempts * interval / 1000} seconds`);
  }

  /**
   * Start the Express server
   */
  async startServer() {
    console.log(`Starting server on port ${this.port}...`);
    
    // Check if port is already in use
    const portAvailable = await this.isPortAvailable();
    if (!portAvailable) {
      throw new Error(`Port ${this.port} is already in use. Please stop any running instances.`);
    }

    return new Promise((resolve, reject) => {
      // Spawn the server process
      this.serverProcess = spawn('node', ['src/app.js'], {
        env: {
          ...process.env,
          NODE_ENV: 'test',
          PORT: this.port.toString(),
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let serverOutput = '';

      // Capture stdout
      this.serverProcess.stdout.on('data', (data) => {
        const output = data.toString();
        serverOutput += output;
        
        // Uncomment to see server output during tests
        // console.log(`[SERVER] ${output}`);
      });

      // Capture stderr
      this.serverProcess.stderr.on('data', (data) => {
        const error = data.toString();
        console.error(`[SERVER ERROR] ${error}`);
      });

      // Handle process errors
      this.serverProcess.on('error', (error) => {
        console.error('Failed to start server process:', error);
        reject(error);
      });

      // Handle unexpected exit
      this.serverProcess.on('exit', (code, signal) => {
        if (code !== 0 && code !== null) {
          console.error(`Server process exited with code ${code}`);
        }
      });

      // Wait for server to be ready
      this.waitForServer()
        .then(() => resolve())
        .catch((error) => {
          this.stopServer();
          reject(error);
        });
    });
  }

  /**
   * Stop the Express server
   */
  async stopServer() {
    if (!this.serverProcess) {
      return;
    }

    console.log('Stopping server...');

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        console.log('Force killing server process...');
        this.serverProcess.kill('SIGKILL');
        resolve();
      }, 5000);

      this.serverProcess.on('exit', () => {
        clearTimeout(timeout);
        this.serverProcess = null;
        console.log('✓ Server stopped');
        resolve();
      });

      // Send SIGTERM for graceful shutdown
      this.serverProcess.kill('SIGTERM');
    });
  }

  /**
   * Restart the server
   */
  async restartServer() {
    await this.stopServer();
    await this.startServer();
  }
}

module.exports = ServerManager;

