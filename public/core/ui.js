export function showSpinner(container) {
    container.innerHTML = '<div class="loading-spinner"></div>';
}

export function hideSpinner(container) {
    const spinner = container.querySelector('.loading-spinner');
    if (spinner) spinner.remove();
}

export function openAuthModal(tab = 'login') {
    const authModal = document.getElementById('auth-modal');
    authModal.classList.add('active');
    switchAuthTab(tab);
}

export function closeAuthModal() {
    const authModal = document.getElementById('auth-modal');
    authModal.classList.remove('active');
    document.getElementById('login-error').textContent = '';
    document.getElementById('signup-error').textContent = '';
}

export function switchAuthTab(tab) {
    const authTabs = document.querySelectorAll('.auth-tab');
    const authForms = document.querySelectorAll('.auth-form');
    
    authTabs.forEach(t => t.classList.remove('active'));
    authForms.forEach(f => f.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tab}"]`)?.classList.add('active');
    document.getElementById(`${tab}-form`)?.classList.add('active');
}

export function formatDate(timestamp) {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('pt-BR');
}

export function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    // Animate out and remove
    setTimeout(() => {
        toast.classList.remove('show');
        toast.addEventListener('transitionend', () => {
            toast.remove();
        });
    }, 3000);
}