# TeamViewer Device Management Web Application

A modern, secure, and high-performance web application for monitoring TeamViewer devices with enterprise-grade authentication, real-time status updates, caching, and comprehensive security features.

## 🚀 Features

- **🔐 Enterprise Authentication**: Multi-user login system with role-based access control
- **🛡️ Security Hardened**: Rate limiting, CSRF protection, account lockout, and audit logging
- **📊 Real-time Device Monitoring**: View all TeamViewer devices with online/offline status
- **🔍 Smart Sorting**: Offline devices appear first for easier troubleshooting
- **⚡ Live Search**: Filter devices by name with real-time search
- **💾 Performance Optimized**: In-memory caching with configurable TTL
- **🔒 Security Features**: Comprehensive protection against common attacks
- **📈 Health Monitoring**: Built-in health checks and status endpoints
- **🔄 Auto-refresh**: Automatic data refresh every 5 minutes
- **📱 Responsive Design**: Mobile-friendly interface with modern UI
- **🐳 Docker Ready**: Production-ready containerization with health checks

## 📋 Prerequisites

- Node.js 22+ (LTS)
- Docker (for containerized deployment)
- TeamViewer API Token with read permissions
- **🔐 Authentication Setup**: Admin credentials for initial login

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

# 🔐 Authentication Configuration (REQUIRED)
SESSION_SECRET=your_64_character_random_string_here
ADMIN_USERNAME=admin
ADMIN_PASSWORD=YourSecurePassword123!
SESSION_TIMEOUT_MINUTES=30
MAX_SESSION_AGE_HOURS=24

# 🛡️ Security Settings
LOGIN_RATE_LIMIT_ATTEMPTS=5
LOGIN_RATE_LIMIT_WINDOW_MS=900000
ACCOUNT_LOCKOUT_ATTEMPTS=5
ACCOUNT_LOCKOUT_DURATION_MINUTES=30
```

### 4. Start the Application

```bash
# Development mode
npm run dev

# Production mode
npm start
```

The application will be available at `http://localhost:1236`.

**🔐 First Login**: Use the admin credentials from your `.env` file to log in.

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

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user info
- `GET /api/auth/users` - Get all users (admin only)
- `POST /api/auth/users` - Create new user (admin only)
- `PUT /api/auth/users/:id` - Update user (admin only)
- `DELETE /api/auth/users/:id` - Delete user (admin only)
- `GET /api/auth/audit-logs` - Get security audit logs (admin only)
- `GET /api/auth/security-stats` - Get security statistics (admin only)

### Device Management (Requires Authentication)
- `GET /api/devices` - Fetch all devices (with caching)
- `POST /api/refresh` - Manually refresh device cache

### System Monitoring
- `GET /health` - Application health status
- `GET /api/status` - Cache and API status information

### Web Interface
- `GET /` - Main web interface (requires authentication)
- `GET /login` - Login page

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

### Authentication & Authorization
- **🔐 Multi-user Authentication**: SQLite-based user management with bcrypt password hashing
- **👥 Role-based Access Control**: Admin and viewer roles with different permissions
- **🔒 Session Management**: Secure session storage with automatic timeout and refresh
- **🛡️ CSRF Protection**: Token-based protection against cross-site request forgery

### Attack Prevention
- **⚡ Rate Limiting**: Aggressive rate limiting on login attempts (5 attempts per 15 minutes)
- **🔒 Account Lockout**: Automatic account lockout after failed attempts (30-minute cooldown)
- **📊 Audit Logging**: Comprehensive logging of all authentication events
- **🚨 Brute Force Detection**: Detection and prevention of brute force attacks
- **🔍 Suspicious Activity Monitoring**: Real-time monitoring of suspicious login patterns

### Security Headers & Protection
- **🛡️ Helmet.js**: Comprehensive security headers protection
- **🍪 Secure Cookies**: HttpOnly, Secure, SameSite cookie configuration
- **🔐 Password Requirements**: Strong password policy enforcement
- **🌐 CORS Configuration**: Controlled cross-origin access
- **🧹 Input Sanitization**: XSS prevention and input validation
- **🔑 Environment Variables**: Secure credential management
- **🐳 Non-root Container**: Docker security best practices

## ⚡ Performance Features

- **💾 In-Memory Caching**: 60-second TTL (configurable) with cache hit/miss tracking
- **🔄 Pagination Handling**: Efficient API data fetching with retry logic
- **⚡ Retry Logic**: Exponential backoff for failed requests
- **📦 Compressed Responses**: Optimized data transfer
- **🏥 Health Checks**: Container monitoring with detailed status reporting
- **📊 Session Optimization**: Efficient session storage with automatic cleanup
- **🔍 Database Indexing**: Optimized SQLite queries with proper indexing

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
- ✅ **🔐 Enterprise Authentication**: Multi-user login system with role-based access
- ✅ **🛡️ Security Hardening**: Rate limiting, CSRF protection, account lockout, audit logging
- ✅ **📊 User Management**: Admin panel for user creation, modification, and deletion
- ✅ **🔍 Security Monitoring**: Comprehensive audit logs and security statistics
- ✅ **⚡ Session Management**: Secure session handling with timeout warnings
- ✅ **🔒 Password Security**: Strong password requirements with bcrypt hashing
- ✅ **📈 Performance Optimization**: Enhanced caching and database indexing
- ✅ **🐳 Docker Security**: Non-root containers with security best practices
- ✅ **📱 Enhanced UI**: Modern login page and user interface improvements
- ✅ **📚 Comprehensive Documentation**: Detailed security and setup documentation
- ✅ **🔧 UX Fix**: Removed password strength validation from login screen (password validation only applies to registration/password changes)

### v1.0.0 (Legacy)
- Basic device listing functionality
- Simple web interface
- Basic Docker support