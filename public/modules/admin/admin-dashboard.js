import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, orderBy, limit, where, serverTimestamp, getCountFromServer } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { AdminToolsManager } from './admin-tools.js';

class AdminDashboard {
    constructor(db, storage) {
        this.db = db;
        this.storage = storage;
        
        /* @tweakable maximum file size for uploads in MB */
        this.maxFileSize = 50;
        
        /* @tweakable allowed file types for uploads */
        this.allowedFileTypes = [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'audio/mpeg',
            'audio/mp3',
            'video/mp4',
            'image/jpeg',
            'image/png'
        ];
        
        /* @tweakable auto-save draft interval in milliseconds */
        this.autoSaveInterval = 30000;
        
        /* @tweakable number of recent items to show in stats */
        this.recentItemsCount = 5;
        
        /* @tweakable enable/disable form validation */
        this.enableFormValidation = true;
        
        this.currentTab = 'estudos';
        this.isLoading = false;
        this.autoSaveTimer = null;
        this.autoSaveDebounce = null;
        this.adminToolsManager = null;
        
        this.initDashboard();
    }
    
    async initDashboard() {
        this.showLoadingOverlay('Carregando painel...');
        
        try {
            await this.loadStats();
            this.initEventListeners();
            this.initAutoSave();
            
            // Initialize tools manager
            this.adminToolsManager = new AdminToolsManager(this.db, this.storage);
            window.adminToolsManager = this.adminToolsManager;
            window.adminDashboard = this;
            
            this.hideLoadingOverlay();
        } catch (error) {
            console.error('Error initializing dashboard:', error);
            this.showError('Erro ao carregar o painel administrativo');
            this.hideLoadingOverlay();
        }
    }
    
    async loadStats() {
        try {
            const collections = ['estudos', 'leituras', 'acervo', 'faq'];
            const stats = {};
            
            for (const collectionName of collections) {
                const snapshot = await getCountFromServer(collection(this.db, collectionName));
                stats[collectionName] = snapshot.data().count;
            }
            
            // Load recent activity
            const recentActivity = await this.loadRecentActivity();
            
            this.updateStatsDisplay(stats, recentActivity);
        } catch (error) {
            console.error('Error loading stats:', error);
            this.showError('Erro ao carregar estatísticas');
        }
    }
    
    async loadRecentActivity() {
        try {
            const activities = [];
            const collections = ['estudos', 'leituras', 'acervo', 'faq'];
            
            for (const collectionName of collections) {
                const q = query(
                    collection(this.db, collectionName),
                    orderBy('dateCreated', 'desc'),
                    limit(this.recentItemsCount)
                );
                const snapshot = await getDocs(q);
                
                snapshot.forEach(doc => {
                    const data = doc.data();
                    activities.push({
                        id: doc.id,
                        type: collectionName,
                        title: data.title || data.question || 'Item sem título',
                        date: data.dateCreated?.toDate() || new Date()
                    });
                });
            }
            
            return activities.sort((a, b) => b.date - a.date).slice(0, this.recentItemsCount);
        } catch (error) {
            console.error('Error loading recent activity:', error);
            return [];
        }
    }
    
    updateStatsDisplay(stats, recentActivity) {
        // Update counters
        document.getElementById('estudos-count').textContent = stats.estudos || 0;
        document.getElementById('leituras-count').textContent = stats.leituras || 0;
        document.getElementById('acervo-count').textContent = stats.acervo || 0;
        document.getElementById('faq-count').textContent = stats.faq || 0;
        
        // Update recent activity
        const activityContainer = document.getElementById('recent-activity');
        if (activityContainer) {
            activityContainer.innerHTML = recentActivity.map(item => `
                <div class="activity-item">
                    <div class="activity-icon">
                        <i class="fas ${this.getActivityIcon(item.type)}"></i>
                    </div>
                    <div class="activity-details">
                        <h4>${item.title}</h4>
                        <span class="activity-type">${this.getActivityTypeName(item.type)}</span>
                        <span class="activity-date">${this.formatDate(item.date)}</span>
                    </div>
                </div>
            `).join('');
        }
    }
    
    getActivityIcon(type) {
        const icons = {
            'estudos': 'fa-bible',
            'leituras': 'fa-book',
            'acervo': 'fa-file-pdf',
            'faq': 'fa-question-circle'
        };
        return icons[type] || 'fa-file';
    }
    
    getActivityTypeName(type) {
        const names = {
            'estudos': 'Estudo',
            'leituras': 'Leitura',
            'acervo': 'Acervo',
            'faq': 'FAQ'
        };
        return names[type] || type;
    }
    
    formatDate(date) {
        return new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })
            .format(Math.ceil((date - new Date()) / (1000 * 60 * 60 * 24)), 'day');
    }
    
    initEventListeners() {
        // Form submissions
        this.initFormEventListeners();
        
        // Tab navigation
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', () => {
                this.switchTab(button.dataset.tab);
            });
        });
        
        // File input validation
        document.querySelectorAll('input[type="file"]').forEach(input => {
            input.addEventListener('change', (e) => {
                this.validateFile(e.target);
            });
        });
        
        // Auto-save for text areas
        if (this.enableFormValidation) {
            document.querySelectorAll('textarea, input[type="text"]').forEach(input => {
                input.addEventListener('input', () => {
                    this.scheduleAutoSave();
                });
            });
        }
    }
    
    initFormEventListeners() {
        const forms = [
            { id: 'create-estudo-form', handler: () => this.createEstudo() },
            { id: 'create-leitura-form', handler: () => this.createLeitura() },
            { id: 'upload-acervo-form', handler: () => this.uploadAcervo() },
            { id: 'create-faq-form', handler: () => this.createFAQ() }
        ];
        
        forms.forEach(({ id, handler }) => {
            const form = document.getElementById(id);
            if (form) {
                form.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    if (this.isLoading) return;
                    
                    this.isLoading = true;
                    this.showFormLoading(form);
                    
                    try {
                        await handler();
                        this.showSuccess(`${this.getFormTypeName(id)} criado com sucesso!`);
                        form.reset();
                        await this.loadStats(); // Refresh stats
                    } catch (error) {
                        console.error(`Error in ${id}:`, error);
                        this.showError(`Erro ao criar ${this.getFormTypeName(id)}`);
                    } finally {
                        this.isLoading = false;
                        this.hideFormLoading(form);
                    }
                });
            }
        });
    }
    
    getFormTypeName(formId) {
        const names = {
            'create-estudo-form': 'estudo',
            'create-leitura-form': 'leitura',
            'upload-acervo-form': 'item do acervo',
            'create-faq-form': 'FAQ'
        };
        return names[formId] || 'item';
    }
    
    showFormLoading(form) {
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Salvando...';
        }
    }
    
    hideFormLoading(form) {
        const submitBtn = form.querySelector('button[type="submit"]');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = submitBtn.dataset.originalText || 'Salvar';
        }
    }
    
    showLoadingOverlay(message) {
        let overlay = document.getElementById('loading-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'loading-overlay';
            overlay.className = 'loading-overlay';
            document.body.appendChild(overlay);
        }
        
        overlay.innerHTML = `
            <div class="loading-content">
                <div class="loading-spinner"></div>
                <p>${message}</p>
            </div>
        `;
        overlay.style.display = 'flex';
    }
    
    hideLoadingOverlay() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    }
    
    initAutoSave() {
        this.autoSaveTimer = setInterval(() => {
            this.performAutoSave();
        }, this.autoSaveInterval);
    }
    
    scheduleAutoSave() {
        clearTimeout(this.autoSaveDebounce);
        this.autoSaveDebounce = setTimeout(() => {
            this.performAutoSave();
        }, 2000); // Debounce for 2 seconds
    }
    
    performAutoSave() {
        // Save draft data to localStorage
        const currentForm = document.querySelector(`#${this.currentTab}-tab form`);
        if (currentForm) {
            const formData = new FormData(currentForm);
            const draftData = {};
            
            for (let [key, value] of formData.entries()) {
                if (value) draftData[key] = value;
            }
            
            if (Object.keys(draftData).length > 0) {
                localStorage.setItem(`admin_draft_${this.currentTab}`, JSON.stringify(draftData));
                this.showAutoSaveIndicator();
            }
        }
    }
    
    showAutoSaveIndicator() {
        let indicator = document.getElementById('autosave-indicator');
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.id = 'autosave-indicator';
            indicator.className = 'autosave-indicator';
            document.body.appendChild(indicator);
        }
        
        indicator.innerHTML = '<i class="fas fa-check"></i> Rascunho salvo';
        indicator.style.display = 'block';
        
        setTimeout(() => {
            indicator.style.display = 'none';
        }, 2000);
    }
    
    switchTab(tabName) {
        // Save current tab state
        this.currentTab = tabName;
        
        // Hide all tabs
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.style.display = 'none';
        });
        
        // Remove active class from all buttons
        document.querySelectorAll('.tab-button').forEach(button => {
            button.classList.remove('active');
        });
        
        // Show selected tab
        const selectedTab = document.getElementById(`${tabName}-tab`);
        if (selectedTab) {
            selectedTab.style.display = 'block';
            
            // Load draft if exists
            this.loadDraft(tabName);
        }
        
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    }
    
    loadDraft(tabName) {
        const draftKey = `admin_draft_${tabName}`;
        const draftData = localStorage.getItem(draftKey);
        
        if (draftData) {
            try {
                const data = JSON.parse(draftData);
                const form = document.querySelector(`#${tabName}-tab form`);
                
                if (form) {
                    Object.entries(data).forEach(([key, value]) => {
                        const input = form.querySelector(`[name="${key}"]`);
                        if (input) {
                            input.value = value;
                        }
                    });
                    
                    this.showDraftNotification(tabName);
                }
            } catch (error) {
                console.error('Error loading draft:', error);
            }
        }
    }
    
    showDraftNotification(tabName) {
        const notification = document.createElement('div');
        notification.className = 'draft-notification';
        notification.innerHTML = `
            <i class="fas fa-info-circle"></i>
            Rascunho carregado
            <button onclick="this.parentElement.remove(); localStorage.removeItem('admin_draft_${tabName}')">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        const form = document.querySelector(`#${tabName}-tab form`);
        if (form) {
            form.insertBefore(notification, form.firstChild);
        }
    }
    
    validateFile(fileInput) {
        const file = fileInput.files[0];
        if (!file) return true;
        
        // Check file size
        if (file.size > this.maxFileSize * 1024 * 1024) {
            this.showError(`Arquivo muito grande. Tamanho máximo: ${this.maxFileSize}MB`);
            fileInput.value = '';
            return false;
        }
        
        // Check file type
        if (!this.allowedFileTypes.includes(file.type)) {
            this.showError('Tipo de arquivo não permitido');
            fileInput.value = '';
            return false;
        }
        
        // Show file info
        this.showFileInfo(fileInput, file);
        return true;
    }
    
    showFileInfo(fileInput, file) {
        let infoDiv = fileInput.parentElement.querySelector('.file-info');
        if (!infoDiv) {
            infoDiv = document.createElement('div');
            infoDiv.className = 'file-info';
            fileInput.parentElement.appendChild(infoDiv);
        }
        
        const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
        infoDiv.innerHTML = `
            <i class="fas fa-file"></i>
            <span>${file.name}</span>
            <span class="file-size">${sizeInMB} MB</span>
        `;
    }
    
    async createEstudo() {
        const formData = new FormData(document.getElementById('create-estudo-form'));
        
        const imageFile = formData.get('image');
        let imageUrl = '';
        
        if (imageFile && imageFile.size > 0) {
            imageUrl = await this.uploadFile(imageFile, 'estudos/images');
        }
        
        const estudoData = {
            title: formData.get('title'),
            excerpt: formData.get('excerpt'),
            content: formData.get('content'),
            tema: formData.get('tema'),
            formato: formData.get('formato'),
            imageUrl: imageUrl,
            references: formData.get('references').split('\n').filter(ref => ref.trim()),
            dateCreated: serverTimestamp(),
            isPublished: formData.get('published') === 'on',
            author: 'admin'
        };
        
        await addDoc(collection(this.db, 'estudos'), estudoData);
        
        // Clear draft
        localStorage.removeItem('admin_draft_estudos');
    }
    
    async createLeitura() {
        const formData = new FormData(document.getElementById('create-leitura-form'));
        
        const coverFile = formData.get('cover');
        let coverUrl = '';
        
        if (coverFile && coverFile.size > 0) {
            coverUrl = await this.uploadFile(coverFile, 'leituras/covers');
        }
        
        const leituraData = {
            title: formData.get('title'),
            author: formData.get('author'),
            publisher: formData.get('publisher'),
            year: parseInt(formData.get('year')) || null,
            pages: parseInt(formData.get('pages')) || null,
            nivel: formData.get('nivel'),
            description: formData.get('description'),
            excerpt: formData.get('excerpt'),
            coverUrl: coverUrl,
            purchaseUrl: formData.get('purchaseUrl'),
            quotes: formData.get('quotes').split('\n').filter(quote => quote.trim()),
            featured: formData.get('featured') === 'on',
            dateAdded: serverTimestamp()
        };
        
        await addDoc(collection(this.db, 'leituras'), leituraData);
        
        // Clear draft
        localStorage.removeItem('admin_draft_leituras');
    }
    
    async uploadAcervo() {
        const formData = new FormData(document.getElementById('upload-acervo-form'));
        
        const file = formData.get('file');
        if (!file || file.size === 0) {
            throw new Error('Selecione um arquivo para upload');
        }
        
        const filePath = await this.uploadFile(file, 'acervo');
        
        const acervoData = {
            title: formData.get('title'),
            author: formData.get('author'),
            description: formData.get('description'),
            tema: formData.get('tema'),
            fileType: this.getFileType(file.type),
            filePath: filePath,
            fileName: file.name,
            fileSize: file.size,
            dateAdded: serverTimestamp()
        };
        
        await addDoc(collection(this.db, 'acervo'), acervoData);
        
        // Clear draft
        localStorage.removeItem('admin_draft_acervo');
    }
    
    async createFAQ() {
        const formData = new FormData(document.getElementById('create-faq-form'));
        
        const faqData = {
            question: formData.get('question'),
            answer: formData.get('answer'),
            order: parseInt(formData.get('order')) || 0,
            isPublished: formData.get('published') === 'on',
            dateCreated: serverTimestamp()
        };
        
        await addDoc(collection(this.db, 'faq'), faqData);
        
        // Clear draft
        localStorage.removeItem('admin_draft_faq');
    }
    
    async uploadFile(file, folder) {
        const fileName = `${Date.now()}_${file.name}`;
        const filePath = `${folder}/${fileName}`;
        const fileRef = ref(this.storage, filePath);
        
        await uploadBytes(fileRef, file);
        return filePath;
    }
    
    getFileType(mimeType) {
        const typeMap = {
            'application/pdf': 'pdf',
            'application/msword': 'doc',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'doc',
            'audio/mpeg': 'audio',
            'audio/mp3': 'audio',
            'video/mp4': 'video',
            'image/jpeg': 'image',
            'image/png': 'image'
        };
        
        return typeMap[mimeType] || 'other';
    }
    
    showSuccess(message) {
        this.showNotification(message, 'success');
    }
    
    showError(message) {
        this.showNotification(message, 'error');
    }
    
    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        document.body.appendChild(notification);
        
        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }
    
    cleanup() {
        if (this.autoSaveTimer) {
            clearInterval(this.autoSaveTimer);
        }
        if (this.autoSaveDebounce) {
            clearTimeout(this.autoSaveDebounce);
        }
    }
}

export { AdminDashboard };