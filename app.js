/**
 * BiblioTech - Lógica Front-end e Integração Firebase v10+ (Modular)
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    onSnapshot,
    doc,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Configuração do Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDakvfwFxcN1Yc7t9HZm2w9p7OB_6jio-4",
    authDomain: "bibliotech-d91ac.firebaseapp.com",
    projectId: "bibliotech-d91ac",
    storageBucket: "bibliotech-d91ac.firebasestorage.app",
    messagingSenderId: "810626341266",
    appId: "1:810626341266:web:bad75a67485452471b094b"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const booksCollection = collection(db, "books");

// Elementos DOM
const bookForm = document.getElementById('book-form');
const bookIdInput = document.getElementById('book-id');
const titleInput = document.getElementById('title');
const authorInput = document.getElementById('author');
const yearInput = document.getElementById('year');
const statusSelect = document.getElementById('status');
const formTitle = document.getElementById('form-title');
const btnSave = document.getElementById('btn-save');
const btnCancel = document.getElementById('btn-cancel');
const searchInput = document.getElementById('search-input');
const booksList = document.getElementById('books-list');

let localBooksCache = [];

// Funções utilitárias
function sanitizeHTML(str) {
    const temp = document.createElement('div');
    temp.textContent = str || '';
    return temp.innerHTML;
}

function resetForm() {
    bookForm.reset();
    bookIdInput.value = '';
    formTitle.textContent = 'Cadastrar Novo Livro';
    btnSave.textContent = 'Salvar Livro';
    btnCancel.style.display = 'none';
}

function setButtonLoading(button, isLoading, defaultText) {
    if (isLoading) {
        button.disabled = true;
        button.textContent = 'Aguarde...';
    } else {
        button.disabled = false;
        button.textContent = defaultText;
    }
}

// Ouve as atualizações do Firestore em tempo real
onSnapshot(booksCollection, (snapshot) => {
    localBooksCache = snapshot.docs.map(docSnap => ({
        id: docSnap.id,
        ...docSnap.data()
    }));

    renderTable(localBooksCache);
}, (error) => {
    console.error("Erro ao sincronizar Firestore:", error);
    booksList.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--btn-danger-text);">Erro ao carregar acervo em tempo real.</td></tr>`;
});

// Renderização Dinâmica com Filtro Local
function renderTable(books) {
    booksList.innerHTML = '';

    const query = searchInput.value.toLowerCase().trim();
    const filteredBooks = books.filter(book => {
        const titleMatch = book.title?.toLowerCase().includes(query);
        const authorMatch = book.author?.toLowerCase().includes(query);
        return titleMatch || authorMatch;
    });

    if (filteredBooks.length === 0) {
        booksList.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">Nenhum livro encontrado.</td></tr>`;
        return;
    }

    const fragment = document.createDocumentFragment();

    filteredBooks.forEach((book) => {
        const tr = document.createElement('tr');
        const badgeClass = book.status === 'Disponível' ? 'badge-disponivel' : 'badge-emprestado';

        tr.innerHTML = `
            <td><strong>${sanitizeHTML(book.title)}</strong></td>
            <td>${sanitizeHTML(book.author)}</td>
            <td>${book.year || '-'}</td>
            <td><span class="badge ${badgeClass}">${sanitizeHTML(book.status)}</span></td>
            <td>
                <div class="td-actions">
                    <button class="btn btn-edit" data-id="${book.id}">Editar</button>
                    <button class="btn btn-delete" data-id="${book.id}">Excluir</button>
                </div>
            </td>
        `;

        fragment.appendChild(tr);
    });

    booksList.appendChild(fragment);
}

// Filtro instantâneo
searchInput.addEventListener('input', () => renderTable(localBooksCache));

// Salvar / Editar Livro
bookForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const bookId = bookIdInput.value;
    const defaultBtnText = bookId ? 'Atualizar Livro' : 'Salvar Livro';
    setButtonLoading(btnSave, true, defaultBtnText);

    const bookData = {
        title: titleInput.value.trim(),
        author: authorInput.value.trim(),
        year: parseInt(yearInput.value, 10),
        status: statusSelect.value
    };

    try {
        if (bookId) {
            const docRef = doc(db, "books", bookId);
            await updateDoc(docRef, bookData);
        } else {
            await addDoc(booksCollection, bookData);
        }
        resetForm();
    } catch (error) {
        console.error("Erro ao salvar documento:", error);
        alert("Falha ao salvar. Verifique sua conexão ou permissões no Firestore.");
    } finally {
        setButtonLoading(btnSave, false, defaultBtnText);
    }
});

// Ações de Editar / Excluir (Event Delegation)
booksList.addEventListener('click', async (e) => {
    const targetBtn = e.target;
    const bookId = targetBtn.getAttribute('data-id');

    if (!bookId) return;

    // Ação: Remover
    if (targetBtn.classList.contains('btn-delete')) {
        if (confirm("Tem certeza de que deseja remover este livro do acervo?")) {
            try {
                const docRef = doc(db, "books", bookId);
                await deleteDoc(docRef);
            } catch (error) {
                console.error("Erro ao excluir:", error);
                alert("Erro ao excluir livro.");
            }
        }
    }

    // Ação: Preparar para Editar
    if (targetBtn.classList.contains('btn-edit')) {
        const bookToEdit = localBooksCache.find(b => b.id === bookId);

        if (bookToEdit) {
            bookIdInput.value = bookToEdit.id;
            titleInput.value = bookToEdit.title;
            authorInput.value = bookToEdit.author;
            yearInput.value = bookToEdit.year;
            statusSelect.value = bookToEdit.status;

            formTitle.textContent = 'Editar Livro';
            btnSave.textContent = 'Atualizar Livro';
            btnCancel.style.display = 'inline-block';

            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }
});

btnCancel.addEventListener('click', resetForm);