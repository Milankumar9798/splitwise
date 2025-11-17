const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;


app.use(cors()); 
app.use(bodyParser.json());

const DB_PATH = path.join(__dirname, 'db.json');

function readDB() {
    try {
        const data = fs.readFileSync(DB_PATH, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error('Error reading DB:', err);
        return { members: [], expenses: [] };
    }
}

function writeDB(data) {
    try {
        fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
        return true;
    } catch (err) {
        console.error('Error writing DB:', err);
        return false;
    }
}


app.get('/api/data', (req, res) => {

    const db = readDB();
 
    setTimeout(() => {
        res.status(200).json({ 
            members: db.members, 
            expenses: db.expenses 
        });
    }, 500); 
});

app.post('/api/expense', (req, res) => {
    const newExpense = req.body;
    
    if (!newExpense.amount || !newExpense.paidBy) {
        return res.status(400).json({ message: "Missing required fields." });
    }

    const db = readDB();
    newExpense.id = Date.now();
    
    db.expenses.push(newExpense);
    
    if (writeDB(db)) {

        res.status(201).json(newExpense); 
    } else {
        res.status(500).json({ message: "Failed to save expense." });
    }
});

app.listen(PORT, () => {
    console.log(`Expense Splitter Backend running at http://localhost:${PORT}`);
    console.log(`API is ready. Connect your frontend.`);
});