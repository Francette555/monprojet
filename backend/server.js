const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose'); // Import de Mongoose

const app = express();
app.use(cors());
app.use(express.json());

// --- CONNEXION À LA BASE DE DONNÉES ---
// Remplace l'URL par la tienne si tu utilises Atlas
mongoose.connect('mongodb://127.0.0.1:27017/clinique_db')
  .then(() => console.log("Connecté à MongoDB !"))
  .catch(err => console.error("Erreur de connexion", err));

// --- MODÈLE DE DONNÉES ---
const rdvSchema = new mongoose.Schema({
  patient: String,
  heure: String,
  motif: String,
  dateCreation: { type: Date, default: Date.now }
});

const RendezVous = mongoose.model('RendezVous', rdvSchema);

// --- ROUTES API ---

// Récupérer depuis la base de données
app.get('/api/rendezvous', async (req, res) => {
  const liste = await RendezVous.find(); 
  res.json(liste);
});

// Enregistrer dans la base de données
app.post('/api/rendezvous', async (req, res) => {
  const nouveau = new RendezVous({
    patient: req.body.patient,
    heure: req.body.heure,
    motif: req.body.motif
  });
  await nouveau.save(); // Sauvegarde réelle ici
  res.status(201).json(nouveau);
});

/*
// Schéma complet pour un rendez-vous
const rdvSchema = new mongoose.Schema({
  patient: { type: String, required: true },
  date: { type: String, required: true }, // Format YYYY-MM-DD
  heure: { type: String, required: true },
  motif: { type: String, required: true }
});

const RendezVous = mongoose.model('RendezVous', rdvSchema);
*/
// --- LES ROUTES CRUD ---

// 1. READ (Lire tout)
app.get('/api/rendezvous', async (req, res) => {
  const rdvs = await RendezVous.find().sort({ date: 1, heure: 1 }); // Trié par date
  res.json(rdvs);
});

// 2. CREATE (Créer)
app.post('/api/rendezvous', async (req, res) => {
  const nouveau = new RendezVous(req.body);
  await nouveau.save();
  res.json(nouveau);
});

// 3. DELETE (Supprimer)
app.delete('/api/rendezvous/:id', async (req, res) => {
  await RendezVous.findByIdAndDelete(req.params.id);
  res.json({ message: "Supprimé avec succès" });
});



app.put('/api/rendezvous/:id', async (req, res) => {
  try {
    const misAJour = await RendezVous.findByIdAndUpdate(
      req.params.id, 
      req.body, 
      { new: true }
    );
    if (!misAJour) return res.status(404).send("Rendez-vous non trouvé");
    res.json(misAJour);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// --- DANS backend/server.js ---

const adminSchema = new mongoose.Schema({
  username: { type: String, default: 'admin' },
  password: { type: String, default: '1234' }
});

const Admin = mongoose.model('Admin', adminSchema);

// Initialiser l'admin s'il n'existe pas
const initAdmin = async () => {
  const count = await Admin.countDocuments();
  if (count === 0) {
    await Admin.create({ username: 'docteur', password: 'password123' });
  }
};
initAdmin();

// Route pour vérifier le login
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  const admin = await Admin.findOne({ username, password });
  if (admin) {
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false, message: "Identifiants invalides" });
  }
});

// Route pour CHANGER les identifiants (utile pour le docteur)
app.put('/api/admin/update', async (req, res) => {
  const { username, password } = req.body;
  await Admin.findOneAndUpdate({}, { username, password });
  res.json({ message: "Identifiants mis à jour !" });
});

app.listen(5000, () => console.log("Serveur avec Base de Données sur port 5000"));