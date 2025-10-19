// Christian Life Tools Module
import { collection, getDocs, doc, getDoc, query, where, orderBy } from 'firebase/firestore';
import { modalService } from '../shared/modal-service.js';

class ChristianTools {
    constructor(db) {
        this.db = db;
        
        /* @tweakable enable/disable specific tools */
        this.enabledTools = {
            bibleReading: true,
            devotionals: true,
            liturgicalCalendar: true,
            dailyReadings: true,
            recommendations: true
        };
        
        /* @tweakable Bible reading plan types available */
        this.bibleReadingPlans = {
            'chronological': 'Cronológico',
            'mcheyne': 'M\'Cheyne',
            'sequential': 'Sequencial',
            'thematic': 'Temático'
        };
        
        /* @tweakable devotional categories */
        this.devotionalCategories = {
            'morning': 'Manhã',
            'evening': 'Noite',
            'family': 'Família',
            'youth': 'Jovens',
            'children': 'Crianças'
        };
        
        /* @tweakable recommendation types */
        this.recommendationTypes = {
            'channels': 'Canais YouTube',
            'podcasts': 'Podcasts',
            'churches': 'Igrejas Locais',
            'websites': 'Sites',
            'apps': 'Aplicativos'
        };
        
        this.initTools();
    }
    
    initTools() {
        this.initToolButtons();
        this.loadToolsData();
    }
    
    initToolButtons() {
        // Bible Reading Plan
        const btnPlanoLeitura = document.getElementById('btn-plano-leitura');
        if (btnPlanoLeitura && this.enabledTools.bibleReading) {
            btnPlanoLeitura.addEventListener('click', (e) => {
                e.preventDefault();
                this.openBibleReadingModal();
            });
        }
        
        // Devotionals
        const btnDevocionarios = document.getElementById('btn-devocionarios');
        if (btnDevocionarios && this.enabledTools.devotionals) {
            btnDevocionarios.addEventListener('click', (e) => {
                e.preventDefault();
                this.openDevocionalsModal();
            });
        }
        
        // Liturgical Calendar
        const btnCalendario = document.getElementById('btn-calendario');
        if (btnCalendario && this.enabledTools.liturgicalCalendar) {
            btnCalendario.addEventListener('click', (e) => {
                e.preventDefault();
                this.openLiturgicalCalendarModal();
            });
        }
        
        // Daily Readings
        const btnLeiturasD = document.getElementById('btn-leituras-diarias');
        if (btnLeiturasD && this.enabledTools.dailyReadings) {
            btnLeiturasD.addEventListener('click', (e) => {
                e.preventDefault();
                this.openDailyReadingsModal();
            });
        }
        
        // Recommendations
        const btnRecomendacoes = document.getElementById('btn-recomendacoes');
        if (btnRecomendacoes && this.enabledTools.recommendations) {
            btnRecomendacoes.addEventListener('click', (e) => {
                e.preventDefault();
                this.openRecommendationsModal();
            });
        }
    }
    
    async loadToolsData() {
        try {
            // Pre-load essential data for faster modal opening
            this.bibleReadingData = await this.loadBibleReadingPlans();
            this.devotionalsData = await this.loadDevotionals();
            this.recommendationsData = await this.loadRecommendations();
        } catch (error) {
            console.error('Error loading tools data:', error);
        }
    }
    
    async openBibleReadingModal() {
        const plans = this.bibleReadingData || await this.loadBibleReadingPlans();
        
        modalService.modalContent.innerHTML = `
            <div class="tools-modal bible-reading-modal">
                <h2><i class="fas fa-book-reader"></i> Planos de Leitura Bíblica</h2>
                <p class="modal-description">Escolha um plano para ler a Bíblia de forma sistemática e edificante.</p>
                
                <div class="bible-plans-grid">
                    ${plans.map(plan => `
                        <div class="bible-plan-card" data-plan-id="${plan.id}">
                            <div class="plan-header">
                                <h3>${plan.title}</h3>
                                <span class="plan-duration">${plan.duration}</span>
                            </div>
                            <p class="plan-description">${plan.description}</p>
                            <div class="plan-features">
                                ${plan.features.map(feature => `<span class="feature-tag">${feature}</span>`).join('')}
                            </div>
                            <div class="plan-actions">
                                <button class="btn btn-primary btn-sm" onclick="christianTools.viewPlan('${plan.id}')">
                                    <i class="fas fa-eye"></i> Ver Plano
                                </button>
                                <button class="btn btn-secondary btn-sm" onclick="christianTools.downloadPlan('${plan.id}')">
                                    <i class="fas fa-download"></i> Download PDF
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <div class="modal-footer">
                    <div class="reading-tips">
                        <h4><i class="fas fa-lightbulb"></i> Dicas para Leitura Bíblica</h4>
                        <ul>
                            <li>Estabeleça um horário fixo diário</li>
                            <li>Ore antes de ler pedindo compreensão</li>
                            <li>Use um caderno para anotações</li>
                            <li>Não desanime se perder alguns dias</li>
                        </ul>
                    </div>
                </div>
            </div>
        `;
        
        modalService.modalContainer.classList.add('active');
    }
    
    async openDevocionalsModal() {
        const devotionals = this.devotionalsData || await this.loadDevotionals();
        
        modalService.modalContent.innerHTML = `
            <div class="tools-modal devotionals-modal">
                <h2><i class="fas fa-pray"></i> Devocionários Luteranos</h2>
                <p class="modal-description">Recursos para momentos de oração e meditação na Palavra.</p>
                
                <div class="devotionals-tabs">
                    ${Object.entries(this.devotionalCategories).map(([key, name], index) => `
                        <button class="devotional-tab ${index === 0 ? 'active' : ''}" data-category="${key}">
                            ${name}
                        </button>
                    `).join('')}
                </div>
                
                <div class="devotionals-content">
                    ${Object.entries(this.devotionalCategories).map(([key, name], index) => `
                        <div class="devotional-category ${index === 0 ? 'active' : ''}" data-category="${key}">
                            <div class="devotionals-grid">
                                ${devotionals.filter(d => d.category === key).map(devotional => `
                                    <div class="devotional-card">
                                        <div class="devotional-icon">
                                            <i class="fas ${this.getDevotionalIcon(devotional.category)}"></i>
                                        </div>
                                        <h4>${devotional.title}</h4>
                                        <p>${devotional.description}</p>
                                        <div class="devotional-meta">
                                            <span class="devotional-duration">${devotional.duration}</span>
                                            <span class="devotional-format">${devotional.format}</span>
                                        </div>
                                        <div class="devotional-actions">
                                            <button class="btn btn-primary btn-sm" onclick="christianTools.openDevotional('${devotional.id}')">
                                                <i class="fas fa-book-open"></i> Ler
                                            </button>
                                            ${devotional.downloadUrl ? `
                                                <button class="btn btn-secondary btn-sm" onclick="christianTools.downloadDevotional('${devotional.id}')">
                                                    <i class="fas fa-download"></i> PDF
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <div class="modal-footer">
                    <div class="reading-tips">
                        <h4><i class="fas fa-lightbulb"></i> Como Usar os Devocionários</h4>
                        <ul>
                            <li>Escolha um devocional que combine com seu estilo de oração</li>
                            <li>Use-os em momentos específicos do dia para reflexão</li>
                            <li>Compartilhe com a família ou em grupos de estudo</li>
                        </ul>
                    </div>
                </div>
            </div>
        `;
        
        // Add tab functionality
        this.initDevotionalTabs();
        modalService.modalContainer.classList.add('active');
    }
    
    initDevotionalTabs() {
        document.querySelectorAll('.devotional-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const category = tab.dataset.category;
                
                // Update active tab
                document.querySelectorAll('.devotional-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                // Update active content
                document.querySelectorAll('.devotional-category').forEach(content => {
                    content.classList.remove('active');
                });
                document.querySelector(`[data-category="${category}"]`).classList.add('active');
            });
        });
    }
    
    async openLiturgicalCalendarModal() {
        const currentEvent = window.liturgicalCalendar?.getCurrentEvent();
        
        modalService.modalContent.innerHTML = `
            <div class="tools-modal liturgical-modal">
                <h2><i class="fas fa-calendar-alt"></i> Calendário Litúrgico</h2>
                <p class="modal-description">Acompanhe o ano litúrgico da Igreja Luterana (IELB).</p>
                
                ${currentEvent ? `
                    <div class="current-liturgical-info">
                        <div class="liturgical-header">
                            <h3>${currentEvent.festival}</h3>
                            <div class="liturgical-meta">
                                <span class="liturgical-color" style="background-color: ${this.getLiturgicalColorHex(currentEvent.liturgical_color)}"></span>
                                <span class="liturgical-season">${currentEvent.season}</span>
                                <span class="liturgical-date">${currentEvent.date}</span>
                            </div>
                        </div>
                        
                        <div class="liturgical-readings">
                            <div class="reading-item">
                                <h4><i class="fas fa-scroll"></i> Primeira Leitura</h4>
                                <p>${currentEvent.first_reading}</p>
                            </div>
                            <div class="reading-item">
                                <h4><i class="fas fa-music"></i> Salmo</h4>
                                <p>${currentEvent.psalm}</p>
                            </div>
                            <div class="reading-item">
                                <h4><i class="fas fa-envelope"></i> Epístola</h4>
                                <p>${currentEvent.epistle}</p>
                            </div>
                            <div class="reading-item featured">
                                <h4><i class="fas fa-cross"></i> Evangelho</h4>
                                <p>${currentEvent.gospel}</p>
                            </div>
                        </div>
                    </div>
                ` : '<p>Carregando informações litúrgicas...</p>'}
                
                <div class="liturgical-tools">
                    <div class="tool-grid">
                        <button class="tool-btn" onclick="christianTools.viewFullCalendar()">
                            <i class="fas fa-calendar"></i>
                            <span>Calendário Completo</span>
                        </button>
                        <button class="tool-btn" onclick="christianTools.downloadLiturgicalPDF()">
                            <i class="fas fa-file-pdf"></i>
                            <span>Download PDF</span>
                        </button>
                        <button class="tool-btn" onclick="christianTools.exportToCalendar()">
                            <i class="fas fa-calendar-plus"></i>
                            <span>Exportar ICS</span>
                        </button>
                        <button class="tool-btn" onclick="christianTools.liturgicalColors()">
                            <i class="fas fa-palette"></i>
                            <span>Cores Litúrgicas</span>
                        </button>
                    </div>
                </div>
                
                <div class="liturgical-info">
                    <h4><i class="fas fa-info-circle"></i> Sobre o Calendário Litúrgico</h4>
                    <p>O calendário litúrgico organiza o ano cristão em estações que nos ajudam a meditar sistematicamente sobre a obra salvadora de Cristo. Cada cor possui significado teológico específico.</p>
                </div>
            </div>
        `;
        
        modalService.modalContainer.classList.add('active');
    }
    
    async openDailyReadingsModal() {
        const today = new Date();
        const readingSystems = await this.loadDailyReadingSystems();
        
        modalService.modalContent.innerHTML = `
            <div class="tools-modal daily-readings-modal">
                <h2><i class="fas fa-table"></i> Leituras Diárias</h2>
                <p class="modal-description">Sistemas organizados de leitura bíblica para cada dia do ano.</p>
                
                <div class="reading-systems">
                    ${readingSystems.map(system => `
                        <div class="reading-system-card">
                            <div class="system-header">
                                <h3>${system.name}</h3>
                                <span class="system-origin">${system.origin}</span>
                            </div>
                            <p class="system-description">${system.description}</p>
                            
                            <div class="today-reading">
                                <h4><i class="fas fa-calendar-day"></i> Hoje (${this.formatDate(today)})</h4>
                                <div class="reading-texts">
                                    ${system.todayReadings.map(reading => `
                                        <div class="reading-text">
                                            <span class="reading-type">${reading.type}:</span>
                                            <span class="reading-reference">${reading.reference}</span>
                                        </div>
                                    `).join('')}
                                </div>
                            </div>
                            
                            <div class="system-actions">
                                <button class="btn btn-primary btn-sm" onclick="christianTools.viewReadingSystem('${system.id}')">
                                    <i class="fas fa-eye"></i> Ver Sistema
                                </button>
                                <button class="btn btn-secondary btn-sm" onclick="christianTools.downloadReadingTable('${system.id}')">
                                    <i class="fas fa-download"></i> Download
                                </button>
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <div class="reading-tips">
                    <h4><i class="fas fa-lightbulb"></i> Como Usar as Leituras Diárias</h4>
                    <div class="tips-grid">
                        <div class="tip-item">
                            <i class="fas fa-clock"></i>
                            <p>Estabeleça horários fixos para as leituras</p>
                        </div>
                        <div class="tip-item">
                            <i class="fas fa-bookmark"></i>
                            <p>Marque as leituras já concluídas</p>
                        </div>
                        <div class="tip-item">
                            <i class="fas fa-family"></i>
                            <p>Inclua a família nas leituras</p>
                        </div>
                        <div class="tip-item">
                            <i class="fas fa-pray"></i>
                            <p>Sempre ore antes e depois de ler</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        modalService.modalContainer.classList.add('active');
    }
    
    async openRecommendationsModal() {
        const recommendations = this.recommendationsData || await this.loadRecommendations();
        
        modalService.modalContent.innerHTML = `
            <div class="tools-modal recommendations-modal">
                <h2><i class="fas fa-podcast"></i> Recomendações Confessionais</h2>
                <p class="modal-description">Canais, podcasts, igrejas e recursos digitais confiáveis.</p>
                
                <div class="recommendations-tabs">
                    ${Object.entries(this.recommendationTypes).map(([key, name], index) => `
                        <button class="recommendation-tab ${index === 0 ? 'active' : ''}" data-type="${key}">
                            <i class="fas ${this.getRecommendationIcon(key)}"></i>
                            ${name}
                        </button>
                    `).join('')}
                </div>
                
                <div class="recommendations-content">
                    ${Object.entries(this.recommendationTypes).map(([key, name], index) => `
                        <div class="recommendation-type ${index === 0 ? 'active' : ''}" data-type="${key}">
                            <div class="recommendations-grid">
                                ${recommendations.filter(r => r.type === key).map(item => `
                                    <div class="recommendation-card">
                                        <div class="rec-header">
                                            <img src="${item.imageUrl || '/logo_luther_rose.png'}" alt="${item.name}" class="rec-avatar">
                                            <div class="rec-info">
                                                <h4>${item.name}</h4>
                                                <p class="rec-category">${item.category}</p>
                                            </div>
                                        </div>
                                        <p class="rec-description">${item.description}</p>
                                        <div class="rec-details">
                                            ${item.language ? `<span class="rec-language">${item.language}</span>` : ''}
                                            ${item.frequency ? `<span class="rec-frequency">${item.frequency}</span>` : ''}
                                            ${item.location ? `<span class="rec-location">${item.location}</span>` : ''}
                                        </div>
                                        <div class="rec-actions">
                                            <a href="${item.url}" target="_blank" class="btn btn-primary btn-sm">
                                                <i class="fas fa-external-link-alt"></i> Visitar
                                            </a>
                                            ${item.contact ? `
                                                <button class="btn btn-secondary btn-sm" onclick="christianTools.showContact('${item.id}')">
                                                    <i class="fas fa-info-circle"></i> Info
                                                </button>
                                            ` : ''}
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <div class="disclaimer">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>As recomendações são baseadas em critérios confessionais luteranos. Sempre compare com as Escrituras e Confissões.</p>
                </div>
            </div>
        `;
        
        this.initRecommendationTabs();
        modalService.modalContainer.classList.add('active');
    }
    
    // Helper methods
    initRecommendationTabs() {
        document.querySelectorAll('.recommendation-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const type = tab.dataset.type;
                
                // Update active tab
                document.querySelectorAll('.recommendation-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                // Update active content
                document.querySelectorAll('.recommendation-type').forEach(content => {
                    content.classList.remove('active');
                });
                document.querySelector(`[data-type="${type}"]`).classList.add('active');
            });
        });
    }
    
    getDevotionalIcon(category) {
        const icons = {
            'morning': 'fa-sun',
            'evening': 'fa-moon',
            'family': 'fa-home',
            'youth': 'fa-user-friends',
            'children': 'fa-child'
        };
        return icons[category] || 'fa-book';
    }
    
    getRecommendationIcon(type) {
        const icons = {
            'channels': 'fa-youtube',
            'podcasts': 'fa-podcast',
            'churches': 'fa-church',
            'websites': 'fa-globe',
            'apps': 'fa-mobile-alt'
        };
        return icons[type] || 'fa-link';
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
    
    formatDate(date) {
        return new Intl.DateTimeFormat('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(date);
    }
    
    // Data loading methods
    async loadBibleReadingPlans() {
        try {
            const snapshot = await getDocs(collection(this.db, 'bible_reading_plans'));
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error loading Bible reading plans:', error);
            return this.getDefaultBiblePlans();
        }
    }
    
    async loadDevotionals() {
        try {
            const snapshot = await getDocs(
                query(collection(this.db, 'devotionals'), orderBy('order'))
            );
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error loading devotionals:', error);
            return this.getDefaultDevotionals();
        }
    }
    
    async loadRecommendations() {
        try {
            const snapshot = await getDocs(
                query(collection(this.db, 'recommendations'), orderBy('name'))
            );
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error loading recommendations:', error);
            return this.getDefaultRecommendations();
        }
    }
    
    async loadDailyReadingSystems() {
        try {
            const snapshot = await getDocs(collection(this.db, 'daily_reading_systems'));
            return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (error) {
            console.error('Error loading daily reading systems:', error);
            return this.getDefaultReadingSystems();
        }
    }
    
    // Default data methods (fallbacks)
    getDefaultBiblePlans() {
        return [
            {
                id: 'chronological',
                title: 'Plano Cronológico',
                duration: '1 ano',
                description: 'Leia a Bíblia na ordem histórica dos eventos.',
                features: ['Ordem histórica', 'Contexto claro', 'Facilita compreensão']
            },
            {
                id: 'mcheyne',
                title: 'Plano M\'Cheyne',
                duration: '1 ano',
                description: 'Sistema clássico com 4 capítulos por dia.',
                features: ['Método tradicional', 'AT e NT diários', 'Salmos e Provérbios']
            }
        ];
    }
    
    getDefaultDevotionals() {
        return [
            {
                id: 'morning-luther',
                title: 'Orações Matinais de Lutero',
                category: 'morning',
                description: 'Devocionais baseados nas orações de Martinho Lutero.',
                duration: '5-10 min',
                format: 'Texto'
            }
        ];
    }
    
    getDefaultRecommendations() {
        return [
            {
                id: 'ielb-oficial',
                name: 'IELB Oficial',
                type: 'channels',
                category: 'Igreja Oficial',
                description: 'Canal oficial da Igreja Evangélica Luterana do Brasil.',
                url: 'https://youtube.com/@ielboficial',
                language: 'Português'
            }
        ];
    }
    
    getDefaultReadingSystems() {
        const today = new Date();
        return [
            {
                id: 'ielb-system',
                name: 'Sistema IELB',
                origin: 'Igreja Evangélica Luterana do Brasil',
                description: 'Leituras diárias seguindo o calendário litúrgico luterano.',
                todayReadings: [
                    { type: 'AT', reference: 'Salmo 23' },
                    { type: 'NT', reference: 'João 3:16-21' }
                ]
            }
        ];
    }
}

// Make ChristianTools available globally for modal callbacks
window.christianTools = null;

export { ChristianTools };