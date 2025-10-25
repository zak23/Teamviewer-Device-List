# TeamViewer Device Management Web Application

A modern, secure, and high-performance web application for monitoring TeamViewer devices with enterprise-grade authentication, real-time status updates, caching, and comprehensive security features.

## 🚀 Features

### 🔐 Enterprise Authentication & Security
- **Multi-user Authentication**: SQLite-based user management with bcrypt password hashing
- **Role-based Access Control**: Admin and viewer roles with different permissions
- **Session Management**: Secure session storage with automatic timeout and refresh
- **CSRF Protection**: Token-based protection against cross-site request forgery
- **Rate Limiting**: Aggressive rate limiting on login attempts (5 attempts per 15 minutes)
- **Account Lockout**: Automatic account lockout after failed attempts (30-minute cooldown)
- **Audit Logging**: Comprehensive logging of all authentication events
- **Brute Force Detection**: Detection and prevention of brute force attacks
- **Security Headers**: Helmet.js protection with comprehensive security headers

### 📊 Device Monitoring & Management
- **Real-time Device Monitoring**: View all TeamViewer devices with online/offline status
- **Smart Sorting**: Offline devices appear first for easier troubleshooting
- **Live Search**: Filter devices by name, ID, or status with real-time search
- **Device Statistics**: Real-time dashboard showing online/offline/total device counts
- **Manual Refresh**: On-demand data refresh with cache invalidation
- **Auto-refresh**: Automatic data refresh every 5 minutes

### ⚡ Performance & Caching
- **In-Memory Caching**: 60-second TTL (configurable) with cache hit/miss tracking
- **Performance Optimization**: Efficient API data fetching with retry logic
- **Retry Logic**: Exponential backoff for failed requests
- **Compressed Responses**: Optimized data transfer
- **Session Optimization**: Efficient session storage with automatic cleanup
- **Database Indexing**: Optimized SQLite queries with proper indexing

### 🎨 User Interface
- **Modern Design**: Professional, responsive interface with Inter font family
- **Mobile-friendly**: Responsive design that works on all devices
- **Loading States**: Smooth loading indicators and error handling
- **Feather Icons**: Beautiful, consistent iconography
- **Dark/Light Theme**: Professional color scheme with CSS custom properties
- **Accessibility**: WCAG compliant design patterns

### 🐳 Docker & Deployment
- **Production-ready**: Docker containerization with health checks
- **Multi-environment**: Development and production Docker configurations
- **Health Monitoring**: Built-in health checks and status endpoints
- **Non-root Security**: Docker security best practices
- **Update Scripts**: Automated deployment and update scripts
- **Port Management**: Flexible port configuration (1236-1238)

## 📋 Prerequisites

- **Node.js 22+** (LTS) - Required for development
- **Docker** (for containerized deployment)
- **TeamViewer API Token** with read permissions
- **Admin Credentials** for initial login setup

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

### Quick Start with Docker Compose

```bash
# Production deployment
docker-compose up -d

# Development deployment
docker-compose --profile dev up -d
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

### Automated Update Script

Use the provided update script for seamless deployments:

```bash
# Make script executable
chmod +x update.sh

# Run update (pulls latest code, rebuilds, and restarts)
./update.sh
```

### Port Configuration

The application supports multiple port configurations:
- **1236**: Default application port
- **1237**: Development Docker port
- **1238**: Production Docker port

## 🔧 API Endpoints

### Authentication Endpoints
- `POST /api/auth/login` - User login with rate limiting
- `POST /api/auth/logout` - User logout with session cleanup
- `GET /api/auth/me` - Get current user information
- `GET /api/auth/users` - Get all users (admin only)
- `POST /api/auth/users` - Create new user (admin only)
- `PUT /api/auth/users/:id` - Update user (admin only)
- `DELETE /api/auth/users/:id` - Delete user (admin only)
- `GET /api/auth/audit-logs` - Get security audit logs (admin only)
- `GET /api/auth/security-stats` - Get security statistics (admin only)

### Device Management Endpoints (Requires Authentication)
- `GET /api/devices` - Fetch all devices with caching
- `POST /api/refresh` - Manually refresh device cache

### System Monitoring Endpoints
- `GET /health` - Application health status
- `GET /api/status` - Cache and API status information
- `GET /api/test` - API routing test endpoint

### Web Interface Routes
- `GET /` - Main web interface (requires authentication)
- `GET /login` - Login page
- `GET /test` - UI test page

## 🧪 Testing & Development

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm test -- --coverage
```

### Code Quality Tools

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format
```

### Development Scripts

```bash
# Kill all Node.js processes (useful for development)
./kill-server.sh

# Kill all processes on specific ports
./kill-all.sh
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
                              │
                              ▼
                       ┌──────────────────┐
                       │   SQLite Auth    │
                       │   Database       │
                       └──────────────────┘
```

### Key Components

- **Express Server**: Main application server with security middleware
- **TeamViewer Service**: API client with retry logic and error handling
- **Cache Layer**: In-memory caching with TTL for performance
- **Authentication System**: SQLite-based user management with bcrypt
- **Session Management**: File-based session storage with security features
- **Frontend**: Vanilla JavaScript with modern CSS and Feather icons
- **Security Middleware**: Rate limiting, CSRF protection, and audit logging

## 🔒 Security Features

### Authentication & Authorization
- **🔐 Multi-user Authentication**: SQLite-based user management with bcrypt password hashing
- **👥 Role-based Access Control**: Admin and viewer roles with different permissions
- **🔒 Session Management**: Secure session storage with automatic timeout and refresh
- **🛡️ CSRF Protection**: Token-based protection against cross-site request forgery
- **🍪 Secure Cookies**: HttpOnly, Secure, SameSite cookie configuration

### Attack Prevention
- **⚡ Rate Limiting**: Aggressive rate limiting on login attempts (5 attempts per 15 minutes)
- **🔒 Account Lockout**: Automatic account lockout after failed attempts (30-minute cooldown)
- **📊 Audit Logging**: Comprehensive logging of all authentication events
- **🚨 Brute Force Detection**: Detection and prevention of brute force attacks
- **🔍 Suspicious Activity Monitoring**: Real-time monitoring of suspicious login patterns

### Security Headers & Protection
- **🛡️ Helmet.js**: Comprehensive security headers protection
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

# Kill processes on specific ports
./kill-server.sh
```

**3. Docker Issues**
```bash
# Check container logs
docker logs teamviewer-devices

# Check container health
docker inspect teamviewer-devices | grep Health

# Restart container
docker restart teamviewer-devices
```

**4. Cache Issues**
```bash
# Manual cache refresh
curl -X POST http://localhost:1236/api/refresh

# Check cache status
curl http://localhost:1236/api/status
```

**5. Authentication Issues**
```bash
# Check session files
ls -la sessions/

# Clear all sessions
rm -rf sessions/*

# Check audit logs
curl http://localhost:1236/api/auth/audit-logs
```

### Logs and Monitoring

- **Application Logs**: Structured JSON logging with Pino
- **Health Endpoint**: `GET /health` for container health checks
- **Status Endpoint**: `GET /api/status` for cache and API status
- **Audit Logs**: `GET /api/auth/audit-logs` for security monitoring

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

# Application status
curl http://localhost:1236/api/status
```

### Metrics Collection

The application exposes several metrics via the `/api/status` endpoint:
- Cache hit/miss ratio
- Last fetch timestamp
- Device count
- API configuration
- Session information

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

# Format code
npm run format
```

### Code Standards

- **ESLint**: Standard configuration with custom rules
- **Prettier**: Code formatting
- **Jest**: Testing framework
- **Husky**: Git hooks for quality assurance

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
- ✅ **🔧 UX Improvements**: Removed password strength validation from login screen
- ✅ **⚡ Development Tools**: Added kill scripts and update automation
- ✅ **🎨 Professional Design**: Modern CSS with Inter font and Feather icons
- ✅ **📊 Real-time Dashboard**: Device statistics and status monitoring
- ✅ **🔍 Advanced Search**: Multi-field search with real-time filtering

### v1.0.0 (Legacy)
- Basic device listing functionality
- Simple web interface
- Basic Docker support

---

**🏆 Built with enterprise-grade security and performance in mind. Ready for production deployment.**