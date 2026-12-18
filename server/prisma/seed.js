require('dotenv').config();
const prisma = require('../prismaClient');
const bcrypt = require('bcrypt');

const PRODUCTS = [
  // --- Pain Relief (15) ---
  { name: "Paracetamol 500mg", category: "Pain Relief", price: 45, originalPrice: 65, stock: 185, icon: "💊", color: "#FEF3C7", description: "Fast-acting pain reliever and fever reducer.", dosage: "1-2 tablets every 4-6 hours (max 8/day)", prescriptionRequired: false, inStock: true, manufacturer: "Sun Pharma" },
  { name: "Dolo 650mg", category: "Pain Relief", price: 32, originalPrice: 38, stock: 240, icon: "💊", color: "#FEF3C7", description: "Trusted paracetamol formulation for high fever and body aches.", dosage: "1 tablet every 6 hours as needed", prescriptionRequired: false, inStock: true, manufacturer: "Micro Labs" },
  { name: "Ibuprofen 400mg", category: "Pain Relief", price: 58, originalPrice: 75, stock: 128, icon: "💊", color: "#FEF3C7", description: "NSAID for inflammation, dental pain, headaches, and muscle soreness.", dosage: "1 tablet every 8 hours after food", prescriptionRequired: false, inStock: true, manufacturer: "Abbott India" },
  { name: "Combiflam Tablet", category: "Pain Relief", price: 48, originalPrice: 60, stock: 164, icon: "💊", color: "#FEF3C7", description: "Ibuprofen 400mg and Paracetamol 325mg combination for joint and muscle pain.", dosage: "1 tablet twice daily after meals", prescriptionRequired: false, inStock: true, manufacturer: "Sanofi India" },
  { name: "Saridon Tablet", category: "Pain Relief", price: 42, originalPrice: 50, stock: 95, icon: "💊", color: "#FEF3C7", description: "Fast relief from severe headaches, migraines, and toothaches.", dosage: "1 tablet with water when needed", prescriptionRequired: false, inStock: true, manufacturer: "Bayer" },
  { name: "Aspirin 75mg (Ecosprin)", category: "Pain Relief", price: 18, originalPrice: 24, stock: 210, icon: "❤️", color: "#FFF1F2", description: "Low-dose antiplatelet therapy and mild pain relief.", dosage: "1 tablet once daily after lunch", prescriptionRequired: true, inStock: true, manufacturer: "USV Pharma" },
  { name: "Diclofenac Sodium 50mg (Voveran)", category: "Pain Relief", price: 68, originalPrice: 85, stock: 74, icon: "💊", color: "#FEF3C7", description: "Potent anti-inflammatory for arthritis, sprains, and post-operative pain.", dosage: "1 tablet twice daily after meals", prescriptionRequired: true, inStock: true, manufacturer: "Novartis" },
  { name: "Aceclofenac 100mg + Paracetamol 325mg (Zerodol-P)", category: "Pain Relief", price: 76, originalPrice: 95, stock: 88, icon: "💊", color: "#FEF3C7", description: "Targeted relief for osteoarthritis, back pain, and ankylosing spondylitis.", dosage: "1 tablet twice daily after food", prescriptionRequired: true, inStock: true, manufacturer: "Ipca Labs" },
  { name: "Naproxen 500mg (Naprosyn)", category: "Pain Relief", price: 94, originalPrice: 118, stock: 52, icon: "💊", color: "#FEF3C7", description: "Long-acting NSAID for migraine, gout, and chronic joint inflammation.", dosage: "1 tablet twice daily with food", prescriptionRequired: true, inStock: true, manufacturer: "RPG Life Sciences" },
  { name: "Volini Pain Relief Gel 75g", category: "Pain Relief", price: 245, originalPrice: 285, stock: 63, icon: "🧴", color: "#FEF3C7", description: "Topical diclofenac gel for neck, shoulder, knee, and sports sprains.", dosage: "Apply gently on affected area 3-4 times daily", prescriptionRequired: false, inStock: true, manufacturer: "Sun Pharma" },
  { name: "Moov Pain Relief Spray 80g", category: "Pain Relief", price: 295, originalPrice: 340, stock: 47, icon: "🧴", color: "#FEF3C7", description: "Ayurvedic fast-absorbing analgesic spray for lower back and muscle pain.", dosage: "Spray from 5cm distance 2-3 times daily", prescriptionRequired: false, inStock: true, manufacturer: "Reckitt" },
  { name: "Ketorolac 10mg (Ketorol DT)", category: "Pain Relief", price: 115, originalPrice: 145, stock: 34, icon: "💊", color: "#FEF3C7", description: "Short-term management of moderate to severe acute dental and post-op pain.", dosage: "1 dispersible tablet every 6 hours (max 5 days)", prescriptionRequired: true, inStock: true, manufacturer: "Dr. Reddy's" },
  { name: "Etoricoxib 90mg (Nucoxia)", category: "Pain Relief", price: 168, originalPrice: 210, stock: 41, icon: "💊", color: "#FEF3C7", description: "Selective COX-2 inhibitor for rheumatoid arthritis and acute gout.", dosage: "1 tablet once daily", prescriptionRequired: true, inStock: true, manufacturer: "Zydus Cadila" },
  { name: "Mefenamic Acid 500mg (Meftal Spas)", category: "Pain Relief", price: 62, originalPrice: 78, stock: 112, icon: "💊", color: "#FEF3C7", description: "Antispasmodic and analgesic for menstrual cramps and abdominal colic.", dosage: "1 tablet three times daily after food", prescriptionRequired: true, inStock: true, manufacturer: "Blue Cross" },
  { name: "Ultracet (Tramadol + Paracetamol)", category: "Pain Relief", price: 198, originalPrice: 240, stock: 19, icon: "💊", color: "#FEF3C7", description: "Combination analgesic for moderate to severe musculoskeletal pain.", dosage: "1 tablet every 6-8 hours as prescribed", prescriptionRequired: true, inStock: true, manufacturer: "Janssen" },

  // --- Vitamins (15) ---
  { name: "Vitamin C 1000mg", category: "Vitamins", price: 299, originalPrice: 399, stock: 142, icon: "🍊", color: "#FFF7ED", description: "High-strength Vitamin C for immune support and antioxidant protection.", dosage: "1 tablet daily after meals", prescriptionRequired: false, inStock: true, manufacturer: "HealthKart" },
  { name: "Vitamin D3 60000 IU (Uprise-D3)", category: "Vitamins", price: 135, originalPrice: 165, stock: 118, icon: "☀️", color: "#FFF7ED", description: "Weekly cholecalciferol capsules for bone strength and Vitamin D deficiency.", dosage: "1 capsule once weekly with milk", prescriptionRequired: false, inStock: true, manufacturer: "Alkem Labs" },
  { name: "Becosules Capsules (B-Complex + Vit C)", category: "Vitamins", price: 54, originalPrice: 65, stock: 225, icon: "💊", color: "#FFF7ED", description: "Essential B-complex vitamins and Vitamin C for energy and tissue repair.", dosage: "1 capsule daily after breakfast", prescriptionRequired: false, inStock: true, manufacturer: "Pfizer India" },
  { name: "Neurobion Forte Tablet", category: "Vitamins", price: 42, originalPrice: 52, stock: 190, icon: "💊", color: "#FFF7ED", description: "Vitamin B1, B6, and B12 supplement for nerve health and tingling relief.", dosage: "1 tablet daily with water", prescriptionRequired: false, inStock: true, manufacturer: "Procter & Gamble" },
  { name: "Shelcal 500 (Calcium + Vitamin D3)", category: "Vitamins", price: 148, originalPrice: 175, stock: 156, icon: "🦴", color: "#FFF7ED", description: "Elemental calcium 500mg with Vitamin D3 for strong bones and teeth.", dosage: "1 tablet once or twice daily after meals", prescriptionRequired: false, inStock: true, manufacturer: "Torrent Pharma" },
  { name: "Revital H Multivitamin Capsules", category: "Vitamins", price: 325, originalPrice: 380, stock: 84, icon: "🌿", color: "#FFF7ED", description: "Daily multivitamin with ginseng, minerals, and antioxidants for stamina.", dosage: "1 capsule daily after breakfast", prescriptionRequired: false, inStock: true, manufacturer: "Revital" },
  { name: "Supradyn Daily Multivitamin", category: "Vitamins", price: 59, originalPrice: 70, stock: 173, icon: "💊", color: "#FFF7ED", description: "12 vitamins, 5 minerals, and trace elements for daily immunity.", dosage: "1 tablet daily after lunch", prescriptionRequired: false, inStock: true, manufacturer: "Bayer" },
  { name: "Evion 400 (Vitamin E Capsules)", category: "Vitamins", price: 79, originalPrice: 95, stock: 132, icon: "💧", color: "#FFF7ED", description: "Tocopheryl acetate 400mg for skin, hair, and antioxidant cell support.", dosage: "1 capsule once daily after meals", prescriptionRequired: false, inStock: true, manufacturer: "Procter & Gamble" },
  { name: "Zincovit Multivitamin Tablets", category: "Vitamins", price: 108, originalPrice: 130, stock: 149, icon: "💊", color: "#FFF7ED", description: "Zinc, grape seed extract, and multivitamins for immune recovery.", dosage: "1 tablet once daily", prescriptionRequired: false, inStock: true, manufacturer: "Apex Labs" },
  { name: "Limcee 500mg Chewable Vitamin C", category: "Vitamins", price: 24, originalPrice: 30, stock: 260, icon: "🍊", color: "#FFF7ED", description: "Chewable orange-flavored Vitamin C tablets for daily immune health.", dosage: "1 tablet chewed daily", prescriptionRequired: false, inStock: true, manufacturer: "Abbott India" },
  { name: "Methylcobalamin 1500mcg (Nurokind-OD)", category: "Vitamins", price: 165, originalPrice: 198, stock: 77, icon: "💊", color: "#FFF7ED", description: "Active Vitamin B12 for peripheral neuropathy and red blood cell formation.", dosage: "1 tablet once daily", prescriptionRequired: false, inStock: true, manufacturer: "Mankind Pharma" },
  { name: "Folic Acid 5mg (Folvite)", category: "Vitamins", price: 68, originalPrice: 82, stock: 140, icon: "💊", color: "#FFF7ED", description: "Folate supplement for anemia prevention and prenatal nutrition.", dosage: "1 tablet once daily", prescriptionRequired: false, inStock: true, manufacturer: "Pfizer India" },
  { name: "Omega-3 Fish Oil 1000mg", category: "Vitamins", price: 449, originalPrice: 599, stock: 68, icon: "💧", color: "#FFF7ED", description: "EPA and DHA softgels supporting heart, brain, and joint mobility.", dosage: "1 softgel twice daily with meals", prescriptionRequired: false, inStock: true, manufacturer: "Carbamide Forte" },
  { name: "Biotin 10000mcg Hair & Nail", category: "Vitamins", price: 399, originalPrice: 499, stock: 54, icon: "🌿", color: "#FFF7ED", description: "High-potency Vitamin B7 with zinc for hair growth and keratin strength.", dosage: "1 tablet daily after breakfast", prescriptionRequired: false, inStock: true, manufacturer: "HealthKart" },
  { name: "Ferrous Ascorbate + Folic Acid (Orofer XT)", category: "Vitamins", price: 185, originalPrice: 220, stock: 0, icon: "🩸", color: "#FFF1F2", description: "High-absorption iron supplement for iron-deficiency anemia.", dosage: "1 tablet daily after lunch", prescriptionRequired: false, inStock: false, manufacturer: "Emcure Pharma" },

  // --- Antibiotics (14) ---
  { name: "Amoxicillin 500mg", category: "Antibiotics", price: 189, originalPrice: 240, stock: 92, icon: "💉", color: "#EFF6FF", description: "Broad-spectrum penicillin antibiotic for bacterial respiratory and ENT infections.", dosage: "1 capsule 3 times daily for 7 days", prescriptionRequired: true, inStock: true, manufacturer: "Cipla" },
  { name: "Azithromycin 500mg (Azithral)", category: "Antibiotics", price: 118, originalPrice: 145, stock: 105, icon: "💊", color: "#EFF6FF", description: "Macrolide antibiotic for throat, sinus, chest, and skin infections.", dosage: "1 tablet once daily for 3-5 days", prescriptionRequired: true, inStock: true, manufacturer: "Alembic Pharma" },
  { name: "Augmentin 625 Duo", category: "Antibiotics", price: 215, originalPrice: 260, stock: 78, icon: "💊", color: "#EFF6FF", description: "Amoxicillin 500mg + Clavulanic Acid 125mg for resistant bacterial infections.", dosage: "1 tablet twice daily after meals", prescriptionRequired: true, inStock: true, manufacturer: "GSK" },
  { name: "Ciprofloxacin 500mg (Ciplox)", category: "Antibiotics", price: 54, originalPrice: 70, stock: 86, icon: "💊", color: "#EFF6FF", description: "Fluoroquinolone antibiotic for urinary tract and gastrointestinal infections.", dosage: "1 tablet twice daily for 5-7 days", prescriptionRequired: true, inStock: true, manufacturer: "Cipla" },
  { name: "Cefixime 200mg (Taxim-O)", category: "Antibiotics", price: 112, originalPrice: 138, stock: 64, icon: "💊", color: "#EFF6FF", description: "Third-generation oral cephalosporin for typhoid, bronchitis, and UTI.", dosage: "1 tablet twice daily after meals", prescriptionRequired: true, inStock: true, manufacturer: "Alkem Labs" },
  { name: "Doxycycline 100mg (Doxt-SL)", category: "Antibiotics", price: 89, originalPrice: 110, stock: 58, icon: "💊", color: "#EFF6FF", description: "Tetracycline antibiotic with lactic acid bacillus for acne and respiratory infections.", dosage: "1 capsule twice daily with plenty of water", prescriptionRequired: true, inStock: true, manufacturer: "Dr. Reddy's" },
  { name: "Ofloxacin 200mg + Ornidazole 500mg (O2)", category: "Antibiotics", price: 148, originalPrice: 180, stock: 71, icon: "💊", color: "#EFF6FF", description: "Dual antimicrobial for bacterial diarrhea and amoebic dysentery.", dosage: "1 tablet twice daily for 5 days", prescriptionRequired: true, inStock: true, manufacturer: "Medley Pharma" },
  { name: "Levofloxacin 500mg (Levomac)", category: "Antibiotics", price: 96, originalPrice: 120, stock: 45, icon: "💊", color: "#EFF6FF", description: "Once-daily antibiotic for community-acquired pneumonia and sinusitis.", dosage: "1 tablet once daily", prescriptionRequired: true, inStock: true, manufacturer: "Macleods Pharma" },
  { name: "Cefpodoxime Proxetil 200mg (Cepodem)", category: "Antibiotics", price: 176, originalPrice: 215, stock: 39, icon: "💊", color: "#EFF6FF", description: "Oral cephalosporin for tonsillitis, pharyngitis, and skin infections.", dosage: "1 tablet every 12 hours after food", prescriptionRequired: true, inStock: true, manufacturer: "Sun Pharma" },
  { name: "Metronidazole 400mg (Flagyl)", category: "Antibiotics", price: 28, originalPrice: 36, stock: 134, icon: "💊", color: "#EFF6FF", description: "Antibacterial and antiprotozoal for anaerobic, dental, and gut infections.", dosage: "1 tablet three times daily after meals", prescriptionRequired: true, inStock: true, manufacturer: "Abbott India" },
  { name: "Mupirocin 2% Ointment (T-Bact 5g)", category: "Antibiotics", price: 124, originalPrice: 148, stock: 61, icon: "🩹", color: "#EFF6FF", description: "Topical antibiotic ointment for impetigo, cuts, and bacterial skin infections.", dosage: "Apply thin layer 3 times daily for 7 days", prescriptionRequired: true, inStock: true, manufacturer: "GSK" },
  { name: "Cefuroxime Axetil 500mg (Ceftum)", category: "Antibiotics", price: 395, originalPrice: 465, stock: 27, icon: "💊", color: "#EFF6FF", description: "Second-generation cephalosporin for ear, throat, and urinary infections.", dosage: "1 tablet twice daily after food", prescriptionRequired: true, inStock: true, manufacturer: "GSK" },
  { name: "Clindamycin 300mg (Dalacin C)", category: "Antibiotics", price: 248, originalPrice: 295, stock: 22, icon: "💊", color: "#EFF6FF", description: "Lincosamide antibiotic for severe dental, bone, and soft-tissue infections.", dosage: "1 capsule every 8 hours with full glass of water", prescriptionRequired: true, inStock: true, manufacturer: "Pfizer India" },
  { name: "Nitrofurantoin 100mg (Niftas)", category: "Antibiotics", price: 138, originalPrice: 165, stock: 49, icon: "💊", color: "#EFF6FF", description: "Targeted urinary tract antiseptic and antibiotic for acute cystitis.", dosage: "1 sustained-release tablet twice daily with food", prescriptionRequired: true, inStock: true, manufacturer: "Intas Pharma" },

  // --- Digestive (15) ---
  { name: "Omeprazole 20mg", category: "Digestive", price: 125, originalPrice: 160, stock: 148, icon: "🫁", color: "#F0FDF4", description: "Proton pump inhibitor for acid reflux, heartburn, and gastric ulcers.", dosage: "1 capsule daily before breakfast", prescriptionRequired: false, inStock: true, manufacturer: "Dr. Reddy's" },
  { name: "Pantoprazole 40mg (Pan 40)", category: "Digestive", price: 145, originalPrice: 175, stock: 196, icon: "💊", color: "#F0FDF4", description: "Long-acting PPI for GERD, acidity, and NSAID-induced gastritis.", dosage: "1 tablet daily 30 minutes before breakfast", prescriptionRequired: false, inStock: true, manufacturer: "Alkem Labs" },
  { name: "Pan-D Capsule (Pantoprazole + Domperidone)", category: "Digestive", price: 189, originalPrice: 225, stock: 162, icon: "💊", color: "#F0FDF4", description: "Dual-action relief from acid reflux, bloating, and nausea.", dosage: "1 capsule daily before breakfast", prescriptionRequired: true, inStock: true, manufacturer: "Alkem Labs" },
  { name: "Rabeprazole 20mg + Domperidone 30mg (Rablet-D)", category: "Digestive", price: 172, originalPrice: 210, stock: 83, icon: "💊", color: "#F0FDF4", description: "Fast acid suppression and prokinetic relief for indigestion and heartburn.", dosage: "1 capsule once daily on empty stomach", prescriptionRequired: true, inStock: true, manufacturer: "Lupin" },
  { name: "Digene Acidity & Gas Gel Mint 450ml", category: "Digestive", price: 218, originalPrice: 255, stock: 94, icon: "🧴", color: "#F0FDF4", description: "Antacid and anti-flatulent suspension for instant sour stomach relief.", dosage: "2 teaspoons (10ml) after meals and at bedtime", prescriptionRequired: false, inStock: true, manufacturer: "Abbott India" },
  { name: "Gelusil MPS Liquid 400ml", category: "Digestive", price: 168, originalPrice: 195, stock: 109, icon: "🧴", color: "#F0FDF4", description: "Sugar-free antacid syrup for hyperacidity, gas, and epigastric discomfort.", dosage: "10ml 30 minutes after meals", prescriptionRequired: false, inStock: true, manufacturer: "Pfizer India" },
  { name: "Eno Fruit Salt Lemon 100g", category: "Digestive", price: 155, originalPrice: 175, stock: 178, icon: "🫧", color: "#F0FDF4", description: "Fast-acting effervescent antacid neutralizing stomach acid in seconds.", dosage: "1 teaspoon in a glass of cold water", prescriptionRequired: false, inStock: true, manufacturer: "GSK" },
  { name: "Enterogermina Probiotic Suspension (10x5ml)", category: "Digestive", price: 420, originalPrice: 485, stock: 57, icon: "🧪", color: "#F0FDF4", description: "Bacillus clausii spores to restore healthy gut flora during diarrhea.", dosage: "1-2 mini bottles daily", prescriptionRequired: false, inStock: true, manufacturer: "Sanofi India" },
  { name: "Econorm 250mg Probiotic Sachets", category: "Digestive", price: 265, originalPrice: 310, stock: 69, icon: "🧪", color: "#F0FDF4", description: "Saccharomyces boulardii probiotic for antibiotic-associated diarrhea.", dosage: "1 sachet twice daily mixed in water", prescriptionRequired: false, inStock: true, manufacturer: "Dr. Reddy's" },
  { name: "Duphalac Oral Solution 450ml", category: "Digestive", price: 465, originalPrice: 540, stock: 44, icon: "🧴", color: "#F0FDF4", description: "Lactulose osmotic laxative for chronic constipation and bowel regularity.", dosage: "15-30ml once daily in the morning", prescriptionRequired: false, inStock: true, manufacturer: "Abbott India" },
  { name: "Cremaffin Fresh Constipation Syrup 225ml", category: "Digestive", price: 235, originalPrice: 275, stock: 62, icon: "🧴", color: "#F0FDF4", description: "Gentle milk of magnesia and liquid paraffin emulsion for overnight relief.", dosage: "15ml at bedtime with water", prescriptionRequired: false, inStock: true, manufacturer: "Abbott India" },
  { name: "Pudin Hara Pearls (10 Capsules)", category: "Digestive", price: 32, originalPrice: 38, stock: 215, icon: "🌿", color: "#F0FDF4", description: "Natural peppermint and spearmint oil capsules for gas and stomach ache.", dosage: "1 pearl twice daily after meals", prescriptionRequired: false, inStock: true, manufacturer: "Dabur" },
  { name: "Ondansetron 4mg (Vomikind-MD)", category: "Digestive", price: 48, originalPrice: 58, stock: 124, icon: "💊", color: "#F0FDF4", description: "Mouth-dissolving antiemetic tablet for rapid nausea and vomiting control.", dosage: "1 tablet every 8 hours as needed", prescriptionRequired: true, inStock: true, manufacturer: "Mankind Pharma" },
  { name: "Electral ORS Powder 21.8g (Pack of 5)", category: "Digestive", price: 105, originalPrice: 120, stock: 230, icon: "💧", color: "#F0FDF4", description: "WHO-formula oral rehydration salts for dehydration and fluid loss.", dosage: "Dissolve 1 sachet in 1L clean drinking water", prescriptionRequired: false, inStock: true, manufacturer: "FDC Limited" },
  { name: "Loperamide 2mg (Eldoper)", category: "Digestive", price: 29, originalPrice: 36, stock: 0, icon: "💊", color: "#F0FDF4", description: "Anti-motility medication for acute non-infectious diarrhea.", dosage: "2 capsules initially, then 1 after each loose stool", prescriptionRequired: false, inStock: false, manufacturer: "Micro Labs" },

  // --- Allergy (14) ---
  { name: "Cetirizine 10mg (Cetzine)", category: "Allergy", price: 22, originalPrice: 28, stock: 245, icon: "💊", color: "#FAF5FF", description: "Second-generation antihistamine for sneezing, itching, and hives.", dosage: "1 tablet once daily at bedtime", prescriptionRequired: false, inStock: true, manufacturer: "Dr. Reddy's" },
  { name: "Levocetirizine 5mg (Levocet)", category: "Allergy", price: 38, originalPrice: 48, stock: 176, icon: "💊", color: "#FAF5FF", description: "Low-drowsiness antihistamine for allergic rhinitis and chronic urticaria.", dosage: "1 tablet once daily in the evening", prescriptionRequired: false, inStock: true, manufacturer: "Hetero Healthcare" },
  { name: "Montelukast 10mg + Levocetirizine 5mg (Montair-LC)", category: "Allergy", price: 198, originalPrice: 245, stock: 112, icon: "💊", color: "#FAF5FF", description: "Combination therapy for seasonal allergies, hay fever, and wheezing.", dosage: "1 tablet once daily at bedtime", prescriptionRequired: true, inStock: true, manufacturer: "Cipla" },
  { name: "Fexofenadine 120mg (Allegra 120)", category: "Allergy", price: 192, originalPrice: 230, stock: 98, icon: "💊", color: "#FAF5FF", description: "Non-drowsy daytime antihistamine for runny nose and watery eyes.", dosage: "1 tablet once daily with water", prescriptionRequired: false, inStock: true, manufacturer: "Sanofi India" },
  { name: "Fexofenadine 180mg (Allegra 180)", category: "Allergy", price: 242, originalPrice: 285, stock: 66, icon: "💊", color: "#FAF5FF", description: "Higher-strength non-sedating relief for severe skin hives and rashes.", dosage: "1 tablet once daily", prescriptionRequired: false, inStock: true, manufacturer: "Sanofi India" },
  { name: "Loratadine 10mg (Lorfast)", category: "Allergy", price: 72, originalPrice: 88, stock: 81, icon: "💊", color: "#FAF5FF", description: "24-hour non-drowsy allergy relief from pollen and dust mites.", dosage: "1 tablet once daily", prescriptionRequired: false, inStock: true, manufacturer: "Cadila Pharma" },
  { name: "Desloratadine 5mg (Deslor)", category: "Allergy", price: 98, originalPrice: 118, stock: 46, icon: "💊", color: "#FAF5FF", description: "Long-acting antihistamine for perennial allergic rhinitis.", dosage: "1 tablet once daily", prescriptionRequired: false, inStock: true, manufacturer: "Sun Pharma" },
  { name: "Hydroxyzine 25mg (Atarax)", category: "Allergy", price: 88, originalPrice: 108, stock: 59, icon: "💊", color: "#FAF5FF", description: "Fast relief for severe allergic itching, eczema flares, and skin rashes.", dosage: "1 tablet at night or as directed", prescriptionRequired: true, inStock: true, manufacturer: "Dr. Reddy's" },
  { name: "Fluticasone Nasal Spray (Flomist)", category: "Allergy", price: 345, originalPrice: 410, stock: 38, icon: "💧", color: "#FAF5FF", description: "Corticosteroid nasal spray for nasal congestion and sinus allergy.", dosage: "2 sprays in each nostril once daily", prescriptionRequired: true, inStock: true, manufacturer: "Cipla" },
  { name: "Oxymetazoline Nasal Drops (Otrivin)", category: "Allergy", price: 96, originalPrice: 112, stock: 129, icon: "💧", color: "#FAF5FF", description: "Fast-acting nasal decongestant relieving blocked nose within minutes.", dosage: "1-2 drops in each nostril twice daily (max 5 days)", prescriptionRequired: false, inStock: true, manufacturer: "Haleon" },
  { name: "Calamine Lotion 120ml (Lacto Calamine)", category: "Allergy", price: 145, originalPrice: 175, stock: 73, icon: "🧴", color: "#FAF5FF", description: "Soothing topical lotion for insect bites, prickly heat, and mild rashes.", dosage: "Apply gently on irritated skin 2-3 times daily", prescriptionRequired: false, inStock: true, manufacturer: "Piramal Pharma" },
  { name: "Olopatadine 0.1% Eye Drops (Winolap)", category: "Allergy", price: 158, originalPrice: 190, stock: 51, icon: "💧", color: "#FAF5FF", description: "Antihistamine eye drops for itchy, red, allergic conjunctivitis.", dosage: "1 drop in affected eye(s) twice daily", prescriptionRequired: true, inStock: true, manufacturer: "Sun Pharma" },
  { name: "Ebastine 10mg (Ebast)", category: "Allergy", price: 114, originalPrice: 136, stock: 33, icon: "💊", color: "#FAF5FF", description: "Once-daily antihistamine for dust allergy and chronic hives.", dosage: "1 tablet daily", prescriptionRequired: true, inStock: true, manufacturer: "Micro Labs" },
  { name: "Bilastine 20mg (Bilasure)", category: "Allergy", price: 162, originalPrice: 195, stock: 42, icon: "💊", color: "#FAF5FF", description: "Modern non-sedating antihistamine with zero cardiac or CNS drowsiness.", dosage: "1 tablet daily 1 hour before meals", prescriptionRequired: true, inStock: true, manufacturer: "Sun Pharma" },

  // --- Diabetes (14) ---
  { name: "Metformin 500mg SR (Glycomet-500 SR)", category: "Diabetes", price: 48, originalPrice: 60, stock: 215, icon: "💊", color: "#FFF1F2", description: "First-line sustained-release biguanide for Type 2 diabetes blood sugar control.", dosage: "1 tablet once or twice daily with meals", prescriptionRequired: true, inStock: true, manufacturer: "USV Pharma" },
  { name: "Metformin 1000mg SR (Glycomet-1000 SR)", category: "Diabetes", price: 82, originalPrice: 98, stock: 136, icon: "💊", color: "#FFF1F2", description: "High-strength sustained-release metformin for glycemic control.", dosage: "1 tablet daily after dinner", prescriptionRequired: true, inStock: true, manufacturer: "USV Pharma" },
  { name: "Glimepiride 1mg (Amaryl 1mg)", category: "Diabetes", price: 112, originalPrice: 138, stock: 94, icon: "💊", color: "#FFF1F2", description: "Sulfonylurea helping the pancreas release insulin after meals.", dosage: "1 tablet daily before breakfast", prescriptionRequired: true, inStock: true, manufacturer: "Sanofi India" },
  { name: "Glimepiride 2mg + Metformin 500mg (Glycomet-GP 2)", category: "Diabetes", price: 148, originalPrice: 182, stock: 121, icon: "💊", color: "#FFF1F2", description: "Dual therapy for uncontrolled Type 2 diabetes blood glucose.", dosage: "1 tablet daily before breakfast", prescriptionRequired: true, inStock: true, manufacturer: "USV Pharma" },
  { name: "Sitagliptin 100mg (Januvia)", category: "Diabetes", price: 385, originalPrice: 460, stock: 43, icon: "💊", color: "#FFF1F2", description: "DPP-4 inhibitor lowering post-meal blood sugar with low hypoglycemia risk.", dosage: "1 tablet once daily with or without food", prescriptionRequired: true, inStock: true, manufacturer: "MSD" },
  { name: "Vildagliptin 50mg + Metformin 500mg (Galvus Met)", category: "Diabetes", price: 295, originalPrice: 355, stock: 67, icon: "💊", color: "#FFF1F2", description: "Combination DPP-4 inhibitor and metformin for HbA1c reduction.", dosage: "1 tablet twice daily with meals", prescriptionRequired: true, inStock: true, manufacturer: "Novartis" },
  { name: "Dapagliflozin 10mg (Forxiga)", category: "Diabetes", price: 365, originalPrice: 440, stock: 53, icon: "💊", color: "#FFF1F2", description: "SGLT2 inhibitor supporting glycemic control, heart failure, and kidney protection.", dosage: "1 tablet once daily in the morning", prescriptionRequired: true, inStock: true, manufacturer: "AstraZeneca" },
  { name: "Empagliflozin 25mg (Jardiance)", category: "Diabetes", price: 485, originalPrice: 575, stock: 29, icon: "💊", color: "#FFF1F2", description: "Cardio-renal protective SGLT2 inhibitor for Type 2 diabetes.", dosage: "1 tablet once daily", prescriptionRequired: true, inStock: true, manufacturer: "Boehringer Ingelheim" },
  { name: "Teneligliptin 20mg (Tenlimac)", category: "Diabetes", price: 118, originalPrice: 145, stock: 88, icon: "💊", color: "#FFF1F2", description: "Cost-effective DPP-4 inhibitor for fasting and postprandial glucose control.", dosage: "1 tablet once daily", prescriptionRequired: true, inStock: true, manufacturer: "Macleods Pharma" },
  { name: "Gliclazide 80mg (Reclide)", category: "Diabetes", price: 92, originalPrice: 115, stock: 76, icon: "💊", color: "#FFF1F2", description: "Oral hypoglycemic agent stimulating physiological insulin secretion.", dosage: "1 tablet 30 minutes before breakfast", prescriptionRequired: true, inStock: true, manufacturer: "Dr. Reddy's" },
  { name: "Voglibose 0.3mg (Vogli)", category: "Diabetes", price: 128, originalPrice: 155, stock: 64, icon: "💊", color: "#FFF1F2", description: "Alpha-glucosidase inhibitor reducing post-meal blood sugar spikes.", dosage: "1 tablet immediately before each meal", prescriptionRequired: true, inStock: true, manufacturer: "Alkem Labs" },
  { name: "Pioglitazone 15mg (Pioz 15)", category: "Diabetes", price: 68, originalPrice: 84, stock: 51, icon: "💊", color: "#FFF1F2", description: "Insulin sensitizer improving muscle and liver glucose uptake.", dosage: "1 tablet once daily", prescriptionRequired: true, inStock: true, manufacturer: "USV Pharma" },
  { name: "Insulin Glargine 100 IU/ml Pen (Lantus)", category: "Diabetes", price: 645, originalPrice: 745, stock: 16, icon: "💉", color: "#FFF1F2", description: "Long-acting 24-hour basal insulin prefilled pen for Type 1 and Type 2 diabetes.", dosage: "Subcutaneous injection once daily at same time", prescriptionRequired: true, inStock: true, manufacturer: "Sanofi India" },
  { name: "Accu-Chek Active Test Strips (50 Strips)", category: "Diabetes", price: 895, originalPrice: 1049, stock: 37, icon: "🧪", color: "#FFF1F2", description: "Blood glucose monitoring strips compatible with Accu-Chek Active meters.", dosage: "Use 1 strip per blood glucose check", prescriptionRequired: false, inStock: true, manufacturer: "Roche" },

  // --- Cholesterol (13) ---
  { name: "Atorvastatin 10mg (Atorva 10)", category: "Cholesterol", price: 78, originalPrice: 95, stock: 168, icon: "❤️", color: "#FFF7ED", description: "HMG-CoA reductase inhibitor lowering LDL cholesterol and cardiovascular risk.", dosage: "1 tablet once daily at bedtime", prescriptionRequired: true, inStock: true, manufacturer: "Zydus Cadila" },
  { name: "Atorvastatin 20mg (Storvas 20)", category: "Cholesterol", price: 142, originalPrice: 175, stock: 124, icon: "❤️", color: "#FFF7ED", description: "Moderate-to-high intensity statin therapy for elevated cholesterol.", dosage: "1 tablet once daily at night", prescriptionRequired: true, inStock: true, manufacturer: "Sun Pharma" },
  { name: "Atorvastatin 40mg (Tonact 40)", category: "Cholesterol", price: 215, originalPrice: 260, stock: 79, icon: "❤️", color: "#FFF7ED", description: "High-intensity statin for aggressive LDL reduction and post-cardiac care.", dosage: "1 tablet once daily", prescriptionRequired: true, inStock: true, manufacturer: "Lupin" },
  { name: "Rosuvastatin 10mg (Rosuvas 10)", category: "Cholesterol", price: 174, originalPrice: 210, stock: 145, icon: "❤️", color: "#FFF7ED", description: "Potent statin lowering LDL and raising protective HDL cholesterol.", dosage: "1 tablet once daily at any time of day", prescriptionRequired: true, inStock: true, manufacturer: "Sun Pharma" },
  { name: "Rosuvastatin 20mg (Crestor / Rozavel 20)", category: "Cholesterol", price: 288, originalPrice: 345, stock: 68, icon: "❤️", color: "#FFF7ED", description: "High-potency rosuvastatin for hyperlipidemia and atherosclerosis prevention.", dosage: "1 tablet once daily", prescriptionRequired: true, inStock: true, manufacturer: "Sun Pharma" },
  { name: "Rosuvastatin 10mg + Aspirin 75mg (Rosuvas-CV 10)", category: "Cholesterol", price: 195, originalPrice: 235, stock: 86, icon: "❤️", color: "#FFF7ED", description: "Lipid-lowering and antiplatelet capsule for heart attack prevention.", dosage: "1 capsule once daily after dinner", prescriptionRequired: true, inStock: true, manufacturer: "Sun Pharma" },
  { name: "Atorvastatin 10mg + Aspirin 75mg (Ecosprin-AV 75)", category: "Cholesterol", price: 68, originalPrice: 84, stock: 152, icon: "❤️", color: "#FFF7ED", description: "Cardioprotective combination reducing clot risk and bad cholesterol.", dosage: "1 capsule once daily after meals", prescriptionRequired: true, inStock: true, manufacturer: "USV Pharma" },
  { name: "Atorvastatin 10mg + Clopidogrel 75mg (Clopitab-A)", category: "Cholesterol", price: 138, originalPrice: 168, stock: 54, icon: "❤️", color: "#FFF7ED", description: "Dual cardiovascular care for lipid control and arterial protection.", dosage: "1 capsule once daily after food", prescriptionRequired: true, inStock: true, manufacturer: "Lupin" },
  { name: "Fenofibrate 160mg (Lipicard 160)", category: "Cholesterol", price: 164, originalPrice: 198, stock: 47, icon: "❤️", color: "#FFF7ED", description: "Fibrate therapy specifically targeting high triglycerides.", dosage: "1 tablet once daily with a meal", prescriptionRequired: true, inStock: true, manufacturer: "USV Pharma" },
  { name: "Rosuvastatin 10mg + Fenofibrate 160mg (Rozavel-F)", category: "Cholesterol", price: 245, originalPrice: 295, stock: 38, icon: "❤️", color: "#FFF7ED", description: "Combined statin and fibrate for mixed dyslipidemia (high LDL and triglycerides).", dosage: "1 tablet once daily", prescriptionRequired: true, inStock: true, manufacturer: "Sun Pharma" },
  { name: "Ezetimibe 10mg (Ezedoc 10)", category: "Cholesterol", price: 185, originalPrice: 225, stock: 31, icon: "❤️", color: "#FFF7ED", description: "Cholesterol absorption inhibitor for patients needing extra LDL lowering.", dosage: "1 tablet once daily with or without statins", prescriptionRequired: true, inStock: true, manufacturer: "Lupin" },
  { name: "Rosuvastatin 10mg + Ezetimibe 10mg (Rozat-EZ)", category: "Cholesterol", price: 268, originalPrice: 320, stock: 44, icon: "❤️", color: "#FFF7ED", description: "Dual-pathway inhibition blocking both cholesterol synthesis and gut absorption.", dosage: "1 tablet once daily", prescriptionRequired: true, inStock: true, manufacturer: "Dr. Reddy's" },
  { name: "Simvastatin 20mg (Simvotin 20)", category: "Cholesterol", price: 118, originalPrice: 145, stock: 0, icon: "❤️", color: "#FFF7ED", description: "Classic statin for lowering total cholesterol and triglycerides.", dosage: "1 tablet once daily in the evening", prescriptionRequired: true, inStock: false, manufacturer: "Sun Pharma" },
];

const DELIVERY_ZONES = [
  { prefix: "110", city: "New Delhi NCR", tier: "EXPRESS", etaLabel: "2–4 hrs Metro Express", isServiceable: true },
  { prefix: "122", city: "Gurugram NCR", tier: "EXPRESS", etaLabel: "2–4 hrs Metro Express", isServiceable: true },
  { prefix: "201", city: "Noida / Ghaziabad NCR", tier: "EXPRESS", etaLabel: "2–4 hrs Metro Express", isServiceable: true },
  { prefix: "400", city: "Mumbai Metro", tier: "EXPRESS", etaLabel: "2–4 hrs Metro Express", isServiceable: true },
  { prefix: "411", city: "Pune Metro", tier: "EXPRESS", etaLabel: "2–4 hrs Metro Express", isServiceable: true },
  { prefix: "500", city: "Hyderabad Metro", tier: "EXPRESS", etaLabel: "2–4 hrs Metro Express", isServiceable: true },
  { prefix: "560", city: "Bengaluru Metro", tier: "EXPRESS", etaLabel: "2–4 hrs Metro Express", isServiceable: true },
  { prefix: "600", city: "Chennai Metro", tier: "EXPRESS", etaLabel: "2–4 hrs Metro Express", isServiceable: true },
  { prefix: "700", city: "Kolkata Metro", tier: "EXPRESS", etaLabel: "2–4 hrs Metro Express", isServiceable: true },
  { prefix: "380", city: "Ahmedabad Metro", tier: "EXPRESS", etaLabel: "2–4 hrs Metro Express", isServiceable: true },
  { prefix: "302", city: "Jaipur", tier: "STANDARD", etaLabel: "Next-Day Dispatch", isServiceable: true },
  { prefix: "226", city: "Lucknow", tier: "STANDARD", etaLabel: "1–2 Business Days", isServiceable: true },
  { prefix: "452", city: "Indore", tier: "STANDARD", etaLabel: "1–2 Business Days", isServiceable: true },
  { prefix: "682", city: "Kochi", tier: "STANDARD", etaLabel: "1–2 Business Days", isServiceable: true },
];

function buildClinicalMetadata(p, idx) {
  const lower = p.name.toLowerCase();
  const isColdChain = lower.includes("insulin") || lower.includes("glargine") || lower.includes("probiotic") || lower.includes("enterogermina");
  const isTopical = lower.includes("gel") || lower.includes("ointment") || lower.includes("lotion") || lower.includes("spray") || lower.includes("drops");

  const categoryDefaults = {
    "Pain Relief": {
      composition: p.name.split("(")[0].trim(),
      storageInstructions: isTopical
        ? "Store below 25°C with cap tightly closed; for external use only."
        : "Store in a cool, dry place below 30°C away from direct moisture.",
      contraindications: p.prescriptionRequired
        ? "Avoid in active peptic ulcer, severe renal/hepatic impairment, or NSAID hypersensitivity. Consult physician if pregnant."
        : "Do not exceed recommended daily dose. Consult a doctor if symptoms persist beyond 3 days.",
    },
    "Vitamins": {
      composition: p.name.split("(")[0].trim(),
      storageInstructions: "Store below 25°C in a dry place away from direct sunlight.",
      contraindications: "Do not exceed stated daily intake. Consult a clinician before combining high-dose fat-soluble vitamins.",
    },
    "Antibiotics": {
      composition: p.name.split("(")[0].trim(),
      storageInstructions: isTopical
        ? "Keep tube tightly sealed below 25°C; do not freeze."
        : "Store below 25°C in original blister strip; protect from light and humidity.",
      contraindications: "Complete the full prescribed course. Contraindicated in known beta-lactam, macrolide, or quinolone allergy.",
    },
    "Digestive": {
      composition: p.name.split("(")[0].trim(),
      storageInstructions: isColdChain
        ? "Store in a cool place below 25°C; do not freeze or expose to heat."
        : "Store below 30°C in a dry cabinet. Shake liquid suspensions well before use.",
      contraindications: "Seek medical advice if severe abdominal pain, persistent vomiting, or blood in stool occurs.",
    },
    "Allergy": {
      composition: p.name.split("(")[0].trim(),
      storageInstructions: isTopical
        ? "Store upright below 25°C. Discard nasal/ophthalmic drops 30 days after opening."
        : "Store below 25°C away from moisture.",
      contraindications: "May cause mild drowsiness in sensitive individuals; exercise caution before driving.",
    },
    "Diabetes": {
      composition: p.name.split("(")[0].trim(),
      storageInstructions: isColdChain
        ? "Refrigerate unopened pens at 2°C–8°C. Do not freeze; protect from direct light."
        : "Store in original moisture-resistant pack below 30°C.",
      contraindications: "Monitor blood glucose regularly; risk of hypoglycemia when combined with insulin or sulfonylureas.",
    },
    "Cholesterol": {
      composition: p.name.split("(")[0].trim(),
      storageInstructions: "Store below 25°C in a dry place.",
      contraindications: "Contraindicated in active liver disease or pregnancy. Report unexplained muscle pain promptly.",
    },
  };

  const defaults = categoryDefaults[p.category] || {
    composition: p.name,
    storageInstructions: "Store in a cool, dry place below 25°C.",
    contraindications: "Use strictly as directed by a licensed medical practitioner.",
  };

  const catCode = p.category.replace(/[^A-Z]/gi, "").slice(0, 2).toUpperCase();
  const batchNumber = `MS-${catCode}-${String(2601 + idx)}`;
  const expiryMonths = ["Mar 2027", "Jun 2027", "Sep 2027", "Dec 2027", "Mar 2028", "Jun 2028"];
  const expiryDate = expiryMonths[idx % expiryMonths.length];

  return {
    ...p,
    composition: p.composition || defaults.composition,
    storageInstructions: p.storageInstructions || defaults.storageInstructions,
    contraindications: p.contraindications || defaults.contraindications,
    batchNumber: p.batchNumber || batchNumber,
    expiryDate: p.expiryDate || expiryDate,
  };
}

async function main() {
  console.log('Seeding database...');

  // Read admin credentials from .env
  const adminName = process.env.ADMIN_NAME || 'Admin User';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@medistore.com';
  const adminPass = process.env.ADMIN_PASSWORD || 'admin123';

  // Create or keep admin user
  const adminPassword = await bcrypt.hash(adminPass, 10);
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash: adminPassword,
      role: 'ADMIN',
      emailVerified: true,
    },
  });
  console.log(`Admin ready: ${admin.email}`);

  // Fetch existing product names so seeding is idempotent
  const existing = await prisma.product.findMany({
    select: { id: true, name: true },
  });
  const existingMap = new Map(existing.map((p) => [p.name, p.id]));

  const enrichedProducts = PRODUCTS.map((p, idx) => buildClinicalMetadata(p, idx));
  const toCreate = [];
  for (const p of enrichedProducts) {
    const existingId = existingMap.get(p.name);
    if (existingId) {
      // Sync variable stock / metadata on existing seed items without duplicating
      await prisma.product.update({
        where: { id: existingId },
        data: p,
      });
    } else {
      toCreate.push(p);
    }
  }

  if (toCreate.length > 0) {
    await prisma.product.createMany({ data: toCreate });
  }

  for (const zone of DELIVERY_ZONES) {
    await prisma.deliveryZone.upsert({
      where: { prefix: zone.prefix },
      update: {
        city: zone.city,
        tier: zone.tier,
        etaLabel: zone.etaLabel,
        isServiceable: zone.isServiceable,
      },
      create: zone,
    });
  }

  const totalCount = await prisma.product.count();
  const zoneCount = await prisma.deliveryZone.count();
  console.log(`Seeding finished. Created ${toCreate.length} new products (total products: ${totalCount}, delivery zones: ${zoneCount}).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
