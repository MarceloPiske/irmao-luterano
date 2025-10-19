import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import { helperUtils } from '../shared/helper-utils.js';

// Global variables for this module
let db;
let storage;

// Initialize dashboard
function initDashboard(firestoreDb, firestoreStorage) {
    db = firestoreDb;
    storage = firestoreStorage;
    
    // Load initial data
    loadLatestContent();
}

// Load latest content for homepage
async function loadLatestContent() {
    try {
        // Load latest studies
        const studiesQuery = query(
            collection(db, "estudos"), 
            orderBy("dateCreated", "desc"), 
            limit(3)
        );
        const studiesSnapshot = await getDocs(studiesQuery);
        
        // Clear skeletons
        document.getElementById('latest-studies').innerHTML = '';
        
        // Populate latest studies
        studiesSnapshot.forEach((doc) => {
            const study = doc.data();
            const studyCard = document.createElement('div');
            studyCard.className = 'content-card';
            studyCard.innerHTML = `
                <h4>${study.title}</h4>
                <p>${study.excerpt}</p>
                <a href="#" class="read-more" data-id="${doc.id}" data-type="estudo">Ler mais</a>
            `;
            document.getElementById('latest-studies').appendChild(studyCard);
        });
        
        // Load book of the week
        const bookQuery = query(
            collection(db, "leituras"),
            where("featured", "==", true),
            limit(1)
        );
        const bookSnapshot = await getDocs(bookQuery);
        
        // Clear skeleton
        document.getElementById('book-of-week').innerHTML = '';
        
        if (!bookSnapshot.empty) {
            const book = bookSnapshot.docs[0].data();
            const bookCard = document.createElement('div');
            bookCard.className = 'book-highlight-content';
            bookCard.innerHTML = `
                <div class="book-cover" style="background-image: url('${book.coverUrl}')"></div>
                <h4>${book.title}</h4>
                <p class="book-author">${book.author}</p>
                <p>${book.excerpt}</p>
                <a href="#" class="read-more" data-id="${bookSnapshot.docs[0].id}" data-type="livro">Ver detalhes</a>
            `;
            document.getElementById('book-of-week').appendChild(bookCard);
        }
        
        // Load latest acervo item
        const acervoQuery = query(
            collection(db, "acervo"),
            orderBy("dateAdded", "desc"),
            limit(1)
        );
        const acervoSnapshot = await getDocs(acervoQuery);
        
        // Clear skeleton
        document.getElementById('latest-acervo').innerHTML = '';
        
        if (!acervoSnapshot.empty) {
            const acervo = acervoSnapshot.docs[0].data();
            const acervoCard = document.createElement('div');
            acervoCard.className = 'acervo-highlight-content';
            acervoCard.innerHTML = `
                <div class="acervo-type">
                    <i class="fas ${helperUtils.getFileIcon(acervo.fileType)}"></i>
                    <span>${helperUtils.getFileTypeName(acervo.fileType)}</span>
                </div>
                <h4>${acervo.title}</h4>
                <p class="acervo-author">${acervo.author}</p>
                <p>${acervo.description}</p>
                <a href="#" class="acervo-download" data-id="${acervoSnapshot.docs[0].id}">
                    <i class="fas fa-download"></i> Baixar
                </a>
            `;
            document.getElementById('latest-acervo').appendChild(acervoCard);
        }
    } catch (error) {
        console.error("Error loading latest content:", error);
    }
}

export { initDashboard, loadLatestContent };