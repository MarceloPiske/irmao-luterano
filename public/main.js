import { initializeAuth } from './core/auth.js';
import { getLiturgicalDataForToday } from './core/liturgia.js';

// Mobile menu toggle
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

if (menuToggle) {
    menuToggle.addEventListener('click', () => {
        navLinks.classList.toggle('active');
    });
}

// Apply Liturgical Theme
// Apply Liturgical Theme
document.addEventListener('DOMContentLoaded', async () => {
    // Chama a NOVA função assíncrona do liturgia.js
    const { theme } = await getLiturgicalDataForToday();

    document.body.classList.add(theme.cssClass);

    const seasonDisplay = document.getElementById('current-season');
    if (seasonDisplay) {
        seasonDisplay.textContent = theme.name;
        seasonDisplay.style.color = theme.color;
    }
});

// Initialize authentication
initializeAuth();