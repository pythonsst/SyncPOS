// Generate 1000 realistic bakery products
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const categories = {
  'Breads': {
    items: [
      'Artisan Sourdough', 'Whole Wheat', 'French Baguette', 'Multigrain', 'Rye', 'Focaccia', 'Ciabatta', 'Pita', 'Naan', 'Garlic',
      'Italian', 'Pumpernickel', 'Challah', 'Brioche', 'Pretzel', 'Bagel', 'English Muffin', 'Cornbread', 'Banana', 'Zucchini',
      'Cranberry Walnut', 'Olive', 'Rosemary', 'Sesame', 'Poppy Seed', 'Sunflower', 'Oat', 'Barley', 'Spelt', 'Quinoa',
      'Gluten-Free', 'Keto', 'Paleo', 'Vegan', 'Organic', 'Stone Ground', 'Ancient Grain', 'Sprouted', 'Fermented', 'Artisanal',
      'Country', 'Farmhouse', 'Rustic', 'Traditional', 'Classic', 'Gourmet', 'Premium', 'Signature', 'Special', 'Deluxe',
      'Mediterranean', 'European', 'German', 'French', 'Italian', 'Greek', 'Turkish', 'Middle Eastern', 'Indian', 'Asian',
      'Herb', 'Cheese', 'Onion', 'Tomato', 'Spinach', 'Jalapeño', 'Sweet Potato', 'Beet', 'Carrot', 'Pumpkin',
      'Honey Wheat', 'Maple Oat', 'Cinnamon Raisin', 'Date Walnut', 'Fig', 'Apricot', 'Cherry', 'Blueberry', 'Strawberry', 'Apple',
      'Sourdough Rye', 'Marble Rye', 'Light Rye', 'Dark Rye', 'Seeded Rye', 'Caraway Rye', 'Dill Rye', 'Onion Rye', 'Everything', 'Plain',
      'Sesame Bagel', 'Poppy Bagel', 'Everything Bagel', 'Cinnamon Raisin Bagel', 'Blueberry Bagel', 'Chocolate Chip Bagel', 'Asiago Bagel', 'Jalapeño Bagel', 'Whole Wheat Bagel', 'Pumpernickel Bagel',
      'White', 'Brown', 'Wheat', 'Grain', 'Seed', 'Nut', 'Fruit', 'Vegetable', 'Herb', 'Spice',
      'Soft', 'Crusty', 'Chewy', 'Light', 'Dense', 'Fluffy', 'Moist', 'Crispy', 'Tender', 'Fresh',
      'Morning', 'Evening', 'Daily', 'Weekly', 'Special', 'Holiday', 'Seasonal', 'Limited', 'New', 'Popular',
      'Small', 'Medium', 'Large', 'Mini', 'Giant', 'Slice', 'Loaf', 'Roll', 'Bun', 'Stick',
      'Round', 'Long', 'Twisted', 'Braided', 'Knotted', 'Shaped', 'Decorated', 'Glazed', 'Topped', 'Filled',
      'Hot', 'Warm', 'Fresh', 'Baked', 'Toasted', 'Grilled', 'Steamed', 'Fried', 'Pan', 'Oven',
      'Breakfast', 'Lunch', 'Dinner', 'Snack', 'Appetizer', 'Side', 'Main', 'Dessert', 'Tea', 'Coffee',
      'Healthy', 'Nutritious', 'Protein', 'Fiber', 'Low Fat', 'Low Carb', 'High Protein', 'Superfood', 'Antioxidant', 'Probiotic',
      'Artisan', 'Handmade', 'Traditional', 'Modern', 'Fusion', 'Creative', 'Unique', 'Signature', 'Chef\'s Special', 'House Special'
    ],
    priceRange: [25, 85],
    suffix: 'Bread'
  },
  'Cakes': {
    items: [
      'Chocolate Fudge', 'Vanilla Sponge', 'Red Velvet', 'Black Forest', 'Cheesecake', 'Carrot', 'Lemon', 'Strawberry', 'Tiramisu', 'Chocolate Truffle',
      'German Chocolate', 'Coconut', 'Pineapple Upside Down', 'Funfetti', 'Marble', 'Pound', 'Angel Food', 'Devil\'s Food', 'Hummingbird', 'Tres Leches',
      'Opera', 'Sachertorte', 'Dobos', 'Battenberg', 'Victoria Sponge', 'Madeira', 'Genoise', 'Chiffon', 'Bundt', 'Layer',
      'Birthday', 'Wedding', 'Anniversary', 'Celebration', 'Holiday', 'Christmas', 'Easter', 'Valentine\'s', 'Mother\'s Day', 'Father\'s Day',
      'Chocolate Ganache', 'Buttercream', 'Cream Cheese Frosting', 'Fondant', 'Royal Icing', 'Glaze', 'Drip', 'Naked', 'Semi-Naked', 'Decorated',
      'Mini', 'Cupcake', 'Sheet', 'Round', 'Square', 'Heart', 'Star', 'Number', 'Letter', 'Custom Shape',
      'Gluten-Free', 'Sugar-Free', 'Vegan', 'Keto', 'Paleo', 'Organic', 'Natural', 'Healthy', 'Low Calorie', 'Protein',
      'Fruit', 'Berry', 'Citrus', 'Tropical', 'Seasonal', 'Fresh', 'Dried', 'Candied', 'Preserved', 'Compote',
      'Nut', 'Almond', 'Walnut', 'Pecan', 'Hazelnut', 'Pistachio', 'Macadamia', 'Cashew', 'Peanut', 'Mixed Nut',
      'Spice', 'Cinnamon', 'Vanilla', 'Cardamom', 'Ginger', 'Nutmeg', 'Clove', 'Allspice', 'Star Anise', 'Saffron',
      'Coffee', 'Mocha', 'Espresso', 'Cappuccino', 'Latte', 'Macchiato', 'Americano', 'Turkish Coffee', 'Irish Coffee', 'Affogato',
      'Tea', 'Earl Grey', 'Matcha', 'Chai', 'Jasmine', 'Oolong', 'Green Tea', 'Black Tea', 'Herbal', 'Floral',
      'Alcohol', 'Rum', 'Brandy', 'Whiskey', 'Bourbon', 'Wine', 'Champagne', 'Liqueur', 'Bailey\'s', 'Kahlua',
      'Ice Cream', 'Mousse', 'Parfait', 'Trifle', 'Fool', 'Syllabub', 'Posset', 'Panna Cotta', 'Crème Brûlée', 'Flan',
      'Layered', 'Filled', 'Rolled', 'Stacked', 'Tiered', 'Domed', 'Molded', 'Sculpted', 'Artistic', 'Designer',
      'Classic', 'Modern', 'Vintage', 'Rustic', 'Elegant', 'Sophisticated', 'Whimsical', 'Fun', 'Colorful', 'Minimalist',
      'Rich', 'Decadent', 'Indulgent', 'Luxurious', 'Premium', 'Gourmet', 'Artisan', 'Handcrafted', 'Signature', 'Special',
      'Moist', 'Fluffy', 'Dense', 'Light', 'Airy', 'Creamy', 'Smooth', 'Silky', 'Velvety', 'Tender',
      'Sweet', 'Semi-Sweet', 'Bittersweet', 'Tart', 'Tangy', 'Zesty', 'Refreshing', 'Cooling', 'Warming', 'Comforting',
      'Single', 'Double', 'Triple', 'Quadruple', 'Multi', 'Six', 'Eight', 'Ten', 'Twelve', 'Sixteen'
    ],
    priceRange: [280, 850],
    suffix: 'Cake'
  },
  'Donuts': {
    items: [
      'Glazed', 'Chocolate', 'Strawberry', 'Boston Cream', 'Jelly', 'Old Fashioned', 'Maple Bar', 'Sprinkle', 'Coconut', 'Apple Cider',
      'Blueberry', 'Raspberry', 'Lemon', 'Orange', 'Cherry', 'Banana', 'Pineapple', 'Mango', 'Peach', 'Apricot',
      'Vanilla', 'Caramel', 'Butterscotch', 'Toffee', 'Honey', 'Cinnamon Sugar', 'Powdered Sugar', 'Plain', 'Cake', 'Yeast',
      'Filled', 'Cream', 'Custard', 'Bavarian', 'Pudding', 'Jam', 'Marmalade', 'Preserve', 'Compote', 'Curd',
      'Iced', 'Frosted', 'Dipped', 'Rolled', 'Coated', 'Dusted', 'Topped', 'Decorated', 'Fancy', 'Gourmet',
      'Mini', 'Regular', 'Large', 'Jumbo', 'Giant', 'Bite-Size', 'Donut Hole', 'Twist', 'Bar', 'Ring',
      'French Cruller', 'Churro', 'Beignet', 'Malasada', 'Pączki', 'Berliner', 'Sufganiyah', 'Oliebollen', 'Lokma', 'Gulab Jamun',
      'Gluten-Free', 'Vegan', 'Keto', 'Sugar-Free', 'Organic', 'Whole Wheat', 'Protein', 'Healthy', 'Baked', 'Air-Fried',
      'Seasonal', 'Holiday', 'Pumpkin Spice', 'Eggnog', 'Gingerbread', 'Peppermint', 'Hot Cross', 'Easter', 'Halloween', 'Christmas',
      'Nut', 'Almond', 'Walnut', 'Pecan', 'Hazelnut', 'Pistachio', 'Peanut', 'Macadamia', 'Cashew', 'Mixed Nut',
      'Chocolate Chip', 'White Chocolate', 'Dark Chocolate', 'Milk Chocolate', 'Semi-Sweet', 'Cocoa', 'Mocha', 'Espresso', 'Coffee', 'Latte',
      'Fruit Loop', 'Cereal', 'Cookie', 'Brownie', 'Cheesecake', 'Pie', 'Tart', 'Muffin', 'Croissant', 'Danish',
      'Bacon', 'Maple Bacon', 'Candied Bacon', 'Savory', 'Cheese', 'Herb', 'Spice', 'Salt', 'Sweet & Salty', 'Gourmet',
      'Fresh', 'Warm', 'Hot', 'Cold', 'Frozen', 'Thawed', 'Reheated', 'Toasted', 'Grilled', 'Fried',
      'Morning', 'Breakfast', 'Brunch', 'Afternoon', 'Evening', 'Late Night', 'Midnight', 'Anytime', 'All Day', 'Fresh Daily',
      'Classic', 'Traditional', 'Modern', 'Artisan', 'Handmade', 'Fresh Made', 'Daily Fresh', 'House Special', 'Signature', 'Premium',
      'Light', 'Fluffy', 'Dense', 'Chewy', 'Crispy', 'Soft', 'Tender', 'Moist', 'Dry', 'Perfect',
      'Sweet', 'Very Sweet', 'Mildly Sweet', 'Tart', 'Tangy', 'Rich', 'Decadent', 'Indulgent', 'Satisfying', 'Delicious',
      'Popular', 'Bestseller', 'Customer Favorite', 'Staff Pick', 'New', 'Limited Edition', 'Special', 'Unique', 'Rare', 'Exclusive',
      'Single', 'Dozen', 'Half Dozen', 'Baker\'s Dozen', 'Box', 'Assorted', 'Mixed', 'Variety', 'Sampler', 'Gift Box'
    ],
    priceRange: [18, 65],
    suffix: 'Donut'
  },
  'Pastries': {
    items: [
      'Croissant', 'Pain au Chocolat', 'Danish', 'Éclair', 'Profiterole', 'Mille-feuille', 'Tart Tatin', 'Fruit Tart', 'Palmier', 'Choux à la Crème',
      'Cannoli', 'Baklava', 'Strudel', 'Turnover', 'Puff', 'Cream Puff', 'Swan', 'Religieuse', 'Croquembouche', 'Paris-Brest',
      'Galette', 'Clafoutis', 'Frangipane', 'Bourdaloue', 'Amandine', 'Financier', 'Madeleine', 'Canelé', 'Kouign-amann', 'Brioche',
      'Viennoiserie', 'Laminated', 'Flaky', 'Buttery', 'Crispy', 'Tender', 'Light', 'Airy', 'Rich', 'Delicate',
      'Fruit', 'Berry', 'Apple', 'Pear', 'Peach', 'Apricot', 'Cherry', 'Plum', 'Strawberry', 'Raspberry',
      'Cream', 'Custard', 'Pastry Cream', 'Diplomat', 'Chiboust', 'Mousseline', 'Bavarian', 'Ganache', 'Buttercream', 'Whipped',
      'Chocolate', 'Vanilla', 'Coffee', 'Caramel', 'Hazelnut', 'Almond', 'Pistachio', 'Lemon', 'Orange', 'Rum',
      'Glazed', 'Iced', 'Dusted', 'Topped', 'Filled', 'Layered', 'Rolled', 'Twisted', 'Braided', 'Shaped',
      'Mini', 'Individual', 'Large', 'Family Size', 'Sharing', 'Petite', 'Bite-Size', 'Regular', 'Jumbo', 'Giant',
      'French', 'Italian', 'Austrian', 'German', 'Spanish', 'Portuguese', 'Greek', 'Turkish', 'Middle Eastern', 'European',
      'Classic', 'Traditional', 'Modern', 'Contemporary', 'Fusion', 'Creative', 'Artistic', 'Elegant', 'Sophisticated', 'Rustic',
      'Morning', 'Breakfast', 'Brunch', 'Afternoon', 'Tea Time', 'Dessert', 'Evening', 'Special Occasion', 'Holiday', 'Celebration',
      'Seasonal', 'Spring', 'Summer', 'Autumn', 'Winter', 'Fresh', 'Warm', 'Cold', 'Room Temperature', 'Chilled',
      'Gluten-Free', 'Vegan', 'Organic', 'Natural', 'Artisan', 'Handmade', 'Fresh Made', 'Daily Fresh', 'Premium', 'Gourmet',
      'Sweet', 'Semi-Sweet', 'Tart', 'Tangy', 'Rich', 'Light', 'Refreshing', 'Indulgent', 'Satisfying', 'Delightful',
      'Flaky', 'Crispy', 'Tender', 'Soft', 'Chewy', 'Moist', 'Dry', 'Perfect', 'Ideal', 'Excellent',
      'Popular', 'Bestseller', 'Customer Favorite', 'Chef\'s Special', 'House Special', 'Signature', 'New', 'Limited', 'Exclusive', 'Rare',
      'Single', 'Pair', 'Set', 'Assorted', 'Mixed', 'Variety', 'Selection', 'Sampler', 'Gift', 'Box',
      'Hot', 'Warm', 'Fresh', 'Baked', 'Oven Fresh', 'Just Made', 'Ready', 'Available', 'In Stock', 'Made to Order',
      'Perfect', 'Ideal', 'Best', 'Finest', 'Supreme', 'Ultimate', 'Exceptional', 'Outstanding', 'Magnificent', 'Wonderful'
    ],
    priceRange: [35, 120],
    suffix: 'Pastry'
  },
  'Sandwich': {
    items: [
      'Club', 'BLT', 'Grilled Cheese', 'Turkey', 'Ham', 'Veggie', 'Chicken', 'Tuna', 'Panini', 'Reuben',
      'Pastrami', 'Roast Beef', 'Corned Beef', 'Pulled Pork', 'BBQ', 'Meatball', 'Italian', 'Philly Cheesesteak', 'French Dip', 'Po\' Boy',
      'Submarine', 'Hoagie', 'Hero', 'Grinder', 'Wedge', 'Spukie', 'Zeppelin', 'Bomber', 'Rocket', 'Torpedo',
      'Wrap', 'Roll-Up', 'Burrito', 'Quesadilla', 'Flatbread', 'Pita Pocket', 'Bagel', 'Croissant', 'Baguette', 'Ciabatta',
      'Hot', 'Cold', 'Grilled', 'Toasted', 'Pressed', 'Melted', 'Open-Faced', 'Closed', 'Double-Decker', 'Triple-Decker',
      'Breakfast', 'Lunch', 'Dinner', 'Brunch', 'Snack', 'Light', 'Hearty', 'Filling', 'Satisfying', 'Complete',
      'Meat', 'Poultry', 'Seafood', 'Vegetarian', 'Vegan', 'Gluten-Free', 'Keto', 'Paleo', 'Healthy', 'Low-Carb',
      'Cheese', 'Swiss', 'Cheddar', 'Provolone', 'Mozzarella', 'American', 'Pepper Jack', 'Brie', 'Goat', 'Feta',
      'Lettuce', 'Tomato', 'Onion', 'Pickle', 'Cucumber', 'Sprouts', 'Avocado', 'Spinach', 'Arugula', 'Watercress',
      'Mayo', 'Mustard', 'Ketchup', 'Ranch', 'Italian', 'Vinaigrette', 'Aioli', 'Pesto', 'Hummus', 'Tzatziki',
      'Bacon', 'Ham', 'Salami', 'Pepperoni', 'Prosciutto', 'Capicola', 'Mortadella', 'Sopressata', 'Pancetta', 'Chorizo',
      'Chicken Breast', 'Chicken Thigh', 'Fried Chicken', 'Grilled Chicken', 'Rotisserie', 'Buffalo', 'Teriyaki', 'BBQ Chicken', 'Chicken Salad', 'Chicken Club',
      'Tuna Salad', 'Chicken Salad', 'Egg Salad', 'Ham Salad', 'Seafood Salad', 'Crab Salad', 'Shrimp Salad', 'Lobster Roll', 'Salmon', 'Smoked Fish',
      'Veggie Burger', 'Black Bean', 'Portobello', 'Caprese', 'Mediterranean', 'Greek', 'California', 'Garden', 'Harvest', 'Seasonal',
      'Spicy', 'Mild', 'Medium', 'Hot', 'Extra Hot', 'Sweet', 'Savory', 'Tangy', 'Zesty', 'Flavorful',
      'Fresh', 'Daily', 'Made to Order', 'Custom', 'Build Your Own', 'Signature', 'House Special', 'Chef\'s Choice', 'Popular', 'Bestseller',
      'Small', 'Regular', 'Large', 'Extra Large', 'Half', 'Whole', 'Quarter', 'Six Inch', 'Foot Long', 'Giant',
      'Artisan', 'Gourmet', 'Premium', 'Deluxe', 'Supreme', 'Ultimate', 'Special', 'Unique', 'Creative', 'Innovative',
      'Classic', 'Traditional', 'Modern', 'Contemporary', 'Fusion', 'International', 'Local', 'Regional', 'Specialty', 'Signature',
      'Quick', 'Fast', 'Ready', 'Fresh', 'Hot', 'Warm', 'Cold', 'Chilled', 'Perfect', 'Delicious'
    ],
    priceRange: [95, 280],
    suffix: 'Sandwich'
  }
};

function generateProducts() {
  const products = [];
  let idCounter = 1;

  // Generate exactly 200 products for each category
  Object.entries(categories).forEach(([category, config]) => {
    const targetCount = 200; // Exactly 200 per category
    
    for (let i = 0; i < targetCount; i++) {
      const itemIndex = i % config.items.length;
      const baseItem = config.items[itemIndex];
      
      // Add variation to avoid exact duplicates
      const variation = i >= config.items.length ? ` ${Math.floor(i / config.items.length) + 1}` : '';
      const name = `${baseItem}${variation} ${config.suffix}`;
      
      // Generate realistic price within range
      const minPrice = config.priceRange[0];
      const maxPrice = config.priceRange[1];
      const price = Math.round((minPrice + Math.random() * (maxPrice - minPrice)) * 100) / 100;
      
      // Generate ID with proper numbering
      const categoryPrefix = category.toLowerCase().replace(/s$/, '');
      const id = `${categoryPrefix}-${String(i + 1).padStart(3, '0')}`;
      
      products.push({
        id,
        name,
        price,
        category,
        description: `Premium ${name.toLowerCase()}`,
        available: Math.random() > 0.02 // 98% availability
      });
    }
  });

  return products;
}

// Generate and save products
const products = generateProducts();
const outputPath = path.join(__dirname, '../src/data/products-1000.json');

// Ensure directory exists
const dir = path.dirname(outputPath);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

fs.writeFileSync(outputPath, JSON.stringify(products, null, 2));
console.log(`✅ Generated ${products.length} products and saved to ${outputPath}`);

// Print category breakdown
const breakdown = {};
products.forEach(p => {
  breakdown[p.category] = (breakdown[p.category] || 0) + 1;
});

console.log('\n📊 Category Breakdown:');
Object.entries(breakdown).forEach(([category, count]) => {
  console.log(`  ${category}: ${count} items`);
});

console.log('\n🎯 Sample products:');
Object.keys(categories).forEach(category => {
  const sample = products.find(p => p.category === category);
  if (sample) {
    console.log(`  ${category}: ${sample.name} - ₹${sample.price}`);
  }
});
