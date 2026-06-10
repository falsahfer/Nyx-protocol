const { Keypair } = require('@solana/web3.js');
const bs58 = require('bs58');
const fs = require('fs');
const path = require('path');

/**
 * Generate multiple relayer keypairs for redundancy and load distribution
 */
function generateMultipleRelayers(count = 3) {
    console.log(`🔑 Generating ${count} relayer keypairs...\n`);
    
    const relayers = [];
    const envConfigs = [];
    
    for (let i = 0; i < count; i++) {
        const keypair = Keypair.generate();
        const privateKeyBase58 = bs58.encode(keypair.secretKey);
        const publicKey = keypair.publicKey.toString();
        
        const relayerConfig = {
            id: `relayer_${i + 1}`,
            publicKey,
            privateKey: privateKeyBase58,
            port: 3001 + i,
            name: `Relayer ${i + 1}`
        };
        
        relayers.push(relayerConfig);
        
        // Generate environment config for each relayer
        const envConfig = `
# Relayer ${i + 1} Configuration
RELAYER_ID=relayer_${i + 1}
RELAYER_NAME="Relayer ${i + 1}"
RELAYER_PRIVATE_KEY=${privateKeyBase58}
RELAYER_PUBLIC_KEY=${publicKey}
PORT=${3001 + i}

# Shared Configuration (copy from main .env)
HELIUS_API_KEY=your_helius_api_key_here
HELIUS_RPC_URL=https://mainnet.helius-rpc.com/?api-key=your_api_key
PSOL_PROGRAM_ID=your_program_id_here
RELAYER_FEE_RATE_BP=50
MIN_TRANSACTION_AMOUNT=1000
MAX_TRANSACTION_AMOUNT=1000000000
SOLANA_COMMITMENT=confirmed
ALLOWED_ORIGINS=http://localhost:3000,https://your-frontend-domain.com
`;
        
        envConfigs.push(envConfig);
        
        console.log(`✅ Relayer ${i + 1}:`);
        console.log(`   Public Key: ${publicKey}`);
        console.log(`   Port: ${3001 + i}`);
        console.log(`   Fund this address with SOL for transaction fees`);
        console.log('');
    }
    
    // Save relayer configurations
    const configDir = path.join(__dirname, 'relayers');
    if (!fs.existsSync(configDir)) {
        fs.mkdirSync(configDir);
    }
    
    // Save master config
    fs.writeFileSync(
        path.join(configDir, 'relayers-config.json'),
        JSON.stringify(relayers, null, 2)
    );
    
    // Save individual .env files
    relayers.forEach((relayer, index) => {
        const envPath = path.join(configDir, `.env.${relayer.id}`);
        fs.writeFileSync(envPath, envConfigs[index]);
    });
    
    // Generate docker-compose for easy deployment
    generateDockerCompose(relayers);
    
    // Generate load balancer config
    generateLoadBalancerConfig(relayers);
    
    console.log('📁 Files generated:');
    console.log(`   - relayers/relayers-config.json (master configuration)`);
    console.log(`   - relayers/.env.relayer_* (individual environment files)`);
    console.log(`   - relayers/docker-compose.yml (Docker deployment)`);
    console.log(`   - relayers/nginx.conf (load balancer configuration)`);
    console.log('');
    console.log('🚀 Next steps:');
    console.log('   1. Fund each relayer address with SOL');
    console.log('   2. Update the .env files with your actual API keys');
    console.log('   3. Deploy using Docker Compose or individual services');
    console.log('   4. Set up load balancer (nginx) for distribution');
    
    return relayers;
}

function generateDockerCompose(relayers) {
    const services = relayers.map(relayer => `
  ${relayer.id}:
    build: .
    ports:
      - "${relayer.port}:${relayer.port}"
    env_file:
      - .env.${relayer.id}
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:${relayer.port}/health"]
      interval: 30s
      timeout: 10s
      retries: 3
    networks:
      - relayer-network`).join('');

    const dockerCompose = `version: '3.8'

services:${services}

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
    depends_on:
${relayers.map(r => `      - ${r.id}`).join('\n')}
    restart: unless-stopped
    networks:
      - relayer-network

networks:
  relayer-network:
    driver: bridge

volumes:
  nginx-logs:
`;

    fs.writeFileSync(
        path.join(__dirname, 'relayers', 'docker-compose.yml'),
        dockerCompose
    );
}

function generateLoadBalancerConfig(relayers) {
    const upstreamServers = relayers.map(relayer => 
        `    server localhost:${relayer.port};`
    ).join('\n');

    const nginxConfig = `events {
    worker_connections 1024;
}

http {
    upstream relayer_pool {
        least_conn;
${upstreamServers}
    }

    server {
        listen 80;
        server_name localhost;

        # Health check endpoint
        location /health {
            proxy_pass http://relayer_pool;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        }

        # API endpoints
        location /api/ {
            proxy_pass http://relayer_pool;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            
            # Increase timeout for transaction processing
            proxy_read_timeout 60s;
            proxy_connect_timeout 10s;
            proxy_send_timeout 60s;
        }

        # Relayer selection endpoint
        location /relayer/ {
            proxy_pass http://relayer_pool;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        }
    }
}
`;

    fs.writeFileSync(
        path.join(__dirname, 'relayers', 'nginx.conf'),
        nginxConfig
    );
}

// Generate startup script
function generateStartupScript(relayers) {
    const startCommands = relayers.map(relayer => 
        `echo "Starting ${relayer.name}..."
PORT=${relayer.port} node server.js --env-file=relayers/.env.${relayer.id} &`
    ).join('\n');

    const script = `#!/bin/bash
# Start all relayers

echo "🚀 Starting multiple relayers..."

${startCommands}

echo "✅ All relayers started"
echo "📊 Monitor at:"
${relayers.map(r => `echo "   - ${r.name}: http://localhost:${r.port}/health"`).join('\n')}

wait
`;

    fs.writeFileSync(
        path.join(__dirname, 'relayers', 'start-all.sh'),
        script
    );
    
    // Make executable
    fs.chmodSync(path.join(__dirname, 'relayers', 'start-all.sh'), '755');
}

// Run the generator
const count = process.argv[2] ? parseInt(process.argv[2]) : 3;
generateMultipleRelayers(count);