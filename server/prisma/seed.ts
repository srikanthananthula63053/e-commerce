import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { slugify } from '../src/utils/slugify';
import { buildProductImageUrl } from '../src/utils/productImageUrl';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

interface CategorySeed {
  name: string;
  children?: string[];
}

const categorySeeds: CategorySeed[] = [
  { name: 'Electronics', children: ['Laptops', 'Phones', 'Earbuds'] },
  { name: 'Clothing', children: ['Men', 'Women'] },
  { name: 'Home & Kitchen' },
  { name: 'Books' },
  { name: 'Sports & Outdoors' },
  { name: 'Beauty & Personal Care' },
  { name: 'Groceries' },
];

interface ProductSeed {
  name: string;
  description: string;
  price: string;
  stock: number;
  category: string; // category name (must match a seeded category, parent or child)
  variants?: { name: string; value: string; priceDelta?: string }[];
}

const productSeeds: ProductSeed[] = [
  // Laptops
  {
    name: 'Aurora 14 Ultrabook',
    description: 'A 14-inch ultrabook with a 12-hour battery and a fanless design.',
    price: '1099.00',
    stock: 25,
    category: 'Laptops',
  },
  {
    name: 'Forge 16 Creator Laptop',
    description: 'A 16-inch creator laptop with a color-accurate display and discrete GPU.',
    price: '1899.00',
    stock: 12,
    category: 'Laptops',
  },
  {
    name: 'Voyager Chromebook 11',
    description: 'A lightweight 11-inch Chromebook built for students.',
    price: '329.00',
    stock: 40,
    category: 'Laptops',
  },
  // Phones
  {
    name: 'Nova X5 Smartphone',
    description: 'A 5G smartphone with a 6.5-inch OLED display and triple camera.',
    price: '799.00',
    stock: 60,
    category: 'Phones',
    variants: [
      { name: 'Storage', value: '128GB' },
      { name: 'Storage', value: '256GB', priceDelta: '100.00' },
    ],
  },
  {
    name: 'Pulse Mini Phone',
    description: 'A compact Android phone with a 5.4-inch display and all-day battery.',
    price: '449.00',
    stock: 55,
    category: 'Phones',
  },
  {
    name: 'Ridge Rugged Phone',
    description: 'A drop-proof, water-resistant phone built for outdoor work.',
    price: '599.00',
    stock: 20,
    category: 'Phones',
  },
  // Men's clothing
  {
    name: "Men's Merino Wool Sweater",
    description: 'A breathable merino wool crewneck sweater.',
    price: '89.00',
    stock: 70,
    category: 'Men',
    variants: [
      { name: 'Size', value: 'S' },
      { name: 'Size', value: 'M' },
      { name: 'Size', value: 'L' },
      { name: 'Size', value: 'XL' },
    ],
  },
  {
    name: "Men's Slim Fit Chinos",
    description: 'Stretch-cotton chinos with a tailored, slim fit.',
    price: '59.00',
    stock: 90,
    category: 'Men',
  },
  {
    name: "Men's Trail Running Jacket",
    description: 'A packable, windproof jacket for trail running.',
    price: '129.00',
    stock: 35,
    category: 'Men',
  },
  // Women's clothing
  {
    name: "Women's Wrap Midi Dress",
    description: 'A flowing midi dress with a flattering wrap silhouette.',
    price: '79.00',
    stock: 65,
    category: 'Women',
    variants: [
      { name: 'Size', value: 'XS' },
      { name: 'Size', value: 'S' },
      { name: 'Size', value: 'M' },
      { name: 'Size', value: 'L' },
    ],
  },
  {
    name: "Women's High-Rise Leggings",
    description: 'Squat-proof, high-rise leggings with side pockets.',
    price: '54.00',
    stock: 100,
    category: 'Women',
  },
  {
    name: "Women's Wool Blend Coat",
    description: 'A tailored wool-blend coat for cold weather.',
    price: '189.00',
    stock: 22,
    category: 'Women',
  },
  // Home & Kitchen
  {
    name: '12-Piece Non-Stick Cookware Set',
    description: 'A durable non-stick cookware set with tempered glass lids.',
    price: '149.00',
    stock: 30,
    category: 'Home & Kitchen',
  },
  {
    name: 'Precision Pour-Over Coffee Kettle',
    description: 'A gooseneck kettle for consistent pour-over coffee.',
    price: '39.00',
    stock: 80,
    category: 'Home & Kitchen',
  },
  {
    name: '8-Quart Programmable Slow Cooker',
    description: 'A large-capacity slow cooker with programmable timers.',
    price: '69.00',
    stock: 45,
    category: 'Home & Kitchen',
  },
  {
    name: 'Bamboo Cutting Board Set',
    description: 'A set of three sustainably sourced bamboo cutting boards.',
    price: '34.00',
    stock: 75,
    category: 'Home & Kitchen',
  },
  // Books
  {
    name: 'The Silent Orchard',
    description: 'A literary novel about three generations of an orchard-tending family.',
    price: '18.00',
    stock: 120,
    category: 'Books',
  },
  {
    name: 'Systems That Scale',
    description: 'A practical guide to designing systems that grow with demand.',
    price: '32.00',
    stock: 85,
    category: 'Books',
  },
  {
    name: 'The Fermentation Kitchen',
    description: 'A home cook’s guide to fermenting vegetables, grains, and dairy.',
    price: '24.00',
    stock: 60,
    category: 'Books',
  },
  {
    name: 'Atlas of Forgotten Rivers',
    description: 'An illustrated atlas of rivers that have changed course or vanished.',
    price: '28.00',
    stock: 40,
    category: 'Books',
  },
  // Sports & Outdoors
  {
    name: '2-Person Backpacking Tent',
    description: 'An ultralight, freestanding tent for 3-season backpacking.',
    price: '219.00',
    stock: 28,
    category: 'Sports & Outdoors',
  },
  {
    name: 'Adjustable Dumbbell Set',
    description: 'A space-saving dumbbell set adjustable from 5 to 52.5 lbs per hand.',
    price: '349.00',
    stock: 15,
    category: 'Sports & Outdoors',
  },
  {
    name: 'Insulated Steel Water Bottle',
    description: 'A 32oz insulated bottle that keeps drinks cold for 24 hours.',
    price: '29.00',
    stock: 150,
    category: 'Sports & Outdoors',
  },
  {
    name: 'All-Terrain Trail Running Shoes',
    description: 'Grippy, cushioned trail shoes for technical terrain.',
    price: '124.00',
    stock: 50,
    category: 'Sports & Outdoors',
    variants: [
      { name: 'Size', value: '9' },
      { name: 'Size', value: '10' },
      { name: 'Size', value: '11' },
    ],
  },
  {
    name: 'Foldable Kayak Paddle',
    description: 'A lightweight, four-piece paddle that packs into a small bag.',
    price: '89.00',
    stock: 33,
    category: 'Sports & Outdoors',
  },
  // Beauty & Personal Care
  {
    name: 'Vitamin C Brightening Serum',
    description: 'A daily serum formulated to even skin tone and brighten complexion.',
    price: '38.00',
    stock: 90,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Argan Oil Hair Repair Mask',
    description: 'A deep-conditioning hair mask for damaged or color-treated hair.',
    price: '22.00',
    stock: 100,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Mineral Sunscreen SPF 50',
    description: 'A lightweight, reef-safe mineral sunscreen for daily wear.',
    price: '19.00',
    stock: 130,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Electric Sonic Toothbrush',
    description: 'A rechargeable sonic toothbrush with three cleaning modes.',
    price: '49.00',
    stock: 70,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Charcoal Detox Face Mask',
    description: 'A clay and charcoal mask that draws out impurities.',
    price: '16.00',
    stock: 110,
    category: 'Beauty & Personal Care',
  },

  // --- 20 products per category, brand-diverse, added on request ---

  // Phones (20)
  {
    name: 'Apple iPhone 15',
    description:
      "Apple's latest iPhone with a 6.1-inch Super Retina XDR display and A16 Bionic chip.",
    price: '799.00',
    stock: 60,
    category: 'Phones',
  },
  {
    name: 'Apple iPhone 15 Pro Max',
    description:
      'The top-tier iPhone with a titanium frame, A17 Pro chip, and 5x telephoto camera.',
    price: '1199.00',
    stock: 30,
    category: 'Phones',
  },
  {
    name: 'Samsung Galaxy S24',
    description:
      'A flagship Android phone with a 6.2-inch Dynamic AMOLED display and AI-powered camera.',
    price: '799.00',
    stock: 55,
    category: 'Phones',
  },
  {
    name: 'Samsung Galaxy Z Flip 5',
    description: 'A foldable phone with a compact clamshell design and a large cover screen.',
    price: '999.00',
    stock: 25,
    category: 'Phones',
  },
  {
    name: 'Google Pixel 8',
    description:
      "Google's flagship phone with the Tensor G3 chip and class-leading computational photography.",
    price: '699.00',
    stock: 45,
    category: 'Phones',
  },
  {
    name: 'Google Pixel 8 Pro',
    description:
      'The premium Pixel with a 6.7-inch display, telephoto lens, and Gemini AI features.',
    price: '999.00',
    stock: 20,
    category: 'Phones',
  },
  {
    name: 'OnePlus 12',
    description:
      'A fast-charging flagship with a Snapdragon 8 Gen 3 chip and Hasselblad-tuned cameras.',
    price: '799.00',
    stock: 35,
    category: 'Phones',
  },
  {
    name: 'Xiaomi 14',
    description: 'A compact flagship with Leica optics and a 4610mAh battery.',
    price: '749.00',
    stock: 30,
    category: 'Phones',
  },
  {
    name: 'Motorola Edge 40',
    description: 'A slim mid-range phone with a curved pOLED display and 68W fast charging.',
    price: '449.00',
    stock: 50,
    category: 'Phones',
  },
  {
    name: 'Sony Xperia 1 V',
    description: 'A pro-grade camera phone with a 4K OLED display and dedicated shutter button.',
    price: '1099.00',
    stock: 15,
    category: 'Phones',
  },
  {
    name: 'Nokia G42',
    description: 'An affordable, repairable Android phone built for everyday reliability.',
    price: '229.00',
    stock: 70,
    category: 'Phones',
  },
  {
    name: 'Oppo Find X7',
    description: 'A photography-focused flagship with a Hasselblad-tuned periscope zoom lens.',
    price: '899.00',
    stock: 20,
    category: 'Phones',
  },
  {
    name: 'Vivo X100',
    description: 'A flagship phone with a Zeiss-branded camera system and a Dimensity chip.',
    price: '849.00',
    stock: 18,
    category: 'Phones',
  },
  {
    name: 'Asus ROG Phone 8',
    description:
      'A gaming phone with a 165Hz display, active cooling, and dedicated trigger buttons.',
    price: '999.00',
    stock: 20,
    category: 'Phones',
  },
  {
    name: 'Honor Magic 6',
    description: 'A flagship with an AI-enhanced camera and an ultra-bright outdoor display.',
    price: '799.00',
    stock: 22,
    category: 'Phones',
  },
  {
    name: 'Realme 12 Pro',
    description: 'A mid-range phone with a periscope telephoto camera at a budget price.',
    price: '399.00',
    stock: 60,
    category: 'Phones',
  },
  {
    name: 'Nothing Phone 2a',
    description: 'A distinctive transparent-backed phone with the signature Glyph Interface.',
    price: '349.00',
    stock: 45,
    category: 'Phones',
  },
  {
    name: 'ZTE Axon 60',
    description: 'A value flagship with a large battery and fast wired charging.',
    price: '499.00',
    stock: 25,
    category: 'Phones',
  },
  {
    name: 'Huawei Mate 60',
    description: 'A flagship phone with satellite connectivity and a high-resolution main camera.',
    price: '899.00',
    stock: 15,
    category: 'Phones',
  },
  {
    name: 'Sony Xperia 10 V',
    description: 'A compact mid-range phone with a 21:9 cinematic display.',
    price: '499.00',
    stock: 30,
    category: 'Phones',
  },

  // Earbuds (20)
  {
    name: 'Apple AirPods Pro 2',
    description: 'Active noise cancellation earbuds with adaptive audio and USB-C charging.',
    price: '249.00',
    stock: 80,
    category: 'Earbuds',
  },
  {
    name: 'Apple AirPods 3',
    description: 'Open-fit wireless earbuds with spatial audio support.',
    price: '169.00',
    stock: 70,
    category: 'Earbuds',
  },
  {
    name: 'Samsung Galaxy Buds3 Pro',
    description: 'Premium earbuds with intelligent ANC and a blade-style ergonomic fit.',
    price: '249.00',
    stock: 50,
    category: 'Earbuds',
  },
  {
    name: 'Sony WF-1000XM5',
    description: 'Industry-leading noise cancellation earbuds with rich, detailed sound.',
    price: '299.00',
    stock: 40,
    category: 'Earbuds',
  },
  {
    name: 'Bose QuietComfort Ultra Earbuds',
    description: 'Immersive spatial audio earbuds with class-leading noise cancellation.',
    price: '299.00',
    stock: 35,
    category: 'Earbuds',
  },
  {
    name: 'Jabra Elite 10',
    description: 'Comfort-first earbuds with Dolby Atmos and strong ANC performance.',
    price: '229.00',
    stock: 45,
    category: 'Earbuds',
  },
  {
    name: 'Beats Fit Pro',
    description: 'Secure-fit true wireless earbuds with adaptive noise cancellation.',
    price: '199.00',
    stock: 55,
    category: 'Earbuds',
  },
  {
    name: 'Sennheiser Momentum True Wireless 4',
    description: 'Audiophile-grade earbuds tuned for balanced, detailed sound.',
    price: '299.00',
    stock: 25,
    category: 'Earbuds',
  },
  {
    name: 'JBL Tour Pro 2',
    description: 'Earbuds with a smart charging case featuring a built-in touchscreen.',
    price: '249.00',
    stock: 30,
    category: 'Earbuds',
  },
  {
    name: 'Anker Soundcore Liberty 4',
    description: 'Affordable earbuds with heart-rate sensing and strong ANC.',
    price: '99.00',
    stock: 90,
    category: 'Earbuds',
  },
  {
    name: 'Google Pixel Buds Pro',
    description: 'Earbuds with silent-seal ANC and seamless Android integration.',
    price: '199.00',
    stock: 40,
    category: 'Earbuds',
  },
  {
    name: 'Skullcandy Rail',
    description: 'Budget-friendly true wireless earbuds with punchy bass.',
    price: '49.00',
    stock: 100,
    category: 'Earbuds',
  },
  {
    name: 'Bang & Olufsen Beoplay EX',
    description: 'Premium earbuds with an aluminum finish and audiophile tuning.',
    price: '349.00',
    stock: 15,
    category: 'Earbuds',
  },
  {
    name: 'Nothing Ear',
    description: 'Transparent-design earbuds with a customizable EQ and solid ANC.',
    price: '149.00',
    stock: 60,
    category: 'Earbuds',
  },
  {
    name: 'Razer Hammerhead Pro HD',
    description: 'Low-latency gaming earbuds tuned for competitive play.',
    price: '99.00',
    stock: 50,
    category: 'Earbuds',
  },
  {
    name: 'Shure Aonic Free',
    description: 'Studio-quality earbuds built for critical listening.',
    price: '179.00',
    stock: 20,
    category: 'Earbuds',
  },
  {
    name: 'Audio-Technica ATH-CKS50TW',
    description: 'Bass-forward wireless earbuds with a long battery life.',
    price: '129.00',
    stock: 35,
    category: 'Earbuds',
  },
  {
    name: 'Marshall Motif II ANC',
    description: 'Iconic Marshall styling with punchy sound and solid ANC.',
    price: '199.00',
    stock: 25,
    category: 'Earbuds',
  },
  {
    name: 'Grado GT220',
    description: 'Open-backed true wireless earbuds with a natural, airy soundstage.',
    price: '259.00',
    stock: 15,
    category: 'Earbuds',
  },
  {
    name: 'Amazon Echo Buds',
    description: 'Alexa built-in earbuds with active noise reduction.',
    price: '79.00',
    stock: 60,
    category: 'Earbuds',
  },

  // Laptops (20)
  {
    name: 'Apple MacBook Air 15',
    description: 'A thin, fanless 15-inch laptop powered by the Apple M3 chip.',
    price: '1299.00',
    stock: 25,
    category: 'Laptops',
  },
  {
    name: 'Apple MacBook Pro 14',
    description: 'A pro laptop with the M3 Pro chip and a mini-LED Liquid Retina XDR display.',
    price: '1999.00',
    stock: 15,
    category: 'Laptops',
  },
  {
    name: 'Dell XPS 13',
    description: 'A compact ultrabook with a nearly borderless InfinityEdge display.',
    price: '999.00',
    stock: 30,
    category: 'Laptops',
  },
  {
    name: 'Dell Inspiron 15',
    description: 'An everyday 15-inch laptop built for productivity and value.',
    price: '649.00',
    stock: 40,
    category: 'Laptops',
  },
  {
    name: 'HP Spectre x360',
    description: 'A convertible 2-in-1 laptop with a gem-cut design and an OLED display option.',
    price: '1449.00',
    stock: 18,
    category: 'Laptops',
  },
  {
    name: 'HP Pavilion 14',
    description: 'A lightweight everyday laptop with a full-HD display.',
    price: '599.00',
    stock: 45,
    category: 'Laptops',
  },
  {
    name: 'Lenovo ThinkPad X1 Carbon',
    description: 'A business ultrabook with a legendary keyboard and MIL-SPEC durability.',
    price: '1599.00',
    stock: 20,
    category: 'Laptops',
  },
  {
    name: 'Lenovo Legion 5 Pro',
    description: 'A high-refresh gaming laptop with a color-accurate QHD display.',
    price: '1399.00',
    stock: 18,
    category: 'Laptops',
  },
  {
    name: 'Asus ZenBook 14 OLED',
    description: 'A slim laptop with a vivid OLED display and all-day battery life.',
    price: '899.00',
    stock: 30,
    category: 'Laptops',
  },
  {
    name: 'Asus ROG Zephyrus G14',
    description: 'A compact gaming laptop with serious performance in a small chassis.',
    price: '1599.00',
    stock: 15,
    category: 'Laptops',
  },
  {
    name: 'Acer Swift Go 14',
    description: 'A lightweight laptop with a bright OLED display at a mid-range price.',
    price: '749.00',
    stock: 35,
    category: 'Laptops',
  },
  {
    name: 'Microsoft Surface Laptop 6',
    description: 'A premium Windows laptop with an NPU for on-device AI features.',
    price: '1299.00',
    stock: 20,
    category: 'Laptops',
  },
  {
    name: 'Razer Blade 15',
    description: 'A premium gaming laptop with a CNC aluminum chassis and RTX graphics.',
    price: '2399.00',
    stock: 10,
    category: 'Laptops',
  },
  {
    name: 'MSI Stealth 16',
    description: 'A slim gaming laptop with a high-refresh mini-LED display.',
    price: '2199.00',
    stock: 10,
    category: 'Laptops',
  },
  {
    name: 'Samsung Galaxy Book4 Pro',
    description: 'An AMOLED-equipped ultrabook with deep Galaxy ecosystem integration.',
    price: '1449.00',
    stock: 15,
    category: 'Laptops',
  },
  {
    name: 'LG Gram 17',
    description: 'A 17-inch laptop that weighs under 3 pounds thanks to a magnesium alloy body.',
    price: '1499.00',
    stock: 12,
    category: 'Laptops',
  },
  {
    name: 'Framework Laptop 13',
    description: 'A modular, fully repairable laptop with swappable ports.',
    price: '999.00',
    stock: 20,
    category: 'Laptops',
  },
  {
    name: 'Gigabyte Aorus 15',
    description: 'A performance gaming laptop with a fast 240Hz display.',
    price: '1699.00',
    stock: 10,
    category: 'Laptops',
  },
  {
    name: 'Huawei MateBook X Pro',
    description: 'A premium ultrabook with a 3:2 touchscreen display.',
    price: '1399.00',
    stock: 8,
    category: 'Laptops',
  },
  {
    name: 'Google Chromebook Plus',
    description: 'An affordable Chromebook with a full-HD webcam and Gemini AI features.',
    price: '399.00',
    stock: 40,
    category: 'Laptops',
  },

  // Beauty Products (20) — filed under the existing "Beauty & Personal Care" category
  {
    name: "L'Oréal Revitalift Anti-Wrinkle Cream",
    description: 'An anti-aging face cream formulated with Pro-Retinol to smooth fine lines.',
    price: '18.00',
    stock: 100,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Neutrogena Hydro Boost Water Gel',
    description: 'A lightweight, oil-free moisturizer with hyaluronic acid.',
    price: '22.00',
    stock: 120,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'CeraVe Moisturizing Cream',
    description: "A ceramide-rich cream that restores the skin's protective barrier.",
    price: '17.00',
    stock: 150,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'The Ordinary Niacinamide 10% + Zinc 1%',
    description: 'A high-strength serum that targets blemishes and congestion.',
    price: '12.00',
    stock: 130,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Olay Regenerist Micro-Sculpting Cream',
    description: 'An anti-aging moisturizer with amino-peptides and hyaluronic acid.',
    price: '29.00',
    stock: 90,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Nivea Soft Moisturizing Cream',
    description: 'A light, refreshing all-over moisturizer for face, hands, and body.',
    price: '8.00',
    stock: 160,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Maybelline SuperStay Matte Ink Lipstick',
    description: 'A long-wearing liquid lipstick with a bold matte finish.',
    price: '10.00',
    stock: 140,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Clinique Dramatically Different Moisturizing Lotion',
    description: 'A dermatologist-developed lotion that strengthens the skin barrier.',
    price: '34.00',
    stock: 70,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Estée Lauder Advanced Night Repair Serum',
    description: 'A nightly repair serum that targets visible signs of aging.',
    price: '78.00',
    stock: 40,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Dove Deep Moisture Body Wash',
    description: 'A gentle, moisturizing body wash with NutriumMoisture technology.',
    price: '7.00',
    stock: 180,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Garnier Micellar Cleansing Water',
    description: 'An all-in-one makeup remover and cleanser for sensitive skin.',
    price: '9.00',
    stock: 150,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Aveeno Daily Moisturizing Lotion',
    description: 'An oat-based lotion that moisturizes skin for 24 hours.',
    price: '11.00',
    stock: 140,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Cetaphil Gentle Skin Cleanser',
    description: 'A dermatologist-recommended, fragrance-free daily cleanser.',
    price: '14.00',
    stock: 160,
    category: 'Beauty & Personal Care',
  },
  {
    name: "Burt's Bees Beeswax Lip Balm",
    description: 'A moisturizing lip balm made with natural beeswax and botanical oils.',
    price: '4.00',
    stock: 200,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Pantene Pro-V Repair Shampoo',
    description: 'A repairing shampoo that strengthens damaged hair.',
    price: '9.00',
    stock: 130,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Head & Shoulders Classic Clean Shampoo',
    description: 'An anti-dandruff shampoo that leaves hair clean and flake-free.',
    price: '8.00',
    stock: 130,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Colgate Total Whitening Toothpaste',
    description: 'A whitening toothpaste that fights plaque, cavities, and bad breath.',
    price: '5.00',
    stock: 200,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Oral-B iO Series 6 Electric Toothbrush',
    description: 'A smart electric toothbrush with real-time pressure sensing.',
    price: '149.00',
    stock: 45,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Gillette Fusion5 ProGlide Razor',
    description: 'A 5-blade razor engineered for a close, comfortable shave.',
    price: '12.00',
    stock: 120,
    category: 'Beauty & Personal Care',
  },
  {
    name: 'Philips Norelco Multigroom Trimmer',
    description: 'An all-in-one trimmer for beard, hair, and body grooming.',
    price: '39.00',
    stock: 60,
    category: 'Beauty & Personal Care',
  },

  // Groceries (20)
  {
    name: "Kellogg's Corn Flakes",
    description: 'A classic breakfast cereal made from crispy toasted corn flakes.',
    price: '4.00',
    stock: 200,
    category: 'Groceries',
  },
  {
    name: 'Nestlé KitKat Chocolate Bar',
    description: 'A crispy wafer bar covered in smooth milk chocolate.',
    price: '2.00',
    stock: 300,
    category: 'Groceries',
  },
  {
    name: 'Heinz Tomato Ketchup',
    description: 'The classic tomato ketchup made from vine-ripened tomatoes.',
    price: '4.00',
    stock: 220,
    category: 'Groceries',
  },
  {
    name: 'Kraft Mac & Cheese',
    description: 'A quick and easy stovetop macaroni and cheese dinner.',
    price: '2.00',
    stock: 250,
    category: 'Groceries',
  },
  {
    name: 'General Mills Cheerios',
    description: 'A whole-grain oat cereal with no artificial flavors or colors.',
    price: '5.00',
    stock: 180,
    category: 'Groceries',
  },
  {
    name: 'Quaker Old Fashioned Oats',
    description: '100% whole-grain rolled oats for a hearty breakfast.',
    price: '5.00',
    stock: 190,
    category: 'Groceries',
  },
  {
    name: 'Del Monte Diced Peaches',
    description: 'Sweet diced peaches packed in 100% fruit juice.',
    price: '3.00',
    stock: 160,
    category: 'Groceries',
  },
  {
    name: "Campbell's Chicken Noodle Soup",
    description: 'A comforting classic soup with tender chicken and egg noodles.',
    price: '2.00',
    stock: 220,
    category: 'Groceries',
  },
  {
    name: 'Barilla Penne Pasta',
    description: 'Classic durum wheat penne pasta, cooked al dente in minutes.',
    price: '3.00',
    stock: 200,
    category: 'Groceries',
  },
  {
    name: 'Lavazza Qualità Oro Ground Coffee',
    description: 'A smooth, medium-roast ground coffee blend from Italy.',
    price: '12.00',
    stock: 90,
    category: 'Groceries',
  },
  {
    name: 'Ferrero Nutella Hazelnut Spread',
    description: 'A creamy spread made with hazelnuts and cocoa.',
    price: '6.00',
    stock: 170,
    category: 'Groceries',
  },
  {
    name: 'Lindt Excellence Dark Chocolate',
    description: 'A 70% cocoa dark chocolate bar with a smooth, intense flavor.',
    price: '4.00',
    stock: 200,
    category: 'Groceries',
  },
  {
    name: 'Coca-Cola Classic 12-Pack',
    description: 'The original refreshing cola, in a 12-pack of cans.',
    price: '7.00',
    stock: 150,
    category: 'Groceries',
  },
  {
    name: 'Pepsi Cola 12-Pack',
    description: 'A bold, refreshing cola in a convenient 12-pack of cans.',
    price: '7.00',
    stock: 150,
    category: 'Groceries',
  },
  {
    name: 'Tropicana Pure Premium Orange Juice',
    description: '100% pure-squeezed orange juice, not from concentrate.',
    price: '6.00',
    stock: 120,
    category: 'Groceries',
  },
  {
    name: "Hershey's Milk Chocolate Bar",
    description: 'The classic creamy milk chocolate candy bar.',
    price: '2.00',
    stock: 300,
    category: 'Groceries',
  },
  {
    name: 'Betty Crocker Chocolate Cake Mix',
    description: 'An easy-to-bake, rich chocolate cake mix.',
    price: '3.00',
    stock: 160,
    category: 'Groceries',
  },
  {
    name: 'McCormick Ground Cinnamon',
    description: 'Premium ground cinnamon for baking and cooking.',
    price: '5.00',
    stock: 140,
    category: 'Groceries',
  },
  {
    name: 'Tyson Frozen Chicken Nuggets',
    description: 'Fully cooked, breaded chicken breast nuggets.',
    price: '8.00',
    stock: 100,
    category: 'Groceries',
  },
  {
    name: "Uncle Ben's Ready Rice",
    description: 'Pre-cooked long grain rice, ready in 90 seconds.',
    price: '3.00',
    stock: 180,
    category: 'Groceries',
  },

  // Books (20) — publisher named alongside the title, as the closest analogue to "brand"
  {
    name: 'Pride and Prejudice (Penguin Classics)',
    description:
      "Jane Austen's beloved novel of manners, marriage, and wit, published by Penguin Classics.",
    price: '12.00',
    stock: 100,
    category: 'Books',
  },
  {
    name: 'The Midnight Library (Penguin Random House)',
    description: 'A novel about all the lives you could have lived, from Penguin Random House.',
    price: '17.00',
    stock: 80,
    category: 'Books',
  },
  {
    name: 'Atomic Habits (HarperCollins)',
    description:
      'A practical guide to building good habits and breaking bad ones, from HarperCollins.',
    price: '19.00',
    stock: 90,
    category: 'Books',
  },
  {
    name: 'The Silent Patient (Simon & Schuster)',
    description: 'A gripping psychological thriller, published by Simon & Schuster.',
    price: '16.00',
    stock: 70,
    category: 'Books',
  },
  {
    name: 'The Night Circus (Macmillan)',
    description: 'A dazzling fantasy novel set in a mysterious traveling circus, from Macmillan.',
    price: '15.00',
    stock: 60,
    category: 'Books',
  },
  {
    name: '1984 (Vintage Books)',
    description: "George Orwell's dystopian classic, published by Vintage Books.",
    price: '14.00',
    stock: 110,
    category: 'Books',
  },
  {
    name: "Harry Potter and the Sorcerer's Stone (Bloomsbury)",
    description: 'The first book in the beloved Harry Potter series, from Bloomsbury.',
    price: '13.00',
    stock: 130,
    category: 'Books',
  },
  {
    name: 'Mistborn: The Final Empire (Tor Books)',
    description: 'An epic fantasy novel of rebellion and magic, published by Tor Books.',
    price: '18.00',
    stock: 55,
    category: 'Books',
  },
  {
    name: 'Percy Jackson and the Lightning Thief (Scholastic)',
    description: 'The first Percy Jackson adventure, from Scholastic.',
    price: '11.00',
    stock: 100,
    category: 'Books',
  },
  {
    name: 'The Goldfinch (Knopf)',
    description: 'A Pulitzer Prize-winning novel spanning decades and continents, from Knopf.',
    price: '20.00',
    stock: 40,
    category: 'Books',
  },
  {
    name: 'Educated: A Memoir (Crown Publishing)',
    description: 'A powerful memoir about family, education, and self-invention, from Crown.',
    price: '18.00',
    stock: 65,
    category: 'Books',
  },
  {
    name: 'Designing Data-Intensive Applications (O’Reilly Media)',
    description: 'A deep technical guide to building reliable, scalable systems, from O’Reilly.',
    price: '45.00',
    stock: 35,
    category: 'Books',
  },
  {
    name: 'Python Crash Course (No Starch Press)',
    description: 'A hands-on, beginner-friendly introduction to Python, from No Starch Press.',
    price: '35.00',
    stock: 50,
    category: 'Books',
  },
  {
    name: 'Grokking Algorithms (Manning Publications)',
    description: 'An illustrated, accessible guide to algorithms, from Manning.',
    price: '32.00',
    stock: 40,
    category: 'Books',
  },
  {
    name: 'Sapiens: A Brief History of Humankind (Basic Books)',
    description: 'A sweeping look at the history of our species, from Basic Books.',
    price: '22.00',
    stock: 75,
    category: 'Books',
  },
  {
    name: 'Where the Crawdads Sing (Riverhead Books)',
    description: 'A coming-of-age mystery set in the marshes of North Carolina, from Riverhead.',
    price: '16.00',
    stock: 90,
    category: 'Books',
  },
  {
    name: 'The Da Vinci Code (Doubleday)',
    description: 'A fast-paced thriller of secrets and symbols, published by Doubleday.',
    price: '15.00',
    stock: 85,
    category: 'Books',
  },
  {
    name: 'The Catcher in the Rye (Little, Brown)',
    description: "J.D. Salinger's classic coming-of-age novel, from Little, Brown.",
    price: '13.00',
    stock: 95,
    category: 'Books',
  },
  {
    name: 'The Fellowship of the Ring (Houghton Mifflin)',
    description: 'The first volume of The Lord of the Rings trilogy, from Houghton Mifflin.',
    price: '17.00',
    stock: 60,
    category: 'Books',
  },
  {
    name: 'Never Let Me Go (Faber & Faber)',
    description: 'A haunting novel about memory, love, and mortality, from Faber & Faber.',
    price: '15.00',
    stock: 45,
    category: 'Books',
  },
];

async function main() {
  console.log('Seeding admin and test customer accounts...');
  const adminPasswordHash = await bcrypt.hash('AdminPass123!', 12);
  const customerPasswordHash = await bcrypt.hash('CustomerPass123!', 12);

  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      passwordHash: adminPasswordHash,
      name: 'Admin User',
      role: 'ADMIN',
    },
  });

  await prisma.user.upsert({
    where: { email: 'customer@example.com' },
    update: {},
    create: {
      email: 'customer@example.com',
      passwordHash: customerPasswordHash,
      name: 'Test Customer',
      role: 'CUSTOMER',
    },
  });

  console.log('Seeding categories...');
  const categoryIdByName = new Map<string, string>();

  for (const cat of categorySeeds) {
    const parent = await prisma.category.upsert({
      where: { slug: slugify(cat.name) },
      update: {},
      create: { name: cat.name, slug: slugify(cat.name) },
    });
    categoryIdByName.set(cat.name, parent.id);

    for (const childName of cat.children ?? []) {
      const child = await prisma.category.upsert({
        where: { slug: slugify(childName) },
        update: { parentId: parent.id },
        create: { name: childName, slug: slugify(childName), parentId: parent.id },
      });
      categoryIdByName.set(childName, child.id);
    }
  }

  console.log(`Seeding ${productSeeds.length} products...`);
  let position = 0;
  for (const p of productSeeds) {
    const categoryId = categoryIdByName.get(p.category);
    if (!categoryId) {
      throw new Error(`Unknown category "${p.category}" for product "${p.name}"`);
    }

    const slug = slugify(p.name);
    const sku = `SKU-${slug.toUpperCase().slice(0, 20)}-${String(position).padStart(3, '0')}`;

    const product = await prisma.product.upsert({
      where: { slug },
      update: {},
      create: {
        name: p.name,
        slug,
        description: p.description,
        price: p.price,
        sku,
        stock: p.stock,
        categoryId,
        images: {
          create: [
            {
              url: buildProductImageUrl(p.category, p.name),
              position: 0,
            },
          ],
        },
        variants: p.variants
          ? {
              create: p.variants.map((v) => ({
                name: v.name,
                value: v.value,
                priceDelta: v.priceDelta ?? '0.00',
                stock: Math.max(1, Math.floor(p.stock / p.variants!.length)),
              })),
            }
          : undefined,
      },
    });

    void product;
    position += 1;
  }

  console.log('Seed complete.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
