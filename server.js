const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(bodyParser.json());

// --- MOCK DATABASE ---
// In production, this would be MongoDB or PostgreSQL
let users = [];
let nominees = [];

// --- MOCK GOVERNMENT API INTEGRATIONS ---

// 1. Mock UIDAI/NSDL Verification
const verifyIdentity = (idType, idNumber, name) => {
    console.log(`[GOV-API] Verifying ${idType}: ${idNumber} for ${name}...`);
    
    // LOGIC: For demo purposes, we accept IDs starting with '1', reject others.
    if (idNumber.startsWith('1')) {
        return { 
            valid: true, 
            message: "Identity Verified against National Database.", 
            timestamp: new Date().toISOString() 
        };
    } else {
        return { 
            valid: false, 
            message: "Identity Mismatch: Name or ID does not match records.", 
            timestamp: new Date().toISOString() 
        };
    }
};

// 2. Mock DigiLocker Push
const pushToDigiLocker = (nomineeData) => {
    console.log(`[DIGILOCKER] Uploading Nomination Certificate for ${nomineeData.name}...`);
    return { status: "success", docId: "DOC-" + Math.floor(Math.random() * 10000) };
};

// 3. Mock Notification Service
const sendNotification = (contact, message) => {
    console.log(`[SMS/EMAIL GATEWAY] To ${contact}: "${message}"`);
};

// --- API ENDPOINTS ---

// 1. Register Asset Holder
app.post('/api/register', (req, res) => {
    const { name, email } = req.body;
    const user = { id: Date.now(), name, email, assets: [] };
    users.push(user);
    res.json({ success: true, message: "User registered", user });
});

// 2. Add & Verify Nominee (The Core Feature)
app.post('/api/add-nominee', (req, res) => {
    const { userId, nomineeName, relation, idType, idNumber, nomineeContact } = req.body;

    // A. Real-time Verification
    const verification = verifyIdentity(idType, idNumber, nomineeName);

    if (!verification.valid) {
        return res.status(400).json({ 
            success: false, 
            error: verification.message 
        });
    }

    // B. Create Nominee Record
    const nomineeRecord = {
        id: Date.now(),
        userId,
        nomineeName,
        relation,
        idType,
        idNumber,
        nomineeContact,
        verifiedAt: verification.timestamp,
        digiLockerStatus: "Pending"
    };

    // C. DigiLocker Sync
    const digiRes = pushToDigiLocker(nomineeRecord);
    nomineeRecord.digiLockerStatus = "Synced";
    nomineeRecord.digiDocId = digiRes.docId;

    nominees.push(nomineeRecord);

    // D. Proactive Notification
    sendNotification(
        nomineeContact, 
        `Hello ${nomineeName}, you have been verified as a nominee for User ${userId}. View proof in DigiLocker.`
    );

    res.json({ 
        success: true, 
        message: "Nominee Verified & Registered Successfully", 
        data: nomineeRecord 
    });
});

// 3. Fetch Dashboard Data
app.get('/api/dashboard', (req, res) => {
    res.json({ 
        totalUsers: users.length, 
        verifiedNominees: nominees 
    });
});

// Start Server
app.listen(PORT, () => {
    console.log(`🏛️ NomineeLink API running on http://localhost:${PORT}`);
    console.log(`ℹ️  Test Valid ID: Start with '1' (e.g., 12345)`);
    console.log(`ℹ️  Test Invalid ID: Start with anything else`);
});