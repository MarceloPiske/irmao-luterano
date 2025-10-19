import { collection, query, orderBy, getDocs } from 'firebase/firestore';

// Global variables for this module
let db;

// Initialize FAQ section
async function initFAQSection(firestoreDb) {
    db = firestoreDb;
    
    try {
        const faqQuery = query(
            collection(db, "faq"),
            orderBy("order")
        );
        
        const faqSnapshot = await getDocs(faqQuery);
        
        // Clear skeletons
        document.getElementById('faq-accordion').innerHTML = '';
        
        if (faqSnapshot.empty) {
            const noResults = document.createElement('div');
            noResults.className = 'no-results';
            noResults.innerHTML = '<p>Nenhuma pergunta frequente encontrada.</p>';
            document.getElementById('faq-accordion').appendChild(noResults);
            return;
        }
        
        faqSnapshot.forEach((doc) => {
            const faq = doc.data();
            const faqItem = document.createElement('div');
            faqItem.className = 'faq-item';
            faqItem.innerHTML = `
                <div class="faq-question">
                    <h3>${faq.question}</h3>
                    <i class="fas fa-chevron-down"></i>
                </div>
                <div class="faq-answer">
                    <p>${faq.answer}</p>
                </div>
            `;
            document.getElementById('faq-accordion').appendChild(faqItem);
            
            // Add event listener to toggle answer
            const questionElement = faqItem.querySelector('.faq-question');
            questionElement.addEventListener('click', function() {
                faqItem.classList.toggle('active');
            });
        });
    } catch (error) {
        console.error("Error loading FAQ:", error);
    }
}

export { initFAQSection };