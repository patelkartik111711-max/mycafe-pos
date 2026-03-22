require('dotenv').config();
const connectDB = require('./lib/db');
const User = require('./models/User');
const Cafe = require('./models/Cafe');
const MenuItem = require('./models/MenuItem');

const seed = async () => {
  await connectDB();
  console.log('🌱 Seeding database...');

  // Clear existing
  await User.deleteMany({});
  await Cafe.deleteMany({});
  await MenuItem.deleteMany({});

  // Create owner
  const owner = await User.create({
    name: 'Owner',
    role: 'owner',
    pin: '1234',
    emoji: '👑',
  });
  console.log('✅ Owner created (PIN: 1234)');

  // Create cafes
  const cafe1 = await Cafe.create({ name: 'My Cafe MG Road', emoji: '☕' });
  const cafe2 = await Cafe.create({ name: 'My Cafe Koramangala', emoji: '🏪' });

  // Create staff
  await User.create({ name: 'My Cafe MG Road', role: 'staff', pin: '1111', cafeId: cafe1._id, emoji: '☕' });
  await User.create({ name: 'My Cafe Koramangala', role: 'staff', pin: '2222', cafeId: cafe2._id, emoji: '🏪' });
  console.log('✅ Cafes + staff created (PINs: 1111, 2222)');

  // Seed menus
  const menuItems = [
    { name: 'Espresso', price: 80, category: 'Coffee', emoji: '☕' },
    { name: 'Cappuccino', price: 120, category: 'Coffee', emoji: '☕' },
    { name: 'Latte', price: 130, category: 'Coffee', emoji: '☕' },
    { name: 'Cold Coffee', price: 150, category: 'Coffee', emoji: '🧋' },
    { name: 'Cold Brew', price: 180, category: 'Coffee', emoji: '🧊' },
    { name: 'Masala Tea', price: 60, category: 'Tea', emoji: '🍵' },
    { name: 'Green Tea', price: 70, category: 'Tea', emoji: '🍵' },
    { name: 'Veg Sandwich', price: 120, category: 'Food', emoji: '🥪' },
    { name: 'Paneer Toast', price: 150, category: 'Food', emoji: '🍞' },
    { name: 'Croissant', price: 110, category: 'Food', emoji: '🥐' },
    { name: 'Muffin', price: 90, category: 'Food', emoji: '🧁' },
    { name: 'Mango Juice', price: 100, category: 'Drinks', emoji: '🥭' },
    { name: 'Lemonade', price: 80, category: 'Drinks', emoji: '🍋' },
    { name: 'Frappe', price: 160, category: 'Coffee', emoji: '🥤' },
  ];

  for (const [i, item] of menuItems.entries()) {
    await MenuItem.create({ ...item, cafeId: cafe1._id, sortOrder: i });
    await MenuItem.create({ ...item, cafeId: cafe2._id, sortOrder: i });
  }
  console.log('✅ Menu items seeded (14 items × 2 cafes)');

  console.log('\n🎉 Seed complete!');
  console.log('Login credentials:');
  console.log('  Owner PIN  : 1234');
  console.log('  Café 1 PIN : 1111  (My Cafe MG Road)');
  console.log('  Café 2 PIN : 2222  (My Cafe Koramangala)');
  process.exit(0);
};

seed().catch(err => { console.error(err); process.exit(1); });
