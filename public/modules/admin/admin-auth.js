import { GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

class AdminAuth {
    constructor(auth, db) {
        this.auth = auth;
        this.db = db;
        this.currentUser = null;
        this.isAdmin = false;
        
        /* @tweakable list of admin email addresses allowed to access admin panel */
        this.adminEmails = [
            'marcelohpiske@gmail.com'
        ];
        
        /* @tweakable admin verification timeout in milliseconds */
        this.verificationTimeout = 10000;
        
        /* @tweakable enable/disable strict domain checking for admin emails */
        this.strictDomainCheck = false;
        
        /* @tweakable allowed domains for admin emails when strict checking is enabled */
        this.allowedDomains = [
            'irmaoluterano.com',
            'gmail.com'
        ];
        
        this.googleProvider = new GoogleAuthProvider();
        this.googleProvider.addScope('email');
        this.googleProvider.addScope('profile');
        
        this.initAuthListener();
    }
    
    initAuthListener() {
        onAuthStateChanged(this.auth, async (user) => {
            if (user) {
                this.currentUser = user;
                this.showLoadingState('Verificando permissões...');
                
                try {
                    this.isAdmin = await this.checkAdminStatus(user.email);
                    
                    if (this.isAdmin) {
                        await this.logAdminAccess(user);
                        this.showAdminContent();
                    } else {
                        this.showAccessDenied();
                    }
                } catch (error) {
                    console.error('Error verifying admin status:', error);
                    this.showError('Erro ao verificar permissões');
                }
            } else {
                this.currentUser = null;
                this.isAdmin = false;
                this.showLoginForm();
            }
        });
    }
    
    async checkAdminStatus(email) {
        try {
            // Check if email is in admin list
            if (this.adminEmails.includes(email)) {
                return true;
            }
            
            // Check domain if strict checking is enabled
            if (this.strictDomainCheck) {
                const domain = email.split('@')[1];
                if (!this.allowedDomains.includes(domain)) {
                    return false;
                }
            }
            
            // Check database for admin status with timeout
            const adminDocRef = doc(this.db, 'admin_users', email);
            
            const checkPromise = getDoc(adminDocRef);
            const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error('Verification timeout')), this.verificationTimeout)
            );
            
            const adminDoc = await Promise.race([checkPromise, timeoutPromise]);
            
            if (adminDoc.exists()) {
                const data = adminDoc.data();
                return data.isActive === true && data.role === 'admin';
            }
            
            return false;
        } catch (error) {
            console.error('Error checking admin status:', error);
            return false;
        }
    }
    
    async loginWithGoogle() {
        try {
            this.showLoadingState('Conectando com Google...');
            
            const result = await signInWithPopup(this.auth, this.googleProvider);
            const user = result.user;
            
            // User will be handled by auth state listener
            return { success: true, user };
        } catch (error) {
            console.error('Google login error:', error);
            return { 
                success: false, 
                error: this.getErrorMessage(error.code) 
            };
        }
    }
    
    async logout() {
        try {
            await this.logAdminLogout();
            await signOut(this.auth);
            return { success: true };
        } catch (error) {
            console.error('Logout error:', error);
            return { 
                success: false, 
                error: 'Erro ao fazer logout' 
            };
        }
    }
    
    async logAdminAccess(user) {
        try {
            const accessLog = {
                email: user.email,
                displayName: user.displayName,
                photoURL: user.photoURL,
                loginTime: new Date(),
                userAgent: navigator.userAgent,
                ip: await this.getClientIP()
            };
            
            await setDoc(doc(this.db, 'admin_access_logs', `${user.uid}_${Date.now()}`), accessLog);
        } catch (error) {
            console.error('Error logging admin access:', error);
        }
    }
    
    async logAdminLogout() {
        if (!this.currentUser) return;
        
        try {
            const logoutLog = {
                email: this.currentUser.email,
                logoutTime: new Date(),
                sessionDuration: Date.now() - (this.loginTime || Date.now())
            };
            
            await setDoc(doc(this.db, 'admin_logout_logs', `${this.currentUser.uid}_${Date.now()}`), logoutLog);
        } catch (error) {
            console.error('Error logging admin logout:', error);
        }
    }
    
    async getClientIP() {
        try {
            const response = await fetch('https://api.ipify.org?format=json');
            const data = await response.json();
            return data.ip;
        } catch (error) {
            return 'unknown';
        }
    }
    
    getErrorMessage(errorCode) {
        const errors = {
            'auth/popup-closed-by-user': 'Login cancelado pelo usuário',
            'auth/popup-blocked': 'Popup bloqueado pelo navegador',
            'auth/network-request-failed': 'Erro de conexão',
            'auth/too-many-requests': 'Muitas tentativas. Tente novamente mais tarde',
            'auth/user-disabled': 'Usuário desabilitado',
            'auth/operation-not-allowed': 'Login com Google não permitido'
        };
        
        return errors[errorCode] || 'Erro de autenticação';
    }
    
    showLoadingState(message) {
        const loginContainer = document.querySelector('.login-container');
        if (loginContainer) {
            loginContainer.innerHTML = `
                <div class="loading-state">
                    <div class="loading-spinner"></div>
                    <p>${message}</p>
                </div>
            `;
        }
    }
    
    showLoginForm() {
        document.getElementById('admin-login').style.display = 'flex';
        document.getElementById('admin-dashboard').style.display = 'none';
        document.getElementById('access-denied').style.display = 'none';
        
        // Restore login form if it was replaced by loading state
        const loginContainer = document.querySelector('.login-container');
        if (loginContainer && !loginContainer.querySelector('#google-login-btn')) {
            this.createLoginForm();
        }
    }
    
    createLoginForm() {
        const loginContainer = document.querySelector('.login-container');
        if (loginContainer) {
            loginContainer.innerHTML = `
                <div class="login-header">
                    <img src="logo_luther_rose.png" alt="Rosa de Lutero" class="login-logo">
                    <h1>Painel Administrativo</h1>
                    <p>O Irmão Luterano</p>
                </div>
                
                <button id="google-login-btn" class="google-login-btn">
                    <svg class="google-icon" viewBox="0 0 24 24" width="20" height="20">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Entrar com Google
                </button>
                
                <div id="login-error" class="error-message" style="display: none;"></div>
                
                <div class="login-info">
                    <p><i class="fas fa-shield-alt"></i> Acesso restrito a administradores autorizados</p>
                </div>
            `;
            
            // Add event listener for Google login
            document.getElementById('google-login-btn').addEventListener('click', async () => {
                const result = await this.loginWithGoogle();
                if (!result.success) {
                    this.showLoginError(result.error);
                }
            });
        }
    }
    
    showLoginError(message) {
        const errorDiv = document.getElementById('login-error');
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
            
            // Hide error after 5 seconds
            setTimeout(() => {
                errorDiv.style.display = 'none';
            }, 5000);
        }
    }
    
    showAdminContent() {
        document.getElementById('admin-login').style.display = 'none';
        document.getElementById('admin-dashboard').style.display = 'block';
        document.getElementById('access-denied').style.display = 'none';
        
        // Update admin header with user info
        this.updateAdminHeader();
    }
    
    updateAdminHeader() {
        const adminHeader = document.querySelector('.admin-header');
        if (adminHeader && this.currentUser) {
            const userInfo = adminHeader.querySelector('.admin-user-info') || document.createElement('div');
            userInfo.className = 'admin-user-info';
            userInfo.innerHTML = `
                <div class="user-avatar">
                    <img src="${this.currentUser.photoURL || '/logo_luther_rose.png'}" alt="Avatar">
                </div>
                <div class="user-details">
                    <span class="user-name">${this.currentUser.displayName || 'Admin'}</span>
                    <span class="user-email">${this.currentUser.email}</span>
                </div>
            `;
            
            if (!adminHeader.querySelector('.admin-user-info')) {
                adminHeader.insertBefore(userInfo, adminHeader.querySelector('#logout-btn'));
            }
        }
    }
    
    showAccessDenied() {
        document.getElementById('admin-login').style.display = 'none';
        document.getElementById('admin-dashboard').style.display = 'none';
        
        let accessDeniedDiv = document.getElementById('access-denied');
        if (!accessDeniedDiv) {
            accessDeniedDiv = document.createElement('div');
            accessDeniedDiv.id = 'access-denied';
            accessDeniedDiv.className = 'access-denied';
            document.getElementById('admin-app').appendChild(accessDeniedDiv);
        }
        
        accessDeniedDiv.style.display = 'flex';
        accessDeniedDiv.innerHTML = `
            <div class="access-denied-container">
                <div class="access-denied-icon">
                    <i class="fas fa-exclamation-triangle"></i>
                </div>
                <h2>Acesso Negado</h2>
                <p>Você não tem permissão para acessar o painel administrativo.</p>
                <p class="access-denied-details">
                    ${this.currentUser ? `Usuário: ${this.currentUser.email}` : 'Usuário não autenticado'}
                </p>
                <div class="access-denied-actions">
                    <button id="try-different-account" class="btn btn-secondary">
                        Tentar com outra conta
                    </button>
                    <button id="return-home" class="btn btn-primary">
                        Voltar ao site
                    </button>
                </div>
            </div>
        `;
        
        // Add event listeners
        document.getElementById('try-different-account').addEventListener('click', async () => {
            await this.logout();
        });
        
        document.getElementById('return-home').addEventListener('click', () => {
            window.location.href = '/';
        });
    }
    
    redirectToHome() {
        window.location.href = '/';
    }
    
    getCurrentUser() {
        return this.currentUser;
    }
    
    getIsAdmin() {
        return this.isAdmin;
    }
}

export { AdminAuth };