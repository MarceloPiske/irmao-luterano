// Admin Tools Management Module
import { collection, addDoc, getDocs, updateDoc, deleteDoc, doc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';

class AdminToolsManager {
    constructor(db, storage) {
        this.db = db;
        this.storage = storage;
        
        /* @tweakable which admin tool sections are enabled */
        this.enabledSections = {
            bibleReadingPlans: true,
            devotionals: true,
            recommendations: true,
            dailyReadingSystems: true,
            liturgicalEvents: true
        };
        
        /* @tweakable maximum file size for tool uploads in MB */
        this.maxToolFileSize = 10;
        
        /* @tweakable auto-refresh interval for tools data in seconds */
        this.autoRefreshInterval = 300;
        
        this.currentToolSection = 'bible-plans';
        this.toolsData = {};
        
        this.initToolsAdmin();
    }
    
    initToolsAdmin() {
        this.createToolsAdminInterface();
        this.loadAllToolsData();
        this.initToolsEventListeners();
    }
    
    createToolsAdminInterface() {
        // Add tools tab to existing admin interface
        const tabNavigation = document.querySelector('.tab-navigation');
        if (tabNavigation) {
            const toolsTab = document.createElement('button');
            toolsTab.className = 'tab-button';
            toolsTab.dataset.tab = 'tools';
            toolsTab.innerHTML = '<i class="fas fa-tools"></i> Ferramentas';
            tabNavigation.appendChild(toolsTab);
        }
        
        // Create tools tab content
        const adminContent = document.querySelector('.admin-content');
        if (adminContent) {
            const toolsTabContent = document.createElement('div');
            toolsTabContent.id = 'tools-tab';
            toolsTabContent.className = 'tab-content';
            toolsTabContent.style.display = 'none';
            
            toolsTabContent.innerHTML = `
                <div class="content-header">
                    <h2><i class="fas fa-tools"></i> Gerenciar Ferramentas Cristãs</h2>
                    <p>Gerencie os recursos e ferramentas para a vida cristã disponíveis no site.</p>
                </div>
                
                <div class="tools-admin-content">
                    <!-- Tools Sub-navigation -->
                    <div class="tools-nav">
                        <button class="tools-nav-btn active" data-section="bible-plans">
                            <i class="fas fa-book-reader"></i> Planos Bíblicos
                        </button>
                        <button class="tools-nav-btn" data-section="devotionals">
                            <i class="fas fa-pray"></i> Devocionários
                        </button>
                        <button class="tools-nav-btn" data-section="recommendations">
                            <i class="fas fa-podcast"></i> Recomendações
                        </button>
                        <button class="tools-nav-btn" data-section="reading-systems">
                            <i class="fas fa-table"></i> Sistemas de Leitura
                        </button>
                        <button class="tools-nav-btn" data-section="liturgical">
                            <i class="fas fa-calendar-alt"></i> Eventos Litúrgicos
                        </button>
                    </div>
                    
                    <!-- Bible Reading Plans Section -->
                    <div id="bible-plans-section" class="tools-section active">
                        <div class="section-header">
                            <h3>Planos de Leitura Bíblica</h3>
                            <button class="btn btn-primary" id="add-bible-plan">
                                <i class="fas fa-plus"></i> Novo Plano
                            </button>
                        </div>
                        
                        <div class="tools-table-container">
                            <table class="tools-table">
                                <thead>
                                    <tr>
                                        <th>Título</th>
                                        <th>Duração</th>
                                        <th>Tipo</th>
                                        <th>Status</th>
                                        <th>Ações</th>
                                    </tr>
                                </thead>
                                <tbody id="bible-plans-list">
                                    <!-- Content loaded dynamically -->
                                </tbody>
                            </table>
                        </div>
                        
                        <!-- Bible Plan Form Modal -->
                        <div id="bible-plan-modal" class="admin-modal">
                            <div class="admin-modal-content">
                                <div class="admin-modal-header">
                                    <h4>Plano de Leitura Bíblica</h4>
                                    <button class="admin-modal-close">&times;</button>
                                </div>
                                <form id="bible-plan-form" class="admin-form">
                                    <div class="form-row">
                                        <div class="form-group">
                                            <label for="plan-title">Título *</label>
                                            <input type="text" id="plan-title" name="title" required>
                                        </div>
                                        <div class="form-group">
                                            <label for="plan-duration">Duração *</label>
                                            <input type="text" id="plan-duration" name="duration" required placeholder="Ex: 1 ano">
                                        </div>
                                    </div>
                                    <div class="form-row">
                                        <div class="form-group">
                                            <label for="plan-type">Tipo *</label>
                                            <select id="plan-type" name="type" required>
                                                <option value="chronological">Cronológico</option>
                                                <option value="sequential">Sequencial</option>
                                                <option value="thematic">Temático</option>
                                                <option value="mcheyne">M'Cheyne</option>
                                                <option value="custom">Personalizado</option>
                                            </select>
                                        </div>
                                        <div class="form-group">
                                            <label for="plan-difficulty">Dificuldade</label>
                                            <select id="plan-difficulty" name="difficulty">
                                                <option value="beginner">Iniciante</option>
                                                <option value="intermediate">Intermediário</option>
                                                <option value="advanced">Avançado</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div class="form-row">
                                        <div class="form-group full-width">
                                            <label for="plan-description">Descrição *</label>
                                            <textarea id="plan-description" name="description" rows="3" required></textarea>
                                        </div>
                                    </div>
                                    <div class="form-row">
                                        <div class="form-group full-width">
                                            <label for="plan-features">Características (uma por linha)</label>
                                            <textarea id="plan-features" name="features" rows="3" placeholder="Ex: Ordem histórica&#10;Facilita compreensão&#10;Contexto claro"></textarea>
                                        </div>
                                    </div>
                                    <div class="form-row">
                                        <div class="form-group">
                                            <label for="plan-file">Arquivo PDF</label>
                                            <input type="file" id="plan-file" name="file" accept=".pdf">
                                        </div>
                                        <div class="form-group">
                                            <label class="checkbox-label">
                                                <input type="checkbox" name="active">
                                                <span class="checkmark"></span>
                                                Ativo
                                            </label>
                                        </div>
                                    </div>
                                    <div class="form-actions">
                                        <button type="button" class="btn btn-secondary" onclick="adminToolsManager.closeBiblePlanModal()">Cancelar</button>
                                        <button type="submit" class="btn btn-primary">Salvar Plano</button>
                                    </div>
                                </form>
                            </div>
                        </div>
                        
                        <!-- Devotionals Section -->
                        <div id="devotionals-section" class="tools-section">
                            <div class="section-header">
                                <h3>Devocionários</h3>
                                <button class="btn btn-primary" id="add-devotional">
                                    <i class="fas fa-plus"></i> Novo Devocionário
                                </button>
                            </div>
                            
                            <div class="tools-table-container">
                                <table class="tools-table">
                                    <thead>
                                        <tr>
                                            <th>Título</th>
                                            <th>Categoria</th>
                                            <th>Duração</th>
                                            <th>Formato</th>
                                            <th>Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody id="devotionals-list">
                                        <!-- Content loaded dynamically -->
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        
                        <!-- Recommendations Section -->
                        <div id="recommendations-section" class="tools-section">
                            <div class="section-header">
                                <h3>Recomendações</h3>
                                <button class="btn btn-primary" id="add-recommendation">
                                    <i class="fas fa-plus"></i> Nova Recomendação
                                </button>
                            </div>
                            
                            <div class="tools-table-container">
                                <table class="tools-table">
                                    <thead>
                                        <tr>
                                            <th>Nome</th>
                                            <th>Tipo</th>
                                            <th>Categoria</th>
                                            <th>URL</th>
                                            <th>Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody id="recommendations-list">
                                        <!-- Content loaded dynamically -->
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        
                        <!-- Reading Systems Section -->
                        <div id="reading-systems-section" class="tools-section">
                            <div class="section-header">
                                <h3>Sistemas de Leitura Diária</h3>
                                <button class="btn btn-primary" id="add-reading-system">
                                    <i class="fas fa-plus"></i> Novo Sistema
                                </button>
                            </div>
                            
                            <div class="tools-table-container">
                                <table class="tools-table">
                                    <thead>
                                        <tr>
                                            <th>Nome</th>
                                            <th>Origem</th>
                                            <th>Descrição</th>
                                            <th>Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody id="reading-systems-list">
                                        <!-- Content loaded dynamically -->
                                    </tbody>
                                </table>
                            </div>
                        </div>
                        
                        <!-- Liturgical Events Section -->
                        <div id="liturgical-section" class="tools-section">
                            <div class="section-header">
                                <h3>Eventos Litúrgicos</h3>
                                <button class="btn btn-primary" id="add-liturgical-event">
                                    <i class="fas fa-plus"></i> Novo Evento
                                </button>
                            </div>
                            
                            <div class="liturgical-year-selector">
                                <label for="liturgical-year">Ano Litúrgico:</label>
                                <select id="liturgical-year" name="liturgical-year">
                                    <option value="2024-2025">2024-2025 (Série C)</option>
                                    <option value="2025-2026">2025-2026 (Série A)</option>
                                    <option value="2026-2027">2026-2027 (Série B)</option>
                                </select>
                            </div>
                            
                            <div class="tools-table-container">
                                <table class="tools-table">
                                    <thead>
                                        <tr>
                                            <th>Data</th>
                                            <th>Festival</th>
                                            <th>Estação</th>
                                            <th>Cor</th>
                                            <th>Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody id="liturgical-events-list">
                                        <!-- Content loaded dynamically -->
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            adminContent.appendChild(toolsTabContent);
        }
    }
    
    initToolsEventListeners() {
        // Tools navigation
        document.querySelectorAll('.tools-nav-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.switchToolsSection(btn.dataset.section);
            });
        });
        
        // Add new item buttons
        document.getElementById('add-bible-plan')?.addEventListener('click', () => {
            this.openBiblePlanModal();
        });
        
        // Bible plan form
        document.getElementById('bible-plan-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveBiblePlan();
        });
        
        // Modal close buttons
        document.querySelectorAll('.admin-modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                btn.closest('.admin-modal').style.display = 'none';
            });
        });
        
        // Main tab integration
        document.querySelector('[data-tab="tools"]')?.addEventListener('click', () => {
            this.loadAllToolsData();
        });
    }
    
    switchToolsSection(section) {
        this.currentToolSection = section;
        
        // Update navigation
        document.querySelectorAll('.tools-nav-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.section === section);
        });
        
        // Update sections
        document.querySelectorAll('.tools-section').forEach(sec => {
            sec.classList.toggle('active', sec.id === `${section}-section`);
        });
        
        // Load section data
        this.loadSectionData(section);
    }
    
    async loadAllToolsData() {
        try {
            const collections = [
                'bible_reading_plans',
                'devotionals', 
                'recommendations',
                'daily_reading_systems',
                'liturgical_events'
            ];
            
            for (const collectionName of collections) {
                const snapshot = await getDocs(query(collection(this.db, collectionName), orderBy('title')));
                this.toolsData[collectionName] = snapshot.docs.map(doc => ({
                    id: doc.id,
                    ...doc.data()
                }));
            }
            
            this.updateToolsDisplay();
        } catch (error) {
            console.error('Error loading tools data:', error);
        }
    }
    
    loadSectionData(section) {
        switch(section) {
            case 'bible-plans':
                this.updateBiblePlansList();
                break;
            case 'devotionals':
                this.updateDevotionalsList();
                break;
            case 'recommendations':
                this.updateRecommendationsList();
                break;
            case 'reading-systems':
                this.updateReadingSystemsList();
                break;
            case 'liturgical':
                this.updateLiturgicalEventsList();
                break;
        }
    }
    
    updateToolsDisplay() {
        this.updateBiblePlansList();
        this.updateDevotionalsList();
        this.updateRecommendationsList();
        this.updateReadingSystemsList();
        this.updateLiturgicalEventsList();
    }
    
    updateBiblePlansList() {
        const container = document.getElementById('bible-plans-list');
        if (!container) return;
        
        const plans = this.toolsData.bible_reading_plans || [];
        
        container.innerHTML = plans.map(plan => `
            <tr>
                <td>${plan.title}</td>
                <td>${plan.duration}</td>
                <td>${plan.type}</td>
                <td>
                    <span class="status-badge ${plan.active ? 'active' : 'inactive'}">
                        ${plan.active ? 'Ativo' : 'Inativo'}
                    </span>
                </td>
                <td>
                    <button class="btn-icon" onclick="adminToolsManager.editBiblePlan('${plan.id}')" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="adminToolsManager.deleteBiblePlan('${plan.id}')" title="Excluir">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }
    
    updateDevotionalsList() {
        const container = document.getElementById('devotionals-list');
        if (!container) return;
        
        const devotionals = this.toolsData.devotionals || [];
        
        container.innerHTML = devotionals.map(devotional => `
            <tr>
                <td>${devotional.title}</td>
                <td>${devotional.category}</td>
                <td>${devotional.duration}</td>
                <td>${devotional.format}</td>
                <td>
                    <button class="btn-icon" onclick="adminToolsManager.editDevotional('${devotional.id}')" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="adminToolsManager.deleteDevotional('${devotional.id}')" title="Excluir">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }
    
    updateRecommendationsList() {
        const container = document.getElementById('recommendations-list');
        if (!container) return;
        
        const recommendations = this.toolsData.recommendations || [];
        
        container.innerHTML = recommendations.map(rec => `
            <tr>
                <td>${rec.name}</td>
                <td>${rec.type}</td>
                <td>${rec.category}</td>
                <td><a href="${rec.url}" target="_blank">${rec.url}</a></td>
                <td>
                    <button class="btn-icon" onclick="adminToolsManager.editRecommendation('${rec.id}')" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="adminToolsManager.deleteRecommendation('${rec.id}')" title="Excluir">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }
    
    updateReadingSystemsList() {
        const container = document.getElementById('reading-systems-list');
        if (!container) return;
        
        const systems = this.toolsData.daily_reading_systems || [];
        
        container.innerHTML = systems.map(system => `
            <tr>
                <td>${system.name}</td>
                <td>${system.origin}</td>
                <td>${system.description}</td>
                <td>
                    <button class="btn-icon" onclick="adminToolsManager.editReadingSystem('${system.id}')" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="adminToolsManager.deleteReadingSystem('${system.id}')" title="Excluir">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }
    
    updateLiturgicalEventsList() {
        const container = document.getElementById('liturgical-events-list');
        if (!container) return;
        
        const events = this.toolsData.liturgical_events || [];
        
        container.innerHTML = events.map(event => `
            <tr>
                <td>${event.date}</td>
                <td>${event.festival}</td>
                <td>${event.season}</td>
                <td>
                    <span class="color-indicator" style="background-color: ${this.getLiturgicalColorHex(event.liturgical_color)}"></span>
                    ${event.liturgical_color}
                </td>
                <td>
                    <button class="btn-icon" onclick="adminToolsManager.editLiturgicalEvent('${event.id}')" title="Editar">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon" onclick="adminToolsManager.deleteLiturgicalEvent('${event.id}')" title="Excluir">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `).join('');
    }
    
    // Bible Plan Modal Methods
    openBiblePlanModal(planId = null) {
        const modal = document.getElementById('bible-plan-modal');
        const form = document.getElementById('bible-plan-form');
        
        if (planId) {
            // Edit mode
            const plan = this.toolsData.bible_reading_plans?.find(p => p.id === planId);
            if (plan) {
                form.querySelector('[name="title"]').value = plan.title;
                form.querySelector('[name="duration"]').value = plan.duration;
                form.querySelector('[name="type"]').value = plan.type;
                form.querySelector('[name="difficulty"]').value = plan.difficulty || 'beginner';
                form.querySelector('[name="description"]').value = plan.description;
                form.querySelector('[name="features"]').value = plan.features?.join('\n') || '';
                form.querySelector('[name="active"]').checked = plan.active;
                form.dataset.editId = planId;
            }
        } else {
            // Create mode
            form.reset();
            delete form.dataset.editId;
        }
        
        modal.style.display = 'flex';
    }
    
    closeBiblePlanModal() {
        document.getElementById('bible-plan-modal').style.display = 'none';
    }
    
    async saveBiblePlan() {
        const form = document.getElementById('bible-plan-form');
        const formData = new FormData(form);
        const editId = form.dataset.editId;
        
        try {
            const planData = {
                title: formData.get('title'),
                duration: formData.get('duration'),
                type: formData.get('type'),
                difficulty: formData.get('difficulty'),
                description: formData.get('description'),
                features: formData.get('features').split('\n').filter(f => f.trim()),
                active: formData.get('active') === 'on',
                dateUpdated: serverTimestamp()
            };
            
            // Handle file upload
            const file = formData.get('file');
            if (file && file.size > 0) {
                const filePath = await this.uploadToolFile(file, 'bible_plans');
                planData.fileUrl = filePath;
            }
            
            if (editId) {
                // Update existing
                await updateDoc(doc(this.db, 'bible_reading_plans', editId), planData);
                this.showToolsSuccess('Plano atualizado com sucesso!');
            } else {
                // Create new
                planData.dateCreated = serverTimestamp();
                await addDoc(collection(this.db, 'bible_reading_plans'), planData);
                this.showToolsSuccess('Plano criado com sucesso!');
            }
            
            this.closeBiblePlanModal();
            this.loadAllToolsData();
        } catch (error) {
            console.error('Error saving Bible plan:', error);
            this.showToolsError('Erro ao salvar plano');
        }
    }
    
    async deleteBiblePlan(id) {
        if (confirm('Tem certeza que deseja excluir este plano?')) {
            try {
                await deleteDoc(doc(this.db, 'bible_reading_plans', id));
                this.showToolsSuccess('Plano excluído com sucesso!');
                this.loadAllToolsData();
            } catch (error) {
                console.error('Error deleting Bible plan:', error);
                this.showToolsError('Erro ao excluir plano');
            }
        }
    }
    
    editBiblePlan(id) {
        this.openBiblePlanModal(id);
    }
    
    // Utility methods
    async uploadToolFile(file, folder) {
        const fileName = `${Date.now()}_${file.name}`;
        const filePath = `${folder}/${fileName}`;
        const fileRef = ref(this.storage, filePath);
        
        await uploadBytes(fileRef, file);
        return await getDownloadURL(fileRef);
    }
    
    getLiturgicalColorHex(colorName) {
        const colors = {
            'Roxo': '#6B46C1',
            'Branco': '#F8FAFC',
            'Verde': '#059669',
            'Vermelho': '#DC2626',
            'Azul': '#1D4ED8'
        };
        return colors[colorName] || '#6B46C1';
    }
    
    showToolsSuccess(message) {
        this.showToolsNotification(message, 'success');
    }
    
    showToolsError(message) {
        this.showToolsNotification(message, 'error');
    }
    
    showToolsNotification(message, type) {
        // Reuse existing notification system
        if (window.adminDashboard) {
            if (type === 'success') {
                window.adminDashboard.showSuccess(message);
            } else {
                window.adminDashboard.showError(message);
            }
        }
    }
}

// Make AdminToolsManager available globally
window.adminToolsManager = null;

export { AdminToolsManager };