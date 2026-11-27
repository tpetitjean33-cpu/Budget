/* =========================================================
   MES ENVELOPPES — JavaScript
   Ce fichier gère les données et les actions de l'application.

   Pour t'y retrouver :
   1. Les catégories
   2. Les données du mois
   3. Le stockage local (localStorage)
   4. Les calculs et l'affichage
   5. Les opérations
   6. Le changement de mois
   7. Les événements et le démarrage
   ========================================================= */


/* 1. LES CATÉGORIES
   Chaque catégorie possède un identifiant, un nom et une icône.
   L'identifiant sert à retrouver ses dépenses dans les données. */
const CATEGORIES = [
  { id: "survie", name: "Survie", icon: "⌂", className: "survie" },
  { id: "sorties", name: "Sorties", icon: "☕", className: "sorties" },
  { id: "loisirs", name: "Loisirs", icon: "♫", className: "loisirs" },
  { id: "extras", name: "Extras", icon: "◇", className: "extras" }
];


/* 2. LES DONNÉES DU MOIS
   On ne conserve volontairement qu'un seul mois à la fois.
   Un mois contient les budgets, l'objectif d'épargne et les opérations. */
const STORAGE_KEY = "mes-enveloppes-data";

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function createEmptyMonth(monthKey) {
  const budgets = {};
  CATEGORIES.forEach(category => {
    budgets[category.id] = 0;
  });

  return {
    month: monthKey,
    budgets: budgets,
    savingsGoal: 0,
    operations: []
  };
}

// On essaie de récupérer les données déjà enregistrées dans ce navigateur.
function loadData() {
  const savedData = localStorage.getItem(STORAGE_KEY);

  if (savedData) {
    try {
      return JSON.parse(savedData);
    } catch (error) {
      console.warn("Les données sauvegardées sont illisibles.", error);
    }
  }

  return createEmptyMonth(getCurrentMonthKey());
}

let monthData = loadData();


/* 2 bis. ABONNEMENTS ET DÉPENSES FIXES
   Ces dépenses sont conservées indépendamment du mois sélectionné. */
const FIXED_STORAGE_KEY = "mes-enveloppes-fixed-costs";

function loadFixedCosts() {
  try {
    const saved = JSON.parse(localStorage.getItem(FIXED_STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.warn("Les dépenses fixes sauvegardées sont illisibles.", error);
    return [];
  }
}

let fixedCosts = loadFixedCosts();

function saveFixedCosts() {
  localStorage.setItem(FIXED_STORAGE_KEY, JSON.stringify(fixedCosts));
}

function getFixedMonthlyShare(item) {
  const fullAmount = Number(item.amount) || 0;
  const personalAmount = item.shared ? fullAmount / 2 : fullAmount;
  return item.frequency === "yearly" ? personalAmount / 12 : personalAmount;
}

/* 3. STOCKAGE LOCAL
   localStorage garde les données dans le navigateur.
   Elles restent présentes après fermeture de la page, sur cet appareil. */
function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(monthData));
}


/* 4. PETITES FONCTIONS UTILES */
function formatMoney(amount) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 2
  }).format(amount);
}

function getMonthDate(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

function formatMonth(monthKey) {
  return new Intl.DateTimeFormat("fr-FR", {
    month: "long",
    year: "numeric"
  }).format(getMonthDate(monthKey));
}

function getNextMonthKey(monthKey, offset) {
  const date = getMonthDate(monthKey);
  date.setMonth(date.getMonth() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function getCategorySpent(categoryId) {
  // On additionne uniquement les dépenses de la catégorie demandée.
  return monthData.operations
    .filter(operation => operation.type === "expense" && operation.category === categoryId)
    .reduce((total, operation) => total + operation.amount, 0);
}

function getSavingsTotal() {
  // Les versements d'épargne sont séparés des quatre catégories de dépenses.
  return monthData.operations
    .filter(operation => operation.type === "saving")
    .reduce((total, operation) => total + operation.amount, 0);
}


/* 5. AFFICHAGE DE LA PAGE 1 */
function renderMonthHeader() {
  document.getElementById("month-name").textContent = formatMonth(monthData.month);

  const isCurrentMonth = monthData.month === getCurrentMonthKey();
  document.getElementById("month-status").textContent = isCurrentMonth ? "Mois en cours" : "Mois sélectionné";
}

function renderCategoryCards() {
  const container = document.getElementById("category-cards");

  // On fabrique une carte HTML pour chaque catégorie définie au début du fichier.
  container.innerHTML = CATEGORIES.map(category => {
    const spent = getCategorySpent(category.id);
    const budget = Number(monthData.budgets[category.id]) || 0;

    // Si le budget est à zéro, on affiche 0 % plutôt que de diviser par zéro.
    const percentage = budget > 0 ? (spent / budget) * 100 : 0;
    const barWidth = Math.min(percentage, 100);
    const isOverBudget = budget > 0 && spent > budget;

    return `
      <article class="category-card ${category.className}" role="button" tabindex="0" data-category="${category.id}" aria-label="Ajouter une dépense dans ${category.name}">
        <div class="card-top">
          <h3 class="card-name">${category.name}</h3>
          <span class="category-icon">${category.icon}</span>
        </div>
        <div>
          <p class="card-amount">${formatMoney(spent)}</p>
          <span class="card-budget">sur ${formatMoney(budget)}</span>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${barWidth}%"></div>
          </div>
          <div class="card-bottom">
            <span class="${isOverBudget ? "over-budget" : ""}">${Math.round(percentage)} % utilisé</span>
            <span>${isOverBudget ? "Budget dépassé" : formatMoney(Math.max(budget - spent, 0)) + " restant"}</span>
          </div>
        </div>
      </article>
    `;
  }).join("");
}

function renderSavings() {
  const saved = getSavingsTotal();
  const goal = Number(monthData.savingsGoal) || 0;
  const percentage = goal > 0 ? (saved / goal) * 100 : 0;

  document.getElementById("savings-current").textContent = formatMoney(saved);
  document.getElementById("savings-target").textContent = `sur ${formatMoney(goal)}`;
  document.getElementById("savings-percent").textContent = `${Math.round(percentage)} %`;
  document.getElementById("savings-progress").style.width = `${Math.min(percentage, 100)}%`;
}

function renderOperations() {
  const container = document.getElementById("operation-list");

  if (monthData.operations.length === 0) {
    container.innerHTML = '<p class="empty-state">Aucune opération pour le moment.</p>';
    return;
  }

  // On conserve l'index d'origine pour supprimer la bonne opération.
  const latestOperations = monthData.operations
    .map((operation, index) => ({ operation, index }))
    .reverse()
    .slice(0, 8);

  container.innerHTML = latestOperations.map(({ operation, index }) => {
    const isSaving = operation.type === "saving";
    const category = CATEGORIES.find(item => item.id === operation.category);
    const label = isSaving ? "Versement épargne" : (category ? category.name : "Dépense");
    const icon = isSaving ? "♧" : (category ? category.icon : "•");
    const note = operation.note || label;

    return `
      <div class="operation-row">
        <span class="operation-symbol">${icon}</span>
        <div class="operation-description">
          <strong>${escapeHTML(note)}</strong>
          <small>${label}</small>
        </div>
        <span class="operation-value">${formatMoney(operation.amount)}</span>
        <button class="delete-operation" type="button" data-operation-index="${index}"
          aria-label="Supprimer ${escapeHTML(note)}" title="Supprimer">×</button>
      </div>
    `;
  }).join("");
}
// Empêche une note contenant du HTML de modifier la page.
function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[character]));
}


/* 6. AFFICHAGE DE LA PAGE 2 : LES BUDGETS */
function renderBudgetFields() {
  const container = document.getElementById("budget-fields");

  container.innerHTML = CATEGORIES.map(category => `
    <div class="field-row">
      <div class="field-description">
        <span class="category-icon">${category.icon}</span>
        <div><strong>${category.name}</strong><small>Budget prévu pour ce mois</small></div>
      </div>
      <label class="amount-input">
        <input type="number" min="0" step="0.01" inputmode="decimal"
          data-budget="${category.id}" aria-label="Budget ${category.name}">
        <span>€</span>
      </label>
    </div>
  `).join("");

  // On remet les valeurs du mois dans les champs.
  CATEGORIES.forEach(category => {
    const input = document.querySelector(`[data-budget="${category.id}"]`);
    input.value = monthData.budgets[category.id] || "";
  });

  document.getElementById("savings-budget").value = monthData.savingsGoal || "";
}

function renderFixedCosts() {
  const list = document.getElementById("fixed-list");
  const total = fixedCosts.reduce((sum, item) => sum + getFixedMonthlyShare(item), 0);
  document.getElementById("fixed-monthly-total").textContent = formatMoney(total);
  document.getElementById("fixed-total-detail").textContent =
    `${fixedCosts.length} prélèvement${fixedCosts.length > 1 ? "s" : ""} • montant mensuel à prévoir`;

  if (fixedCosts.length === 0) {
    list.innerHTML = '<p class="empty-state">Aucun abonnement ou dépense fixe pour le moment.</p>';
    return;
  }

  list.innerHTML = fixedCosts.map((item, index) => {
    const fullAmount = Number(item.amount) || 0;
    const personalAmount = item.shared ? fullAmount / 2 : fullAmount;
    const frequencyLabel = item.frequency === "yearly" ? "par an" : "par mois";
    const shareLabel = item.shared ? `Ta part : ${formatMoney(personalAmount)}` : "À ta charge";
    return `
      <div class="fixed-row">
        <div class="fixed-row-main">
          <strong>${escapeHTML(item.name)}</strong>
          <small>${frequencyLabel} · ${shareLabel}</small>
        </div>
        <div class="fixed-row-amount">
          <strong>${formatMoney(fullAmount)}</strong>
          <small>${item.shared ? `Ta part : ${formatMoney(personalAmount)}` : "Montant complet"}</small>
        </div>
        <button class="fixed-delete" type="button" data-fixed-index="${index}"
          aria-label="Supprimer ${escapeHTML(item.name)}" title="Supprimer">×</button>
      </div>
    `;
  }).join("");
}

function renderEverything() {
  renderMonthHeader();
  renderCategoryCards();
  renderSavings();
  renderOperations();
  renderBudgetFields();
  renderFixedCosts();
}


/* 7. AJOUT D'UNE OPÉRATION */
const operationModal = document.getElementById("operation-modal");
const operationType = document.getElementById("operation-type");
const categoryField = document.getElementById("category-field");

function openOperationModal(categoryId = null) {
  document.getElementById("operation-form").reset();
  operationType.value = "expense";
  categoryField.style.display = "block";

  // Si l'ouverture vient d'une carte, on présélectionne sa catégorie.
  if (categoryId) {
    document.getElementById("operation-category").value = categoryId;
  }

  operationModal.classList.remove("hidden");
  document.getElementById("operation-amount").focus();
}

function closeOperationModal() {
  operationModal.classList.add("hidden");
}

// L'épargne n'est pas une catégorie de dépense : on masque donc le choix de catégorie.
operationType.addEventListener("change", () => {
  categoryField.style.display = operationType.value === "saving" ? "none" : "block";
});

document.getElementById("operation-form").addEventListener("submit", event => {
  event.preventDefault();

  const amount = Number(document.getElementById("operation-amount").value);
  const type = operationType.value;
  const category = document.getElementById("operation-category").value;
  const note = document.getElementById("operation-note").value.trim();

  if (!Number.isFinite(amount) || amount <= 0) {
    alert("Entre un montant supérieur à zéro.");
    return;
  }

  // On ajoute une nouvelle opération dans le tableau du mois.
  monthData.operations.push({
    type: type,
    category: type === "expense" ? category : null,
    amount: amount,
    note: note,
    createdAt: new Date().toISOString()
  });

  saveData();
  renderEverything();
  closeOperationModal();
});


/* 8. SUPPRESSION D'UNE OPÉRATION
   Une confirmation évite les suppressions accidentelles. */
const deleteModal = document.getElementById("delete-modal");
let operationToDelete = null;

function askToDeleteOperation(index) {
  operationToDelete = index;
  const operation = monthData.operations[index];
  const description = operation.note || (
    operation.type === "saving" ? "Versement épargne" :
    (CATEGORIES.find(item => item.id === operation.category)?.name || "Dépense")
  );

  document.getElementById("delete-modal-message").textContent =
    `L'opération « ${description} » de ${formatMoney(operation.amount)} sera supprimée.`;
  deleteModal.classList.remove("hidden");
}

function cancelDeleteOperation() {
  operationToDelete = null;
  deleteModal.classList.add("hidden");
}

function confirmDeleteOperation() {
  if (operationToDelete === null) return;

  monthData.operations.splice(operationToDelete, 1);
  saveData();
  renderEverything();

  operationToDelete = null;
  deleteModal.classList.add("hidden");
}


/* 9. CHANGEMENT DE MOIS
   La confirmation est volontairement obligatoire : confirmer efface
   les budgets et opérations du mois affiché et crée un mois vierge. */
let monthToOpen = null;
const monthModal = document.getElementById("month-modal");

function askToChangeMonth(offset) {
  monthToOpen = getNextMonthKey(monthData.month, offset);
  document.getElementById("month-modal-message").textContent =
    `Les budgets, dépenses et versements d'épargne de ${formatMonth(monthData.month)} seront effacés. Le mois ${formatMonth(monthToOpen)} commencera avec des valeurs à zéro.`;
  monthModal.classList.remove("hidden");
}

function cancelMonthChange() {
  monthToOpen = null;
  monthModal.classList.add("hidden");
}

function confirmMonthChange() {
  if (!monthToOpen) return;

  // On remplace toutes les données par un nouveau mois vide.
  monthData = createEmptyMonth(monthToOpen);
  saveData();
  renderEverything();

  monthToOpen = null;
  monthModal.classList.add("hidden");
}


/* 10. NAVIGATION ENTRE LES TROIS PAGES */
function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.toggle("active", page.id === pageId);
  });

  document.querySelectorAll(".nav-button").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });
}


/* 11. ÉVÉNEMENTS DES BOUTONS ET DES CHAMPS */
// Bouton pour ajouter une opération et fermeture de la fenêtre.
document.getElementById("add-operation").addEventListener("click", openOperationModal);
document.querySelector(".close-modal").addEventListener("click", closeOperationModal);
operationModal.addEventListener("click", event => {
  if (event.target === operationModal) closeOperationModal();
});

// Cliquer sur une carte ouvre le formulaire avec la catégorie préremplie.
const categoryCards = document.getElementById("category-cards");
categoryCards.addEventListener("click", event => {
  const card = event.target.closest("[data-category]");
  if (card) openOperationModal(card.dataset.category);
});
categoryCards.addEventListener("keydown", event => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest("[data-category]");
  if (!card) return;
  event.preventDefault();
  openOperationModal(card.dataset.category);
});

// Suppression d'une opération avec confirmation.
document.getElementById("operation-list").addEventListener("click", event => {
  const button = event.target.closest("[data-operation-index]");
  if (button) askToDeleteOperation(Number(button.dataset.operationIndex));
});
document.getElementById("cancel-delete").addEventListener("click", cancelDeleteOperation);
document.getElementById("confirm-delete").addEventListener("click", confirmDeleteOperation);
deleteModal.addEventListener("click", event => {
  if (event.target === deleteModal) cancelDeleteOperation();
});

// Flèches de mois et confirmation.
document.getElementById("previous-month").addEventListener("click", () => askToChangeMonth(-1));
document.getElementById("next-month").addEventListener("click", () => askToChangeMonth(1));
document.getElementById("cancel-month").addEventListener("click", cancelMonthChange);
document.getElementById("confirm-month").addEventListener("click", confirmMonthChange);
monthModal.addEventListener("click", event => {
  if (event.target === monthModal) cancelMonthChange();
});

// Navigation en bas de l'écran.
document.querySelectorAll(".nav-button").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

// Dès qu'un budget est modifié, on sauvegarde et on actualise les cartes.
document.getElementById("budget-fields").addEventListener("input", event => {
  const categoryId = event.target.dataset.budget;
  if (!categoryId) return;

  monthData.budgets[categoryId] = Math.max(0, Number(event.target.value) || 0);
  saveData();
  renderCategoryCards();
});

// Même principe pour l'objectif d'épargne.
document.getElementById("savings-budget").addEventListener("input", event => {
  monthData.savingsGoal = Math.max(0, Number(event.target.value) || 0);
  saveData();
  renderSavings();
});


/* 12. ABONNEMENTS ET DÉPENSES FIXES */
document.getElementById("fixed-form").addEventListener("submit", event => {
  event.preventDefault();
  const name = document.getElementById("fixed-name").value.trim();
  const amount = Number(document.getElementById("fixed-amount").value);
  const frequency = document.getElementById("fixed-frequency").value;
  const shared = document.getElementById("fixed-shared").checked;

  if (!name || !Number.isFinite(amount) || amount <= 0) {
    alert("Renseigne un nom et un montant supérieur à zéro.");
    return;
  }

  fixedCosts.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name,
    amount,
    frequency,
    shared
  });

  saveFixedCosts();
  renderFixedCosts();
  event.target.reset();
  document.getElementById("fixed-frequency").value = "monthly";
});

document.getElementById("fixed-list").addEventListener("click", event => {
  const button = event.target.closest("[data-fixed-index]");
  if (!button) return;
  const index = Number(button.dataset.fixedIndex);
  const item = fixedCosts[index];
  if (!item) return;
  if (!confirm(`Supprimer « ${item.name} » de tes dépenses fixes ?`)) return;
  fixedCosts.splice(index, 1);
  saveFixedCosts();
  renderFixedCosts();
});

/* 12. DÉMARRAGE
   Quand le navigateur ouvre l'application, on dessine l'écran à partir
   des données récupérées dans localStorage. */
renderEverything();

// Le Service Worker est volontairement désactivé.
// L'application charge directement les fichiers depuis GitHub Pages.
// Cela évite que Safari conserve une ancienne version pendant le développement.
