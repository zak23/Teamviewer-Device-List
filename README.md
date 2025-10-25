# TeamViewer Device Management Web Application

A modern, secure, and high-performance web application for monitoring TeamViewer devices with real-time status updates, caching, and comprehensive error handling.

## 🚀 Features

- **Real-time Device Monitoring**: View all TeamViewer devices with online/offline status
- **Smart Sorting**: Offline devices appear first for easier troubleshooting
- **Live Search**: Filter devices by name with real-time search
- **Performance Optimized**: In-memory caching with configurable TTL
- **Security Hardened**: Rate limiting, CORS protection, and security headers
- **Health Monitoring**: Built-in health checks and status endpoints
- **Auto-refresh**: Automatic data refresh every 5 minutes
- **Responsive Design**: Mobile-friendly interface with modern UI
- **Docker Ready**: Production-ready containerization with health checks

## 📋 Prerequisites

- Node.js 22+ (LTS)
- Docker (for containerized deployment)
- TeamViewer API Token with read permissions

## 🛠️ Setup

### 1. Clone the Repository

```bash
git clone https://github.com/zak23/Teamviewer-Device-List.git
cd Teamviewer-Device-List
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Configuration

Create a `.env` file based on the provided template:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Required: TeamViewer API Token
API_TOKEN=your_teamviewer_api_token_here

# Optional: Server Configuration
PORT=1236
LOG_LEVEL=info
CACHE_TTL=60

# Optional: Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 4. Start the Application

```bash
# Development mode
npm run dev

# Production mode
npm start
```

The application will be available at `http://localhost:1236`.

## 🐳 Docker Deployment

### Quick Start

```bash
# Build and run with Docker Compose
docker-compose up -d

# Or use the update script
chmod +x update.sh
./update.sh
```

### Manual Docker Commands

```bash
# Build the image
docker build -t teamviewer-devices .

# Run the container
docker run -d \
  --name teamviewer-devices \
  -p 1236:1236 \
  --env-file .env \
  --restart unless-stopped \
  teamviewer-devices
```

## 🔧 API Endpoints

### Device Management

- `GET /api/devices` - Fetch all devices (with caching)
- `POST /api/refresh` - Manually refresh device cache

### System Monitoring

- `GET /health` - Application health status
- `GET /api/status` - Cache and API status information

### Web Interface

- `GET /` - Main web interface

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm test -- --coverage
```

## 🔍 Code Quality

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format
```

## 📊 Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Web Browser   │────│   Express App    │────│ TeamViewer API  │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌──────────────────┐
                       │   In-Memory      │
                       │   Cache Layer    │
                       └──────────────────┘
```

### Key Components

- **Express Server**: Main application server with security middleware
- **TeamViewer Service**: API client with retry logic and error handling
- **Cache Layer**: In-memory caching with TTL for performance
- **Frontend**: Vanilla JavaScript with Bootstrap for responsive UI

## 🔒 Security Features

- **Helmet.js**: Security headers protection
- **Rate Limiting**: Prevents API abuse
- **CORS Configuration**: Controlled cross-origin access
- **Input Sanitization**: XSS prevention
- **Environment Variables**: Secure credential management
- **Non-root Container**: Docker security best practices

## ⚡ Performance Features

- **In-Memory Caching**: 60-second TTL (configurable)
- **Pagination Handling**: Efficient API data fetching
- **Retry Logic**: Exponential backoff for failed requests
- **Compressed Responses**: Optimized data transfer
- **Health Checks**: Container monitoring

## 🐛 Troubleshooting

### Common Issues

**1. API Token Issues**
```bash
# Check if token is set
echo $API_TOKEN

# Verify token format
curl -H "Authorization: Bearer $API_TOKEN" \
  https://webapi.teamviewer.com/api/v1/devices
```

**2. Port Conflicts**
```bash
# Check if port is in use
lsof -i :1236

# Use different port
PORT=8080 npm start
```

**3. Docker Issues**
```bash
# Check container logs
docker logs teamviewer-devices

# Check container health
docker inspect teamviewer-devices | grep Health
```

**4. Cache Issues**
```bash
# Manual cache refresh
curl -X POST http://localhost:1236/api/refresh

# Check cache status
curl http://localhost:1236/api/status
```

### Logs and Monitoring

- **Application Logs**: Structured JSON logging with Pino
- **Health Endpoint**: `GET /health` for container health checks
- **Status Endpoint**: `GET /api/status` for cache and API status

## 🔄 API Token Rotation

1. Generate new token in TeamViewer Management Console
2. Update `.env` file with new token
3. Restart application or call refresh endpoint
4. Verify old token is revoked

## 📈 Monitoring and Alerting

### Health Check Integration

```bash
# Docker health check
docker inspect teamviewer-devices --format='{{.State.Health.Status}}'

# Kubernetes readiness probe
curl -f http://localhost:1236/health || exit 1
```

### Metrics Collection

The application exposes several metrics via the `/api/status` endpoint:
- Cache hit/miss ratio
- Last fetch timestamp
- Device count
- API configuration

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Setup

```bash
# Install development dependencies
npm install

# Run in development mode
npm run dev

# Run tests
npm test

# Lint code
npm run lint:fix
```

## 📄 License

This project is licensed under the ISC License.

## 🆘 Support

For issues and questions:
- **Technical Issues**: Create an issue on GitHub
- **Business Inquiries**: Contact [sales@snappy-sites.com.au](mailto:sales@snappy-sites.com.au)
- **Developer**: [Zak Ozbourne](https://www.zakozbourne.com)

## 🔄 Changelog

### v2.0.0 (Current)
- ✅ Upgraded to Node.js 22 LTS
- ✅ Added comprehensive security hardening
- ✅ Implemented in-memory caching with TTL
- ✅ Added health monitoring and status endpoints
- ✅ Enhanced error handling with retry logic
- ✅ Added automated testing suite
- ✅ Improved Docker configuration with health checks
- ✅ Added development tools (ESLint, Prettier)
- ✅ Enhanced frontend with modern UI
- ✅ Added comprehensive documentation

### v1.0.0 (Legacy)
- Basic device listing functionality
- Simple web interface
- Basic Docker support