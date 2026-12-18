'use strict';

const byId = id => document.getElementById(id);
const btnShowAdd = byId('btn-show-add');
const btnShowList = byId('btn-show-list');
const btnDeleteAll = byId('btn-delete-all');
const addSection = byId('add-section');
const listSection = byId('list-section');
const inputAuthor = byId('input-author');
const inputQuote = byId('input-quote');
const listContainer = byId('my-list');
const message = byId('message');

let allQuotes = [];
let snapshot;

function notify(text, error = false) {
    message.classList.toggle('error', error);
    message.textContent = text;
}

// Keep the original key and quote shape. Never replace an unreadable collection.
function readQuotes() {
    try {
        const raw = localStorage.getItem('quotes');
        const entries = raw === null ? [] : JSON.parse(raw);
        if (!Array.isArray(entries) || !entries.every(q =>
            q && typeof q.text === 'string' && typeof q.author === 'string')) {
            throw new Error('Unrecognized data');
        }
        snapshot = raw;
        allQuotes = entries;
        return true;
    } catch {
        notify('Cannot read saved quotes. Check browser storage. Existing data is unchanged.', true);
        return false;
    }
}

function commit(next, success) {
    try {
        if (localStorage.getItem('quotes') !== snapshot) {
            if (readQuotes()) {
                renderList();
                notify('The list changed in another tab. Review the updated list and try again.', true);
            }
            return false;
        }
        const raw = JSON.stringify(next);
        localStorage.setItem('quotes', raw);
        snapshot = raw;
        allQuotes = next;
        notify(success);
        return true;
    } catch {
        notify('Changes could not be saved. Check available storage and try again.', true);
        return false;
    }
}

function showList(visible) {
    if (visible) {
        if (!readQuotes()) return;
        renderList();
    }
    notify('');
    addSection.hidden = visible;
    listSection.hidden = !visible;
    btnShowAdd.setAttribute('aria-pressed', String(!visible));
    btnShowList.setAttribute('aria-pressed', String(visible));
    if (!visible) inputQuote.focus();
}

btnShowAdd.addEventListener('click', () => showList(false));
btnShowList.addEventListener('click', () => showList(true));
inputQuote.addEventListener('input', () => inputQuote.removeAttribute('aria-invalid'));
inputQuote.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.isComposing) {
        event.preventDefault();
        if (!event.repeat) addSection.requestSubmit();
    }
});

addSection.addEventListener('submit', event => {
    event.preventDefault();
    const text = inputQuote.value.trim();
    if (!text) {
        inputQuote.setAttribute('aria-invalid', 'true');
        notify('Enter a quote before saving.', true);
        inputQuote.focus();
        return;
    }
    if (!readQuotes()) return;
    const quote = { text, author: inputAuthor.value.trim() || 'Unknown' };
    if (!commit([...allQuotes, quote], 'Quote saved in this browser.')) return;
    addSection.reset();
    inputQuote.focus();
});

function renderList() {
    byId('count').textContent = allQuotes.length + (allQuotes.length === 1 ? ' quote' : ' quotes');
    btnDeleteAll.hidden = !allQuotes.length;
    byId('empty').hidden = !!allQuotes.length;
    listContainer.replaceChildren();
    allQuotes.forEach((quote, index) => {
        const item = document.createElement('li');
        const text = document.createElement('blockquote');
        text.textContent = quote.text;
        const author = document.createElement('p');
        author.textContent = '— ' + quote.author;
        const actions = document.createElement('div');
        actions.className = 'btn-group';
        for (const label of ['Copy', 'Edit', 'Delete']) {
            const button = document.createElement('button');
            button.className = 'btn-' + label.toLowerCase();
            button.dataset.index = index;
            button.textContent = label;
            button.setAttribute('aria-label', label + ' quote ' + (index + 1));
            actions.append(button);
        }
        item.append(text, author, actions);
        listContainer.append(item);
    });
}

listContainer.addEventListener('click', async event => {
    const button = event.target.closest('button[data-index]');
    if (!button) return;
    const index = Number(button.dataset.index);
    const quote = allQuotes[index];
    if (button.classList.contains('btn-copy')) {
        try {
            await navigator.clipboard.writeText(quote.text);
            notify('Quote copied.');
        } catch {
            notify('Could not copy automatically. Select the quote and copy it manually.', true);
        }
        return;
    }

    const next = allQuotes.slice();
    if (button.classList.contains('btn-edit')) {
        const text = prompt('Edit your quote', quote.text);
        if (text === null) return;
        if (!text.trim()) return notify('A quote cannot be blank. Your original is unchanged.', true);
        next[index] = { ...quote, text: text.trim() };
        if (!commit(next, 'Quote updated.')) return;
    } else {
        if (!confirm('Delete this quote?')) return;
        next.splice(index, 1);
        if (!commit(next, 'Quote deleted.')) return;
    }
    renderList();
    const item = listContainer.children[Math.min(index, next.length - 1)];
    (item ? item.querySelector('.btn-edit') : btnShowAdd).focus();
});

btnDeleteAll.addEventListener('click', () => {
    if (confirm('Delete every saved quote from this browser?') && commit([], 'All quotes deleted.')) {
        renderList();
        btnShowAdd.focus();
    }
});
