// Import Firebase modules
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, getDoc, query, where, orderBy, limit, startAfter, addDoc } from 'firebase/firestore';
import { getStorage, ref, getDownloadURL } from 'firebase/storage';
import { getAuth, signInAnonymously } from 'firebase/auth';

// Import application modules
import { FirebaseConfig } from './modules/firebase/firebase-config.js';
import { initDashboard, loadLatestContent } from './modules/dashboard/dashboard.js';
import { initEstudosSection, loadEstudos } from './modules/studies/studies.js';
import { initLeiturasSection, loadLeituras } from './modules/books/books.js';
import { initAcervoSection, loadAcervo, downloadAcervoItem } from './modules/library/library.js';
import { initFAQSection } from './modules/faq/faq.js';
import { initContactForm } from './modules/contact/contact.js';
import { modalService } from './modules/shared/modal-service.js';
import { helperUtils } from './modules/shared/helper-utils.js';
import { LiturgicalCalendar } from './modules/liturgical/liturgical.js';
import { ChristianTools } from './modules/tools/tools.js';

// Global variables
/* @tweakable number of items to show per page */
const ITEMS_PER_PAGE = 6;

/* @tweakable animation speed for transitions (ms) */
const ANIMATION_SPEED = 300;

// Initialize liturgical calendar
let liturgicalCalendar;

// Initialize Firebase
const app = initializeApp(FirebaseConfig);
const db = getFirestore(app);
const storage = getStorage(app);
const auth = getAuth(app);

// DOM elements
const menuToggle = document.getElementById('menu-toggle');
const mainMenu = document.getElementById('main-menu');
const currentYearElement = document.getElementById('current-year');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on admin page - if so, don't initialize main app
    if (window.location.pathname.includes('/admin')) {
        return;
    }
    
    // Set current year in footer
    currentYearElement.textContent = new Date().getFullYear();
    
    // Initialize auth
    initAuth();
    
    // Initialize liturgical calendar
    liturgicalCalendar = new LiturgicalCalendar();
    
    // Initialize modules
    initDashboard(db, storage);
    initEstudosSection(db, ITEMS_PER_PAGE);
    initLeiturasSection(db);
    initAcervoSection(db, storage, ITEMS_PER_PAGE);
    initFAQSection(db);
    initContactForm(db);
    
    // Initialize Christian tools
    const christianTools = new ChristianTools(db);
    window.christianTools = christianTools;
    
    // Initialize modal service
    modalService.init();
    
    // Initialize event listeners
    initEventListeners();
});

// Initialize authentication
function initAuth() {
    signInAnonymously(auth)
        .catch((error) => {
            console.error("Error signing in anonymously:", error);
        });
}

// Initialize event listeners
function initEventListeners() {
    // Mobile menu toggle
    menuToggle.addEventListener('click', function() {
        mainMenu.classList.toggle('active');
    });
    
    // Close menu when clicking outside
    document.addEventListener('click', function(event) {
        if (mainMenu.classList.contains('active') && 
            !event.target.closest('#main-menu') && 
            !event.target.closest('#menu-toggle')) {
            mainMenu.classList.remove('active');
        }
    });
    
    // Smooth scrolling for navigation
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            if (this.getAttribute('href') !== '#') {
                e.preventDefault();
                
                // Close mobile menu if open
                if (mainMenu.classList.contains('active')) {
                    mainMenu.classList.remove('active');
                }
                
                const targetId = this.getAttribute('href');
                const targetElement = document.querySelector(targetId);
                
                if (targetElement) {
                    window.scrollTo({
                        top: targetElement.offsetTop - 80,
                        behavior: 'smooth'
                    });
                    
                    // Update active state in menu
                    document.querySelectorAll('nav a').forEach(a => a.classList.remove('active'));
                    this.classList.add('active');
                }
            }
        });
    });
    
    // Global event delegation for dynamic content
    document.addEventListener('click', function(event) {
        // Read more links
        if (event.target.classList.contains('read-more')) {
            event.preventDefault();
            const id = event.target.dataset.id;
            const type = event.target.dataset.type;
            modalService.openContentModal(id, type, db);
        }
        
        // Acervo download links
        if (event.target.closest('.acervo-download')) {
            event.preventDefault();
            const downloadLink = event.target.closest('.acervo-download');
            const id = downloadLink.dataset.id;
            downloadAcervoItem(id, db, storage);
        }
    });
}

// Export global variables and functions for module use
export {
    db,
    storage,
    ITEMS_PER_PAGE,
    ANIMATION_SPEED,
    liturgicalCalendar
};