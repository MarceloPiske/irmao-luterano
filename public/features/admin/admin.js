import { auth, db } from '../../core/firebase-config.js';
import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { showToast } from '../../core/ui.js';

// Mapeia o data-module do HTML para o nome do arquivo JS
const modulos = {
    'dashboard': './modules/dashboard.js',
    'artigos': './modules/artigos.js',
    'materiais': './modules/materiais.js',
    'forum': './modules/forum.js',
    'usuarios': './modules/usuarios.js',
};

// ===================================
// INICIALIZAÇÃO E AUTENTICAÇÃO
// ===================================

onAuthStateChanged(auth, (user) => {
    checkAdminStatus(user);
});

async function checkAdminStatus(user) {
    if (!user) {
        window.location.href = '/index.html';
        return;
    }
    const userDocRef = doc(db, 'users', user.uid);
    const userDocSnap = await getDoc(userDocRef);

    if (userDocSnap.exists() && userDocSnap.data().funcao === 'admin') {
        // Usuário é admin, mostra o painel e inicializa o roteador
        document.getElementById('admin-auth-layer').style.display = 'none';
        document.getElementById('admin-layout').style.display = 'grid';
        initializeAdminRouter();
    } else {
        // Não é admin
        showToast('Acesso negado. Você não é um administrador.', 'error');
        setTimeout(() => window.location.href = '/index.html', 1000);
    }
}

// ===================================
// ROTEADOR PRINCIPAL DO PAINEL
// ===================================

function initializeAdminRouter() {
    const navLinks = document.querySelectorAll('.admin-nav-link');
    const contentContainer = document.getElementById('admin-main-content');
    
    document.getElementById('admin-logout-btn').addEventListener('click', async () => {
        await signOut(auth);
        window.location.href = 'index.html';
    });

    // Função principal que carrega um módulo
    const loadModule = async (moduleName) => {
        // Limpa o conteúdo anterior e mostra o spinner
        contentContainer.innerHTML = '<div class="loading-spinner"></div>';
        
        // Destrói qualquer editor de texto antigo
        if (window.tinymce && tinymce.get('editor-conteudo')) {
            tinymce.get('editor-conteudo').remove();
        }

        // Atualiza o link ativo no menu
        navLinks.forEach(l => l.classList.remove('active'));
        const activeLink = document.querySelector(`.admin-nav-link[data-module="${moduleName}"]`);
        if (activeLink) activeLink.classList.add('active');

        // IMPORTAÇÃO DINÂMICA
        const modulePath = modulos[moduleName];
        if (modulePath) {
            try {
                // Importa o arquivo JS do módulo
                const module = await import(modulePath);
                // Chama a função 'load()' exportada por esse arquivo
                await module.load(contentContainer); 
            } catch (err) {
                console.error(`Falha ao carregar o módulo: ${moduleName}`, err);
                contentContainer.innerHTML = '<h2>Erro ao carregar este módulo.</h2>';
            }
        } else {
            contentContainer.innerHTML = '<h2>Módulo não encontrado.</h2>';
        }
    };

    // Ouve cliques nos links da navegação
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const module = e.currentTarget.dataset.module;
            window.location.hash = module; // Atualiza a URL (ex: admin.html#artigos)
        });
    });

    // Ouve mudanças na URL (para F5 e navegação)
    window.addEventListener('hashchange', () => {
        const moduleName = window.location.hash.substring(1) || 'dashboard';
        loadModule(moduleName);
    });

    // Carrega o módulo inicial
    const initialModule = window.location.hash.substring(1) || 'dashboard';
    loadModule(initialModule);
}