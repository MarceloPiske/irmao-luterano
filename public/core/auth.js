import { auth, db } from './firebase-config.js';
import { 
    signInWithEmailAndPassword, 
    createUserWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    GoogleAuthProvider,
    signInWithPopup
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { 
    doc, 
    setDoc,
    getDoc,
    collection,
    query,
    where,
    onSnapshot
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { openAuthModal, closeAuthModal, switchAuthTab } from './ui.js';

let currentUser = null;
let notificationsUnsubscribe = null;

// Initialize auth UI
export function initializeAuth() {
    const authModal = document.getElementById('auth-modal');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');
    const authTabs = document.querySelectorAll('.auth-tab');

    // Auth modal handlers
    document.querySelectorAll('[data-auth="login"], [data-auth="signup"]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const action = e.target.dataset.auth;
            openAuthModal(action);
        });
    });

    document.querySelectorAll('[data-auth="google"]').forEach(btn => {
        btn.addEventListener('click', signInWithGoogle);
    });

    document.querySelector('.modal-close')?.addEventListener('click', closeAuthModal);
    authModal?.addEventListener('click', (e) => {
        if (e.target === authModal) closeAuthModal();
    });

    authTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;
            switchAuthTab(tabName);
        });
    });

    // Login handler
    loginForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const errorEl = document.getElementById('login-error');
        
        try {
            await signInWithEmailAndPassword(auth, email, password);
            closeAuthModal();
            loginForm.reset();
        } catch (error) {
            errorEl.textContent = getErrorMessage(error.code);
        }
    });

    // Signup handler
    signupForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;
        const errorEl = document.getElementById('signup-error');
        
        try {
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;
            
            // Create user document in Firestore
            await setDoc(doc(db, 'users', user.uid), {
                nomeExibicao: name,
                email: email,
                dataCriacao: new Date(),
                fotoPerfilUrl: '',
                biografia: '',
                funcao: 'membro',
                denominacao: 'nao-informado' // default for email signup
            });
            
            closeAuthModal();
            signupForm.reset();
        } catch (error) {
            errorEl.textContent = getErrorMessage(error.code);
        }
    });

    // Logout handler
    document.querySelectorAll('[data-auth="logout"]').forEach(btn => {
        btn.addEventListener('click', async () => {
            await signOut(auth);
        });
    });

    // Auth state observer
    onAuthStateChanged(auth, (user) => {
        currentUser = user;
        updateUserUI(user);
        if (user) {
            listenForNotifications(user.uid);
        } else {
            if (notificationsUnsubscribe) {
                notificationsUnsubscribe();
                notificationsUnsubscribe = null;
            }
            const indicator = document.querySelector('.notification-indicator');
            if (indicator) indicator.style.display = 'none';
        }
    });
}

async function signInWithGoogle() {
    const provider = new GoogleAuthProvider();
    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;

        // Check if user is new
        const userDocRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(userDocRef);

        if (!docSnap.exists()) {
            // New user, create document and redirect
            await setDoc(userDocRef, {
                nomeExibicao: user.displayName,
                email: user.email,
                fotoPerfilUrl: user.photoURL || '',
                dataCriacao: new Date(),
                biografia: '',
                funcao: 'membro',
                denominacao: null // To be filled in next step
            });
            window.location.href = '/completar-perfil.html';
        } else {
            // Existing user, just close modal
            closeAuthModal();
        }
    } catch (error) {
        console.error("Google sign-in error:", error);
        const errorEl = document.getElementById('login-error');
        if (errorEl) {
            errorEl.textContent = 'Erro ao entrar com Google. Tente novamente.';
        }
    }
}

async function updateUserUI(user) {
    const loggedOut = document.querySelector('.user-logged-out');
    const loggedIn = document.querySelector('.user-logged-in');
    
    if (user) {
        if (loggedOut) loggedOut.style.display = 'none';
        if (loggedIn) loggedIn.style.display = 'flex';
        const userName = document.querySelector('.user-name');
        const userAvatar = document.querySelector('.user-avatar');
        
        // Fetch user data from Firestore for name and role
        const userDocRef = doc(db, 'users', user.uid);
        let userData = { nomeExibicao: user.email.split('@')[0], fotoPerfilUrl: '', funcao: 'membro' };
        try {
            const docSnap = await getDoc(userDocRef);
            if (docSnap.exists()) {
                userData = { ...userData, ...docSnap.data() };
            }
        } catch(e) {
            console.error("Error fetching user data for UI:", e);
        }

        if (userName)
            userName.textContent = userData.nomeExibicao;
        if (userAvatar)
            userAvatar.src = userData.fotoPerfilUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(userName.textContent)}&background=1a1a1a&color=fff`;
        
        // Show/hide admin link
        const adminLink = document.getElementById('admin-link');
        if (adminLink && userData.funcao === 'admin') {
            adminLink.style.display = 'block';
        } else if (adminLink) {
            adminLink.style.display = 'none';
        }

    } else {
        loggedOut.style.display = 'flex';
        loggedIn.style.display = 'none';
    }
}

function listenForNotifications(userId) {
    if (notificationsUnsubscribe) {
        notificationsUnsubscribe(); // Unsubscribe from previous listener if any
    }

    const q = query(
        collection(db, 'notificacoes'),
        where('destinatarioId', '==', userId),
        where('lida', '==', false)
    );

    notificationsUnsubscribe = onSnapshot(q, (snapshot) => {
        const indicator = document.querySelector('.notification-indicator');
        if (indicator) {
            indicator.style.display = snapshot.empty ? 'none' : 'block';
        }
    }, (error) => {
        console.error("Error listening for notifications:", error);
    });
}

function getErrorMessage(errorCode) {
    const messages = {
        'auth/invalid-email': 'E-mail inválido',
        'auth/user-disabled': 'Usuário desabilitado',
        'auth/user-not-found': 'Usuário não encontrado',
        'auth/wrong-password': 'Senha incorreta',
        'auth/email-already-in-use': 'E-mail já está em uso',
        'auth/weak-password': 'Senha muito fraca (mínimo 6 caracteres)',
        'auth/operation-not-allowed': 'Operação não permitida',
        'auth/invalid-credential': 'Credenciais inválidas'
    };
    return messages[errorCode] || 'Ocorreu um erro. Tente novamente.';
}

export { currentUser };
export { auth, db };