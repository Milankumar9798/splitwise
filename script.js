// Global State
let members = [];
let expenses = [];
let currentUser = null;

// --- Mock Backend API Functions (Realistic Simulation) ---

/** Simulates API latency and response structure. */
const mockApiCall = (data, success = true, latency = 500) => {
    return new Promise(resolve => {
        setTimeout(() => {
            if (success) {
                resolve({ status: 200, data: data });
            } else {
                resolve({ status: 500, error: "Server error occurred." });
            }
        }, latency);
    });
};

/** Simulates fetching initial project data after login. */
const fetchInitialData = async () => {
    const mockData = {
        members: ['Alice', 'Bob', 'Charlie', currentUser],
        expenses: [
            { id: 1, desc: 'Apartment Rent', amount: 3000, paidBy: 'Alice', split: 'equal' },
            { id: 2, desc: 'Groceries', amount: 600, paidBy: 'Bob', split: 'equal' }
        ]
    };
    const response = await mockApiCall(mockData);
    if (response.status === 200) {
        members = response.data.members;
        expenses = response.data.expenses;
        return true;
    }
    return false;
};

/** Simulates persisting a new expense to the database. */
const persistExpense = async (newExpense) => {
    // In a real app, this would be a POST request to the Node/Django backend.
    const response = await mockApiCall(newExpense);
    return response.status === 200;
};


// --- UI / Login Functions ---

async function handleLogin() {
    const usernameInput = document.getElementById('username');
    const messageElement = document.getElementById('login-message');
    const username = usernameInput.value.trim();

    if (!username) {
        messageElement.textContent = "Please enter a username.";
        return;
    }
    
    // Simulate API login check
    messageElement.textContent = "Logging in...";
    const loginResponse = await mockApiCall({ token: 'abc123xyz' });

    if (loginResponse.status === 200) {
        currentUser = username;
        messageElement.textContent = "Loading project data...";
        
        const dataLoaded = await fetchInitialData();
        
        if (dataLoaded) {
            document.getElementById('login-screen').style.display = 'none';
            document.getElementById('main-app').style.display = 'grid'; 
            document.getElementById('welcome-message').textContent = `Welcome, ${currentUser}!`;
            
            initializeAppUI();
        } else {
            messageElement.textContent = "Failed to load project data.";
        }
    }
}

function initializeAppUI() {
    // Initialize the UI elements after successful login
    renderMembers();
    updatePayerOptions();
    renderExpenses();
    calculateBalances(); // Calculate immediately on load
}

// --- Expense & Member Management (Updated to use async) ---

function addMember() {
    const input = document.getElementById('new-member-name');
    const name = input.value.trim();
    if (name && !members.includes(name)) {
        members.push(name);
        input.value = '';
        renderMembers();
        updatePayerOptions();
        // NOTE: In a real app, you'd send an API call to add the member to the database here.
    } else if (name) {
        alert('Member already added!');
    }
}

async function recordExpense() {
    const desc = document.getElementById('expense-desc').value.trim();
    const amount = parseFloat(document.getElementById('expense-amount').value);
    const payer = document.getElementById('expense-payer').value;

    if (!desc || isNaN(amount) || amount <= 0 || !payer) {
        alert('Please fill out all expense details correctly.');
        return;
    }

    const newExpense = {
        id: Date.now(),
        desc,
        amount,
        paidBy: payer,
        split: 'equal' 
    };
    
    // Realistic: Persist data before updating UI
    const success = await persistExpense(newExpense);

    if (success) {
        expenses.push(newExpense);
        
        document.getElementById('expense-desc').value = '';
        document.getElementById('expense-amount').value = '';
        document.getElementById('expense-payer').value = ''; 
        
        renderExpenses();
        calculateBalances();
    } else {
        alert("Failed to save expense to the server.");
    }
}

// --- Calculation and Rendering Functions (Unchanged core logic) ---

function calculateBalances() {
    if (members.length === 0 || expenses.length === 0) {
        document.getElementById('balance-results').innerHTML = '<p>Please add members and record expenses.</p>';
        return;
    }

    const numMembers = members.length;
    const balances = new Map(members.map(name => [name, 0]));

    expenses.forEach(expense => {
        const amountPerPerson = expense.amount / numMembers;
        members.forEach(member => {
            balances.set(member, balances.get(member) - amountPerPerson);
        });
        balances.set(expense.paidBy, balances.get(expense.paidBy) + expense.amount);
    });

    renderBalances(balances);
    renderSettlement(balances);
}

function renderMembers() {
    const list = document.getElementById('member-list');
    list.innerHTML = members.map(name => `<li class="card">${name}</li>`).join('');
}

function updatePayerOptions() {
    const select = document.getElementById('expense-payer');
    select.innerHTML = '<option value="">-- Paid By --</option>'; 
    members.forEach(name => {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        select.appendChild(option);
    });
}

function renderExpenses() {
    const list = document.getElementById('expense-list');
    list.innerHTML = expenses.map(exp => `
        <li>
            <strong>${exp.desc}</strong>: ₹${exp.amount.toFixed(2)} (Paid by ${exp.paidBy})
        </li>
    `).join('');
}

function renderBalances(balances) {
    let output = '<h3>Net Balances:</h3><ul class="summary-list">';
    balances.forEach((netBalance, member) => {
        const absBalance = Math.abs(netBalance).toFixed(2);
        let statusClass = 'settled';
        let message = 'is settled.';
        if (netBalance > 0.01) { statusClass = 'gets-back'; message = `receives **₹${absBalance}**`; } 
        else if (netBalance < -0.01) { statusClass = 'owes'; message = `owes **₹${absBalance}**`; }
        output += `<li><span>${member}</span><span class="${statusClass}">${message}</span></li>`;
    });
    output += '</ul>';
    document.getElementById('balance-results').innerHTML = output;
}

function renderSettlement(balances) {
    let receivers = [];
    let debtors = [];
    balances.forEach((balance, member) => {
        if (balance > 0.01) { receivers.push({ name: member, amount: balance }); } 
        else if (balance < -0.01) { debtors.push({ name: member, amount: Math.abs(balance) }); }
    });
    
    let payments = [];
    let i = 0, j = 0;

    while (i < debtors.length && j < receivers.length) {
        let debtor = debtors[i];
        let receiver = receivers[j];
        const transferAmount = Math.min(debtor.amount, receiver.amount);
        
        if (transferAmount > 0.01) {
            payments.push({ from: debtor.name, to: receiver.name, amount: transferAmount });
            debtor.amount -= transferAmount;
            receiver.amount -= transferAmount;
        }
        if (debtor.amount <= 0.01) i++;
        if (receiver.amount <= 0.01) j++;
    }

    const summaryList = document.getElementById('settlement-summary');
    if (payments.length === 0 && members.length > 0 && expenses.length > 0) {
        summaryList.innerHTML = '<li>Everyone is settled!</li>';
        return;
    } else if (payments.length === 0) {
        summaryList.innerHTML = '<li>No payments required yet.</li>';
        return;
    }
    summaryList.innerHTML = payments.map(p => `
        <li>
            <span class="owes">${p.from} pays ${p.to}</span>
            <span class="gets-back">₹${p.amount.toFixed(2)}</span>
        </li>
    `).join('');
}