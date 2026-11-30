const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('../models/User');
const Listing = require('../models/Listing');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const usersData = [
  {
    name: 'Rahul Sharma',
    email: 'rahul.sharma@rvu.edu.in',
    password: 'password123',
    campus: 'RV University, Bengaluru',
    role: 'student',
  },
  {
    name: 'Ananya Iyer',
    email: 'ananya.iyer@rvu.edu.in',
    password: 'password123',
    campus: 'RV University, Bengaluru',
    role: 'student',
  },
  {
    name: 'Vikram Mehta',
    email: 'vikram.mehta@rvu.edu.in',
    password: 'password123',
    campus: 'RV University, Bengaluru',
    role: 'student',
  },
];

const listingsData = [
  {
    title: 'Casio FX-991EX ClassWiz Scientific Calculator',
    description: 'Original Casio ClassWiz calculator in excellent working condition with protective slide-on cover. Perfect for engineering mathematics, physics, and university semester exams.',
    price: 750,
    category: 'Calculators',
    condition: 'Like New',
    imageUrl: '/items/casio-fx991ex.jpg',
    campus: 'RV University, Bengaluru',
    status: 'available',
  },
  {
    title: 'Higher Engineering Mathematics by B.S. Grewal (44th Ed)',
    description: 'Standard textbook for Semester 1 and 2 engineering calculus, matrices, and differential equations. No missing pages, minimal pencil markings inside.',
    price: 450,
    category: 'Books',
    condition: 'Good',
    imageUrl: '/items/engineering-mathematics.jpg',
    campus: 'RV University, Bengaluru',
    status: 'available',
  },
  {
    title: 'Data Structures and Algorithms in C++ (Kanetkar)',
    description: 'Comprehensive guide covering linked lists, trees, graphs, sorting, and dynamic programming with solved interview problems.',
    price: 380,
    category: 'Books',
    condition: 'Like New',
    imageUrl: '/items/dsa-cpp.jpg',
    campus: 'RV University, Bengaluru',
    status: 'available',
  },
  {
    title: 'Arduino Uno R3 Ultimate Starter Kit with 30+ Sensors',
    description: 'Complete IoT & electronics lab kit including Arduino Uno, ultrasonic sensor, LCD module, breadboard, jumper wires, servo motor, and resistor pack.',
    price: 1200,
    category: 'Electronics',
    condition: 'New',
    imageUrl: '/items/arduino-uno-r3.jpg',
    campus: 'RV University, Bengaluru',
    status: 'available',
  },
  {
    title: '100% Pure Cotton Lab Coat (White, Size L)',
    description: 'Standard unisex white laboratory coat required for chemistry, biology, and materials science lab sessions. Clean and freshly washed.',
    price: 280,
    category: 'Lab Equipment',
    condition: 'Good',
    imageUrl: '/items/white-lab-coat.jpg',
    campus: 'RV University, Bengaluru',
    status: 'available',
  },
  {
    title: 'Engineering Mini Drafter with Sheet Clips & Scale Set',
    description: 'Omega mini drafter for engineering graphics with precision rotating arm, drafting sheet clips, set squares, and drawing tube canister.',
    price: 650,
    category: 'Lab Equipment',
    condition: 'Good',
    imageUrl: '/items/engineering-mini-drafter.jpg',
    campus: 'RV University, Bengaluru',
    status: 'pending_confirmation',
  },
  {
    title: 'Ergonomic Mesh Study Chair with Armrests',
    description: 'Comfortable breathable mesh chair with adjustable height and lumbar support. Ideal for hostel rooms and long coding study sessions.',
    price: 1850,
    category: 'Furniture',
    condition: 'Good',
    imageUrl: '/items/mesh-study-chair.jpg',
    campus: 'RV University, Bengaluru',
    status: 'available',
  },
  {
    title: 'Mechanical Gaming & Typing Keyboard (Blue Switches)',
    description: 'Compact 87-key tactile mechanical keyboard with customizable RGB backlighting and detachable braided USB-C cable.',
    price: 1100,
    category: 'Electronics',
    condition: 'Like New',
    imageUrl: '/items/mechanical-keyboard.jpg',
    campus: 'RV University, Bengaluru',
    status: 'sold',
    sellerConfirmed: true,
  },
  {
    title: 'Texas Instruments TI-84 Plus Graphing Calculator',
    description: 'Pre-loaded with calculus, statistics, and matrix manipulation software. High-contrast screen with rechargeable battery pack.',
    price: 3200,
    category: 'Calculators',
    condition: 'Good',
    imageUrl: '/items/ti84-plus.jpg',
    campus: 'RV University, Bengaluru',
    status: 'available',
  },
  {
    title: 'Classmate Premium Spiral Notebooks (Pack of 4)',
    description: 'Unused 300-page single ruled spiral notebooks with thick 70 GSM paper plus bonus highlighter pack.',
    price: 190,
    category: 'Stationery',
    condition: 'New',
    imageUrl: '/items/spiral-notebooks.jpg',
    campus: 'RV University, Bengaluru',
    status: 'sold',
    sellerConfirmed: true,
  },
  {
    title: 'Digital Multimeter with Test Probes & 9V Battery',
    description: 'Compact digital multimeter for measuring AC/DC voltage, resistance, diode test, and continuity buzzer. Essential for hardware projects.',
    price: 420,
    category: 'Electronics',
    condition: 'Like New',
    imageUrl: '/items/digital-multimeter.jpg',
    campus: 'RV University, Bengaluru',
    status: 'available',
  },
  {
    title: 'Operating System Concepts (10th Edition - Silberschatz)',
    description: 'The definitive operating systems textbook covering processes, threads, CPU scheduling, synchronization, deadlocks, and virtual memory.',
    price: 550,
    category: 'Books',
    condition: 'Good',
    imageUrl: '/items/operating-system-concepts.png',
    campus: 'RV University, Bengaluru',
    status: 'available',
  },
];

const seedDatabase = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campuscart';
    await mongoose.connect(mongoUri);
    console.log('[Seed] Connected to MongoDB at:', mongoUri);

    // Clear existing collections
    await User.deleteMany({});
    await Listing.deleteMany({});
    console.log('[Seed] Cleared existing Users and Listings.');

    // Create 3 RV University users
    const createdUsers = [];
    for (const userData of usersData) {
      const user = await User.create(userData);
      createdUsers.push(user);
    }
    console.log(`[Seed] Created ${createdUsers.length} RV University student accounts.`);

    // Distribute listings among the 3 users with realistic enquiries and purchase history
    const createdListings = [];
    for (let i = 0; i < listingsData.length; i++) {
      const assignedSeller = createdUsers[i % createdUsers.length];
      const otherBuyer1 = createdUsers[(i + 1) % createdUsers.length];
      const otherBuyer2 = createdUsers[(i + 2) % createdUsers.length];

      const enquiries = [];
      if (i % 2 === 0) {
        enquiries.push({
          user: otherBuyer1._id,
          name: otherBuyer1.name,
          email: otherBuyer1.email,
        });
      }
      if (i % 3 === 0) {
        enquiries.push({
          user: otherBuyer2._id,
          name: otherBuyer2.name,
          email: otherBuyer2.email,
        });
      }

      const itemPayload = {
        ...listingsData[i],
        seller: assignedSeller._id,
        enquiries,
      };

      if (listingsData[i].status === 'pending_confirmation' || listingsData[i].status === 'sold') {
        itemPayload.buyer = otherBuyer1._id;
      }

      const listing = await Listing.create(itemPayload);
      createdListings.push(listing);
    }
    console.log(`[Seed] Successfully seeded ${createdListings.length} RV University listings!`);

    console.log('\n--- 3 RV University Student Credentials ---');
    createdUsers.forEach((u) => {
      console.log(`Name: ${u.name} | Email: ${u.email} | Password: password123 | Campus: ${u.campus}`);
    });
    console.log('-------------------------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]:', error);
    process.exit(1);
  }
};

seedDatabase();
