// Liturgical Calendar Module
class LiturgicalCalendar {
    constructor() {
        /* @tweakable liturgical color mappings to CSS custom properties */
        this.liturgicalColors = {
            'Roxo': {
                primary: '#6B46C1',
                secondary: '#8B5CF6',
                accent: '#A78BFA'
            },
            'Branco': {
                primary: '#F8FAFC',
                secondary: '#E2E8F0',
                accent: '#CBD5E1'
            },
            'Verde': {
                primary: '#059669',
                secondary: '#10B981',
                accent: '#34D399'
            },
            'Vermelho': {
                primary: '#DC2626',
                secondary: '#EF4444',
                accent: '#F87171'
            },
            'Azul': {
                primary: '#1D4ED8',
                secondary: '#3B82F6',
                accent: '#60A5FA'
            }
        };

        /* @tweakable number of days to look ahead for finding current liturgical period */
        this.lookAheadDays = 7;

        this.liturgicalData = [];
        this.currentEvent = null;
        
        this.init();
    }

    init() {
        this.loadLiturgicalData();
        this.findCurrentEvent();
        this.updateSiteTheme();
        this.displayLiturgicalInfo();
    }

    async loadLiturgicalData() {
        try {
            // For now, using sample data - this will be replaced with Firebase data
            this.liturgicalData = [
                {
                    "year": "2024-2025",
                    "series": "C",
                    "events": [
                        {
                            "season": "ADVENT",
                            "date": "01/12/2024",
                            "festival": "Primeiro Domingo no Advento",
                            "first_reading": "Jer. 33:14-16",
                            "psalm": "Salmo 25:1-10",
                            "epistle": "1 Tess. 3:9-13",
                            "gospel": "Lucas 19:28-40 ou Lucas 21:25-36",
                            "liturgical_color": "Roxo"
                        },
                        {
                            "season": "ADVENT",
                            "date": "08/12/2024",
                            "festival": "Segundo Domingo no Advento",
                            "first_reading": "Mal. 3:1-4",
                            "psalm": "Salmo 126",
                            "epistle": "Fil. 1:3-11",
                            "gospel": "Lucas 3:1-6",
                            "liturgical_color": "Roxo"
                        }
                    ]
                }
            ];
        } catch (error) {
            console.error('Error loading liturgical data:', error);
        }
    }

    findCurrentEvent() {
        const today = new Date();
        let closestEvent = null;
        let minDiff = Infinity;

        for (const yearData of this.liturgicalData) {
            for (const event of yearData.events) {
                const eventDate = this.parseDate(event.date);
                const diffDays = Math.abs((eventDate - today) / (1000 * 60 * 60 * 24));

                if (diffDays <= this.lookAheadDays && diffDays < minDiff) {
                    minDiff = diffDays;
                    closestEvent = { ...event, series: yearData.series };
                }
            }
        }

        this.currentEvent = closestEvent;
    }

    parseDate(dateString) {
        const [day, month, year] = dateString.split('/');
        return new Date(year, month - 1, day);
    }

    updateSiteTheme() {
        if (!this.currentEvent) return;

        const color = this.currentEvent.liturgical_color;
        const colorScheme = this.liturgicalColors[color];

        if (colorScheme) {
            document.documentElement.style.setProperty('--primary-color', colorScheme.primary);
            document.documentElement.style.setProperty('--secondary-color', colorScheme.secondary);
            document.documentElement.style.setProperty('--accent-color', colorScheme.accent);
        }
    }

    displayLiturgicalInfo() {
        this.updateHeroSection();
        this.createLiturgicalPanel();
        this.updateReadingsSection();
    }

    updateHeroSection() {
        if (!this.currentEvent) return;

        const heroSection = document.querySelector('.hero');
        if (heroSection) {
            const seasonText = document.createElement('div');
            seasonText.className = 'liturgical-season-banner';
            seasonText.innerHTML = `
                <div class="season-info">
                    <span class="season-name">${this.currentEvent.season}</span>
                    <span class="liturgical-color" style="background-color: ${this.liturgicalColors[this.currentEvent.liturgical_color]?.primary || '#666'}"></span>
                </div>
            `;
            
            heroSection.insertBefore(seasonText, heroSection.firstChild);
        }
    }

    createLiturgicalPanel() {
        if (!this.currentEvent) return;

        const liturgicalPanel = document.createElement('section');
        liturgicalPanel.className = 'liturgical-panel';
        liturgicalPanel.innerHTML = `
            <div class="container">
                <div class="liturgical-content">
                    <div class="liturgical-header">
                        <h2>${this.currentEvent.festival}</h2>
                        <div class="liturgical-meta">
                            <span class="liturgical-date">${this.currentEvent.date}</span>
                            <span class="liturgical-series">Série ${this.currentEvent.series}</span>
                            <span class="liturgical-season">${this.currentEvent.season}</span>
                        </div>
                    </div>
                    
                    <div class="readings-grid">
                        <div class="reading-card">
                            <h4><i class="fas fa-scroll"></i> Primeira Leitura</h4>
                            <p>${this.currentEvent.first_reading}</p>
                        </div>
                        
                        <div class="reading-card">
                            <h4><i class="fas fa-music"></i> Salmo</h4>
                            <p>${this.currentEvent.psalm}</p>
                        </div>
                        
                        <div class="reading-card">
                            <h4><i class="fas fa-envelope"></i> Epístola</h4>
                            <p>${this.currentEvent.epistle}</p>
                        </div>
                        
                        <div class="reading-card featured">
                            <h4><i class="fas fa-cross"></i> Evangelho</h4>
                            <p>${this.currentEvent.gospel}</p>
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Insert after hero section
        const heroSection = document.querySelector('.hero');
        if (heroSection && heroSection.nextElementSibling) {
            heroSection.parentNode.insertBefore(liturgicalPanel, heroSection.nextElementSibling);
        }
    }

    updateReadingsSection() {
        if (!this.currentEvent) return;

        // Update any existing readings displays
        const readingsElements = document.querySelectorAll('.current-readings');
        readingsElements.forEach(element => {
            element.innerHTML = `
                <h3>Leituras de ${this.currentEvent.festival}</h3>
                <ul>
                    <li><strong>Primeira Leitura:</strong> ${this.currentEvent.first_reading}</li>
                    <li><strong>Salmo:</strong> ${this.currentEvent.psalm}</li>
                    <li><strong>Epístola:</strong> ${this.currentEvent.epistle}</li>
                    <li><strong>Evangelho:</strong> ${this.currentEvent.gospel}</li>
                </ul>
            `;
        });
    }

    /* @tweakable method to manually set liturgical data from external source */
    setLiturgicalData(data) {
        this.liturgicalData = data;
        this.findCurrentEvent();
        this.updateSiteTheme();
        this.displayLiturgicalInfo();
    }

    getCurrentEvent() {
        return this.currentEvent;
    }

    getLiturgicalColor() {
        return this.currentEvent?.liturgical_color || 'Branco';
    }
}

export { LiturgicalCalendar };