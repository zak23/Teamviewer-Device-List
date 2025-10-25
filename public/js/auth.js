/**
 * Client-side authentication handling
 * Manages login form, session timeout warnings, and CSRF tokens
 */

let sessionTimeoutWarning = null;
let sessionTimeoutTimer = null;

/**
 * Initialize authentication handling
 */
document.addEventListener('DOMContentLoaded', function() {
    initializeLoginForm();
    checkForExpiredSession();
    setupSessionTimeoutWarning();
});

/**
 * Initialize login form
 */
function initializeLoginForm() {
    const loginForm = document.getElementById('loginForm');
    const passwordInput = document.getElementById('password');
    
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }
    
    if (passwordInput) {
        passwordInput.addEventListener('input', validatePasswordStrength);
    }
}

/**
 * Handle login form submission
 * @param {Event} event - Form submit event
 */
async function handleLogin(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const username = formData.get('username');
    const password = formData.get('password');
    const rememberMe = formData.get('rememberMe') === 'on';
    
    // Validate input
    if (!username || !password) {
        showAlert('Please enter both username and password', 'danger');
        return;
    }
    
    // Show loading state
    setLoadingState(true);
    hideAlert();
    
    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-Token': getCSRFToken()
            },
            body: JSON.stringify({
                username: username.trim(),
                password: password,
                rememberMe: rememberMe
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showAlert('Login successful! Redirecting...', 'success');
            
            // Redirect immediately to the main page
            window.location.href = '/';
        } else {
            showAlert(data.message || data.error || 'Login failed', 'danger');
            
            // Handle specific error cases
            if (response.status === 423) {
                // Account locked
                const lockoutExpires = data.lockoutExpires;
                if (lockoutExpires) {
                    const lockoutTime = new Date(lockoutExpires);
                    const now = new Date();
                    const minutesLeft = Math.ceil((lockoutTime - now) / (1000 * 60));
                    showAlert(`Account locked. Try again in ${minutesLeft} minutes.`, 'danger');
                }
            } else if (response.status === 429) {
                // Rate limited
                const retryAfter = data.retryAfter;
                if (retryAfter) {
                    showAlert(`Too many attempts. Try again in ${retryAfter} seconds.`, 'danger');
                }
            }
        }
    } catch (error) {
        console.error('Login error:', error);
        showAlert('Network error. Please check your connection and try again.', 'danger');
    } finally {
        setLoadingState(false);
    }
}

/**
 * Validate password strength
 * @param {Event} event - Input event
 */
function validatePasswordStrength(event) {
    const password = event.target.value;
    const requirementsDiv = document.getElementById('passwordRequirements');
    const rulesList = document.getElementById('passwordRules');
    
    if (!password) {
        requirementsDiv.style.display = 'none';
        return;
    }
    
    requirementsDiv.style.display = 'block';
    
    const rules = [
        { test: password.length >= 12, text: 'At least 12 characters' },
        { test: /[A-Z]/.test(password), text: 'One uppercase letter' },
        { test: /[a-z]/.test(password), text: 'One lowercase letter' },
        { test: /\d/.test(password), text: 'One number' },
        { test: /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password), text: 'One special character' },
        { test: !(password.toLowerCase() === 'password' || /\bpassword\b/.test(password.toLowerCase())), text: 'Cannot be or contain "password"' },
        { test: !(password === '123' || password.startsWith('123') || password.endsWith('123')), text: 'Cannot start/end with "123"' },
        { test: !/(.)\1{2,}/.test(password), text: 'No repeated characters' }
    ];
    
    rulesList.innerHTML = rules.map(rule => 
        `<li class="${rule.test ? 'valid' : 'invalid'}">${rule.text}</li>`
    ).join('');
}

/**
 * Show alert message
 * @param {string} message - Alert message
 * @param {string} type - Alert type (success, danger, warning, info)
 */
function showAlert(message, type = 'info') {
    const alertContainer = document.getElementById('alertContainer');
    const alertId = 'alert-' + Date.now();
    
    alertContainer.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show" id="${alertId}" role="alert">
            ${escapeHtml(message)}
            <button type="button" class="close" data-dismiss="alert" aria-label="Close">
                <span aria-hidden="true">&times;</span>
            </button>
        </div>
    `;
    
    // Auto-dismiss success messages after 5 seconds
    if (type === 'success') {
        setTimeout(() => {
            const alert = document.getElementById(alertId);
            if (alert) {
                alert.remove();
            }
        }, 5000);
    }
}

/**
 * Hide alert messages
 */
function hideAlert() {
    const alertContainer = document.getElementById('alertContainer');
    alertContainer.innerHTML = '';
}

/**
 * Set loading state
 * @param {boolean} loading - Whether to show loading state
 */
function setLoadingState(loading) {
    const loginButton = document.getElementById('loginButton');
    const loadingIndicator = document.getElementById('loadingIndicator');
    
    if (loading) {
        loginButton.disabled = true;
        loginButton.textContent = 'Signing In...';
        loadingIndicator.style.display = 'block';
    } else {
        loginButton.disabled = false;
        loginButton.textContent = 'Sign In';
        loadingIndicator.style.display = 'none';
    }
}

/**
 * Get CSRF token from meta tag or cookie
 * @returns {string} CSRF token
 */
function getCSRFToken() {
    // Try to get from meta tag first
    const metaTag = document.querySelector('meta[name="csrf-token"]');
    if (metaTag) {
        return metaTag.getAttribute('content');
    }
    
    // Fallback to cookie
    const cookies = document.cookie.split(';');
    for (let cookie of cookies) {
        const [name, value] = cookie.trim().split('=');
        if (name === 'csrf-token') {
            return value;
        }
    }
    
    return '';
}

/**
 * Check for expired session parameter
 */
function checkForExpiredSession() {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('expired') === '1') {
        showAlert('Your session has expired. Please log in again.', 'warning');
    }
}

/**
 * Setup session timeout warning
 */
function setupSessionTimeoutWarning() {
    // Check for session warning header on page load
    fetch('/api/auth/me', {
        credentials: 'include'
    })
    .then(response => {
        const warningHeader = response.headers.get('X-Session-Warning');
        if (warningHeader) {
            showSessionTimeoutWarning();
        }
    })
    .catch(error => {
        // Ignore errors - user might not be logged in
    });
}

/**
 * Show session timeout warning
 */
function showSessionTimeoutWarning() {
    if (sessionTimeoutWarning) {
        return; // Already showing
    }
    
    sessionTimeoutWarning = showAlert(
        'Your session will expire in 5 minutes. Click here to extend your session.',
        'warning'
    );
    
    // Add click handler to extend session
    const alertElement = document.querySelector('.alert-warning');
    if (alertElement) {
        alertElement.style.cursor = 'pointer';
        alertElement.addEventListener('click', extendSession);
    }
    
    // Auto-hide after 4 minutes
    sessionTimeoutTimer = setTimeout(() => {
        hideSessionTimeoutWarning();
    }, 4 * 60 * 1000);
}

/**
 * Hide session timeout warning
 */
function hideSessionTimeoutWarning() {
    if (sessionTimeoutWarning) {
        sessionTimeoutWarning.remove();
        sessionTimeoutWarning = null;
    }
    
    if (sessionTimeoutTimer) {
        clearTimeout(sessionTimeoutTimer);
        sessionTimeoutTimer = null;
    }
}

/**
 * Extend session
 */
async function extendSession() {
    try {
        const response = await fetch('/api/auth/extend-session', {
            method: 'POST',
            credentials: 'include',
            headers: {
                'X-CSRF-Token': getCSRFToken()
            }
        });
        
        if (response.ok) {
            hideSessionTimeoutWarning();
            showAlert('Session extended successfully', 'success');
        }
    } catch (error) {
        console.error('Failed to extend session:', error);
    }
}

/**
 * Escape HTML to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped HTML
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Handle logout
 */
async function logout() {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include',
            headers: {
                'X-CSRF-Token': getCSRFToken()
            }
        });
        
        if (response.ok) {
            window.location.href = '/login';
        } else {
            console.error('Logout failed');
        }
    } catch (error) {
        console.error('Logout error:', error);
        // Force redirect even if logout fails
        window.location.href = '/login';
    }
}

// Export functions for use in other scripts
window.authUtils = {
    logout,
    showAlert,
    hideAlert,
    getCSRFToken
};
