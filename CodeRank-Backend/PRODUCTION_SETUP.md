# CodeRank Backend - Production Server Setup

Complete guide to set up the CodeRank backend in production on a Linux server.

## Prerequisites

- Linux server (Ubuntu 20.04+ or similar)
- Root or sudo access
- Domain configured (for nginx)

## Step 1: Update System

```bash
sudo apt-get update
sudo apt-get upgrade -y
```

## Step 2: Install Docker

```bash
# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Add current user to docker group (optional, for non-root access)
sudo usermod -aG docker $USER
newgrp docker

# Verify installation
docker --version
```

## Step 3: Create Docker Network

```bash
docker network create coderank-network
```

## Step 4: Set Up PostgreSQL

```bash
# Pull PostgreSQL image
docker pull postgres:15-alpine

# Run PostgreSQL container
docker run -d \
  --name coderank-postgres \
  --network coderank-network \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=coderank \
  -v coderank-postgres-data:/var/lib/postgresql/data \
  -p 5432:5432 \
  postgres:15-alpine

# Verify PostgreSQL is running
docker ps | grep coderank-postgres
```

**Connection Details:**
- Host: `coderank-postgres` (or `localhost` from host machine)
- Port: `5432`
- Database: `coderank`
- User: `postgres`
- Password: `postgres`

## Step 5: Set Up Redis

```bash
# Pull Redis image
docker pull redis:7-alpine

# Run Redis container
docker run -d \
  --name coderank-redis \
  --network coderank-network \
  -v coderank-redis-data:/data \
  -p 6379:6379 \
  redis:7-alpine

# Verify Redis is running
docker ps | grep coderank-redis
```

**Connection Details:**
- Host: `coderank-redis` (or `localhost` from host machine)
- Port: `6379`

## Step 6: Install Node.js & NPM

```bash
# Install Node.js (v18+)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version
npm --version
```

## Step 7: Install PM2 Globally

```bash
sudo npm install -g pm2

# Enable PM2 to start on boot
pm2 startup
pm2 save
```

## Step 8: Clone & Setup Backend

```bash
# Clone repository (or copy files via SCP/Git)
cd /var/www
git clone <your-repo-url> CodeRank-Backend
cd CodeRank-Backend

# Install dependencies
npm install
```

## Step 9: Clone & Setup Frontend

```bash
# From /var/www directory
git clone <your-repo-url> CodeRank-Frontend
cd CodeRank-Frontend

# Install dependencies
npm install
```

## Step 10: Configure Environment Variables

```bash
# Create .env file in CodeRank-Backend
cd /var/www/CodeRank-Backend
nano .env
```

Add the following configuration:

```env
# Server
NODE_ENV=production
PORT=4001

# PostgreSQL
DB_HOST=coderank-postgres
DB_PORT=5432
DB_NAME=coderank
DB_USER=postgres
DB_PASSWORD=postgres

# Redis
REDIS_HOST=coderank-redis
REDIS_PORT=6379

# CORS
CORS_ORIGIN=https://coderank.butterstudio.in

# Execution Settings
EXECUTION_TIMEOUT_MS=10000
EXECUTION_MEMORY_LIMIT_MB=128
EXECUTION_CPU_LIMIT=0.5

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX_REQUESTS=10
```

## Step 11: Run Database Migrations

```bash
# From CodeRank-Backend directory
npm run migrate
```

## Step 12: Pull Docker Images for Code Execution

The worker process needs these images for executing code:

```bash
docker pull python:3.11-slim
docker pull node:20-slim
docker pull eclipse-temurin:17
docker pull gcc:13
```

## Step 13: Create Log Directories

```bash
# Create logs directory for both projects
mkdir -p /var/www/CodeRank-Backend/logs
mkdir -p /var/www/CodeRank-Frontend/logs

# Set permissions
chmod 755 /var/www/CodeRank-Backend/logs
chmod 755 /var/www/CodeRank-Frontend/logs
```

## Step 14: Build Backend

```bash
# From the CodeRank-Backend directory
npm run build

# Verify dist folder was created
ls -la dist/
```

## Step 15: Build Frontend

```bash
# From the CodeRank-Frontend directory
cd /var/www/CodeRank-Frontend
npm run build

# Verify build was successful
ls -la .next/
```

## Step 16: Start Backend and Frontend with PM2

```bash
# From parent directory with unified config
cd /var/www
pm2 start ecosystem.config.js

# View logs
pm2 logs

# View specific app
pm2 logs "coderank.butterstudio.in/api:4001"
pm2 logs "coderank.butterstudio.in:4000"

# View monitoring
pm2 monit
```

## Step 17: Start Worker Process (Optional)

If you have a separate worker for job processing:

```bash
# From CodeRank-Backend directory
pm2 start dist/workers/executor.js --name coderank-worker

# Or add to ecosystem.config.js
```

## Step 18: Configure Nginx

Copy the nginx configuration file to your server and enable it:

```bash
# Copy the nginx config
sudo cp coderank.butterstudio.in /etc/nginx/sites-available/

# Enable the site
sudo ln -s /etc/nginx/sites-available/coderank.butterstudio.in /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx
```

## Step 18: Configure Nginx

Copy the nginx configuration file to your server and enable it:

```bash
# Copy the nginx config
sudo cp coderank.butterstudio.in /etc/nginx/sites-available/

# Enable the site
sudo ln -s /etc/nginx/sites-available/coderank.butterstudio.in /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx
```

## Step 19: Set Up SSL Certificate (Let's Encrypt)

```bash
# Install Certbot
sudo apt-get install -y certbot python3-certbot-nginx

# Generate certificate
sudo certbot certonly --nginx -d coderank.butterstudio.in

# Update nginx config to use SSL
sudo nano /etc/nginx/sites-available/coderank.butterstudio.in
```

Add SSL configuration:

```nginx
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name coderank.butterstudio.in;

    ssl_certificate /etc/letsencrypt/live/coderank.butterstudio.in/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/coderank.butterstudio.in/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # ... rest of your config
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name coderank.butterstudio.in;
    return 301 https://$server_name$request_uri;
}
```

```bash
# Test and reload
sudo nginx -t
sudo systemctl reload nginx
```

## Step 20: Set Up Auto-Renewal for SSL

```bash
sudo systemctl enable certbot.timer
sudo systemctl start certbot.timer
```

## Step 21: Configure Firewall (Optional)

```bash
sudo ufw allow 22/tcp    # SSH
sudo ufw allow 80/tcp    # HTTP
sudo ufw allow 443/tcp   # HTTPS
sudo ufw allow 5432/tcp  # PostgreSQL (if remote access needed)
sudo ufw allow 6379/tcp  # Redis (if remote access needed)
sudo ufw enable
```

## Monitoring & Maintenance

### View PM2 Logs

```bash
pm2 logs coderank-backend
pm2 logs coderank-worker
pm2 logs
```

### Restart Services

```bash
pm2 restart coderank-backend
pm2 restart coderank-worker
pm2 restart all
```

### View Docker Containers

```bash
docker ps
docker logs coderank-postgres
docker logs coderank-redis
```

### Backup Database

```bash
docker exec coderank-postgres pg_dump -U postgres coderank > backup.sql

# Restore
docker exec -i coderank-postgres psql -U postgres coderank < backup.sql
```

### Database Connection from Host

If you need to connect to PostgreSQL from the host machine:

```bash
# Using psql
psql -h localhost -U postgres -d coderank

# Connection string
postgresql://postgres:password@localhost:5432/coderank
```

### Docker Compose Alternative (Optional)

If you prefer using Docker Compose, create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: coderank-postgres
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
      POSTGRES_DB: coderank
    volumes:
      - coderank-postgres-data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    networks:
      - coderank-network

  redis:
    image: redis:7-alpine
    container_name: coderank-redis
    volumes:
      - coderank-redis-data:/data
    ports:
      - "6379:6379"
    networks:
      - coderank-network

networks:
  coderank-network:
    driver: bridge

volumes:
  coderank-postgres-data:
  coderank-redis-data:
```

Start with Docker Compose:

```bash
docker-compose up -d
```

## Troubleshooting

### Backend won't connect to PostgreSQL

```bash
# Check if PostgreSQL is running
docker ps | grep postgres

# Check PostgreSQL logs
docker logs coderank-postgres

# Verify connection string in .env
# Make sure DB_HOST matches the container name or use localhost
```

### Backend won't connect to Redis

```bash
# Check if Redis is running
docker ps | grep redis

# Test Redis connection
docker exec coderank-redis redis-cli ping

# Should return: PONG
```

### High Memory Usage

Adjust in ecosystem.config.js:

```javascript
max_memory_restart: '500M'  // Restart if exceeds 500MB
```

### Docker Permission Denied

```bash
# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Or run with sudo
sudo docker ps
```

## Environment Variables Reference

| Variable | Default | Description |
|----------|---------|-------------|
| NODE_ENV | development | Environment mode |
| PORT | 4001 | Backend server port |
| DB_HOST | localhost | PostgreSQL host |
| DB_PORT | 5432 | PostgreSQL port |
| DB_NAME | coderank | Database name |
| DB_USER | postgres | PostgreSQL user |
| DB_PASSWORD | password | PostgreSQL password |
| REDIS_HOST | localhost | Redis host |
| REDIS_PORT | 6379 | Redis port |
| CORS_ORIGIN | http://localhost:4000 | Frontend origin |
| EXECUTION_TIMEOUT_MS | 10000 | Code execution timeout |
| EXECUTION_MEMORY_LIMIT_MB | 128 | Memory limit per execution |
| EXECUTION_CPU_LIMIT | 0.5 | CPU limit per execution |
| RATE_LIMIT_WINDOW_MS | 60000 | Rate limit window |
| RATE_LIMIT_MAX_REQUESTS | 10 | Max requests per window |
