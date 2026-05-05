import {
  db,
  categoriesTable,
  sellersTable,
  productsTable,
  productVariantsTable,
  usersTable,
  reviewsTable,
} from "@workspace/db";
import { sql } from "drizzle-orm";

const SIZES = ["UK 6", "UK 7", "UK 8", "UK 9", "UK 10", "UK 11"];
const COLORS = ["Black", "White", "Blue", "Red", "Grey"];

const categories = [
  { name: "Men's Shoes", slug: "mens" },
  { name: "Women's Shoes", slug: "womens" },
  { name: "Sports & Running", slug: "sports" },
  { name: "Casual & Lifestyle", slug: "casual" },
  { name: "Kids' Shoes", slug: "kids" },
  { name: "Formal Shoes", slug: "formal" },
  { name: "Sandals & Slippers", slug: "sandals" },
  { name: "Luxury & Designer", slug: "luxury" },
];

const sellers = [
  { name: "StepStyle Official", rating: 4.8 },
  { name: "Sports Zone India", rating: 4.5 },
  { name: "Fashion Feet", rating: 4.3 },
  { name: "Urban Kicks", rating: 4.6 },
];

const productTemplates = [
  // Nike Running
  {
    brand: "Nike",
    title: "Air Max 270 Running Shoes",
    description: "Experience all-day comfort with the Nike Air Max 270. Featuring a large Max Air heel unit, this shoe delivers exceptional cushioning for both running and casual wear.",
    highlights: ["Max Air heel unit for superior cushioning", "Engineered mesh upper for breathability", "Lightweight foam midsole", "Rubber outsole for durability", "Available in multiple colorways"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Mesh", "Occasion": "Running, Casual", "Warranty": "6 months" },
    basePrice: 12995,
    discountPercent: 20,
    images: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
    ],
    categorySlug: "sports",
  },
  {
    brand: "Nike",
    title: "React Infinity Run Flyknit 3",
    description: "The Nike React Infinity Run Flyknit 3 is built to help keep you running. More cushioning and improved upper details add up to a better ride for long-distance runners.",
    highlights: ["React foam for smooth, cushioned ride", "Flyknit upper for sock-like fit", "Wide base for stability", "Heel pull tab for easy on/off"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "React Foam", "Upper Material": "Flyknit", "Occasion": "Running", "Warranty": "6 months" },
    basePrice: 15995,
    discountPercent: 15,
    images: [
      "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=600&q=80",
      "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=600&q=80",
    ],
    categorySlug: "sports",
  },
  // Adidas
  {
    brand: "Adidas",
    title: "Ultraboost 22 Running Shoes",
    description: "Dominate long runs with the Adidas Ultraboost 22. Packed with the most responsive Boost midsole ever, these running shoes return energy with every stride.",
    highlights: ["Boost midsole for energy return", "Primeknit+ upper for a tailored fit", "Continental rubber outsole", "Linear Energy Push system", "Recycled materials"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Boost", "Upper Material": "Primeknit+", "Occasion": "Running", "Warranty": "6 months" },
    basePrice: 17999,
    discountPercent: 25,
    images: [
      "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&q=80",
      "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&q=80",
    ],
    categorySlug: "sports",
  },
  {
    brand: "Adidas",
    title: "Stan Smith Sneakers",
    description: "The iconic Adidas Stan Smith is a timeless classic. Clean, minimal design makes it the perfect everyday casual shoe for any occasion.",
    highlights: ["Leather upper for premium feel", "Iconic perforated 3-Stripes", "Rubber cupsole for comfort", "Classic tennis-inspired design"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Leather", "Occasion": "Casual", "Warranty": "6 months" },
    basePrice: 8999,
    discountPercent: 10,
    images: [
      "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=600&q=80",
      "https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=600&q=80",
    ],
    categorySlug: "casual",
  },
  // Puma
  {
    brand: "Puma",
    title: "RS-X3 Puzzle Sneakers",
    description: "The Puma RS-X3 is a bold, statement-making sneaker with chunky design and ultra-comfortable RS (Running System) midsole technology.",
    highlights: ["RS midsole technology for comfort", "Chunky silhouette design", "Layered upper construction", "Rubber outsole for grip"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "RS Foam", "Upper Material": "Mesh/Leather", "Occasion": "Casual, Streetwear", "Warranty": "6 months" },
    basePrice: 9499,
    discountPercent: 30,
    images: [
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&q=80",
      "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&q=80",
    ],
    categorySlug: "casual",
  },
  // Reebok
  {
    brand: "Reebok",
    title: "Classic Leather Sneakers",
    description: "The Reebok Classic Leather is a timeless sneaker with a clean, versatile design. Perfect for everyday casual wear with a heritage look.",
    highlights: ["Full-grain leather upper", "Low-cut design for comfort", "Memory Foam insole", "EVA midsole for cushioning"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Full-Grain Leather", "Occasion": "Casual", "Warranty": "6 months" },
    basePrice: 6999,
    discountPercent: 20,
    images: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
    ],
    categorySlug: "casual",
  },
  // New Balance
  {
    brand: "New Balance",
    title: "574 Core Sneakers",
    description: "The New Balance 574 is a classic lifestyle shoe that combines comfort and style. With its iconic silhouette and premium materials, it's a wardrobe staple.",
    highlights: ["ENCAP midsole technology", "Suede/mesh upper for breathability", "All-day comfort design", "Durable rubber outsole"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "ENCAP", "Upper Material": "Suede/Mesh", "Occasion": "Casual, Lifestyle", "Warranty": "6 months" },
    basePrice: 8499,
    discountPercent: 15,
    images: [
      "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=600&q=80",
    ],
    categorySlug: "casual",
  },
  // Formal
  {
    brand: "Clarks",
    title: "Desert Boot Suede Oxford",
    description: "The Clarks Desert Boot is a timeless classic crafted from premium suede. Perfect for both formal occasions and smart casual looks.",
    highlights: ["Premium suede upper", "Lightweight Polyurethane sole", "OrthoLite footbed for comfort", "Handcrafted in India"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "PU", "Upper Material": "Suede", "Occasion": "Formal, Smart Casual", "Warranty": "1 year" },
    basePrice: 11999,
    discountPercent: 25,
    images: [
      "https://images.unsplash.com/photo-1535043934128-cf0b28d52f95?w=600&q=80",
    ],
    categorySlug: "formal",
  },
  // Women's
  {
    brand: "Nike",
    title: "Air Force 1 '07 Women's",
    description: "The Nike Air Force 1 '07 is a classic basketball-inspired sneaker reimagined for women. Timeless design meets everyday comfort.",
    highlights: ["Leather upper for durability", "Nike Air cushioning", "Perforated toe box for breathability", "Low-top silhouette"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Leather", "Occasion": "Casual, Streetwear", "Warranty": "6 months" },
    basePrice: 8995,
    discountPercent: 10,
    images: [
      "https://images.unsplash.com/photo-1584735175315-9d5df23be2d2?w=600&q=80",
    ],
    categorySlug: "womens",
  },
  {
    brand: "Skechers",
    title: "D'Lites Chunky Sneakers Women's",
    description: "Skechers D'Lites brings you mega-chunky comfort with stylish design. Perfect for the bold fashionista who wants comfort and style in one.",
    highlights: ["Air-cooled Memory Foam insole", "Chunky platform sole", "Athletic mesh upper", "Lace-up design with side zip"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Mesh", "Occasion": "Casual, Everyday", "Warranty": "6 months" },
    basePrice: 5999,
    discountPercent: 35,
    images: [
      "https://images.unsplash.com/photo-1539109136881-3be0616acf4b?w=600&q=80",
    ],
    categorySlug: "womens",
  },
  // Kids
  {
    brand: "Adidas",
    title: "Fortarun 2.0 Kids Running Shoes",
    description: "The Adidas Fortarun 2.0 is designed for active kids. Lightweight, durable, and comfortable for all-day play and school.",
    highlights: ["Cloudfoam midsole for cushioning", "Breathable mesh upper", "Easy hook-and-loop closure", "Rubber outsole for durability"],
    specifications: { "Closure Type": "Velcro", "Sole Material": "Rubber", "Upper Material": "Mesh", "Occasion": "School, Sports, Play", "Warranty": "3 months" },
    basePrice: 3999,
    discountPercent: 20,
    images: [
      "https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=600&q=80",
    ],
    categorySlug: "kids",
  },
  // Luxury
  {
    brand: "Hush Puppies",
    title: "Bouncing Pro Leather Loafers",
    description: "Experience premium comfort with Hush Puppies' Bouncing Pro loafers. Crafted from genuine leather with superior cushioning technology.",
    highlights: ["Genuine leather upper", "Zero-G Pro foam insole", "Flexible Bounce comfort system", "BioFresh antimicrobial treatment"],
    specifications: { "Closure Type": "Slip-On", "Sole Material": "TPR", "Upper Material": "Genuine Leather", "Occasion": "Business Casual, Formal", "Warranty": "1 year" },
    basePrice: 7999,
    discountPercent: 15,
    images: [
      "https://images.unsplash.com/photo-1520639888713-7851133b1ed0?w=600&q=80",
    ],
    categorySlug: "formal",
  },
  // More trending
  {
    brand: "Converse",
    title: "Chuck Taylor All Star High Top",
    description: "The iconic Converse Chuck Taylor All Star. A cultural icon for over 100 years — the original basketball sneaker, now a fashion staple worldwide.",
    highlights: ["Canvas upper for breathability", "Medial eyelets for ventilation", "Cushioned insole", "Vulcanized rubber outsole", "High-top design for ankle support"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Canvas", "Occasion": "Casual, Streetwear", "Warranty": "6 months" },
    basePrice: 5995,
    discountPercent: 5,
    images: [
      "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&q=80",
    ],
    categorySlug: "casual",
  },
  {
    brand: "Vans",
    title: "Old Skool Skate Shoes",
    description: "The Vans Old Skool is a classic skate shoe and the first to feature the iconic Vans side stripe. A staple in the Vans family, the Old Skool is a low-top shoe with durable suede and canvas uppers.",
    highlights: ["Sturdy suede and canvas upper", "Iconic side stripe", "Vulcanized construction", "Waffle outsole for grip"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Vulcanized Rubber", "Upper Material": "Suede/Canvas", "Occasion": "Skating, Casual", "Warranty": "6 months" },
    basePrice: 6995,
    discountPercent: 12,
    images: [
      "https://images.unsplash.com/photo-1495555687398-3f50d6e79e1e?w=600&q=80",
    ],
    categorySlug: "casual",
  },
  {
    brand: "Bata",
    title: "Power Running Shoes Men's",
    description: "Bata Power running shoes are designed for serious runners who need reliable performance at an accessible price. Made for Indian feet with superior comfort.",
    highlights: ["Shock-absorbing midsole", "Breathable mesh upper", "Anti-odor lining", "Grippy rubber outsole", "Made for Indian conditions"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Mesh", "Occasion": "Running, Gym", "Warranty": "6 months" },
    basePrice: 2999,
    discountPercent: 40,
    images: [
      "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=600&q=80",
    ],
    categorySlug: "sports",
  },
  {
    brand: "Woodland",
    title: "GC Leather Causal Shoes",
    description: "Woodland's rugged yet stylish casual shoes are built for the outdoors. Premium leather construction with waterproof treatment for durability.",
    highlights: ["Full-grain leather upper", "Anti-skid rubber sole", "Padded ankle collar", "Breathable lining", "Waterproof treatment"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Full-Grain Leather", "Occasion": "Casual, Outdoor", "Warranty": "1 year" },
    basePrice: 4999,
    discountPercent: 18,
    images: [
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&q=80",
    ],
    categorySlug: "mens",
  },
  {
    brand: "Red Tape",
    title: "Casual Suede Oxford Shoes",
    description: "Red Tape's suede Oxford shoes blend classic styling with modern comfort. Perfect for the office or a smart casual evening out.",
    highlights: ["Premium suede upper", "Cushioned insole", "Lace-up closure", "Leather sole", "Contemporary styling"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Leather", "Upper Material": "Suede", "Occasion": "Casual, Office", "Warranty": "6 months" },
    basePrice: 3499,
    discountPercent: 22,
    images: [
      "https://images.unsplash.com/photo-1588361035994-295e21daa761?w=600&q=80",
    ],
    categorySlug: "mens",
  },
  {
    brand: "Campus",
    title: "Oxyfit Running Shoes",
    description: "Campus Oxyfit is engineered for everyday runners. Lightweight and responsive with superior comfort for long training sessions.",
    highlights: ["Air-fresh insole technology", "TPU support structure", "Flexible outsole", "Anti-shock midsole"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "TPU", "Upper Material": "Mesh", "Occasion": "Running, Gym", "Warranty": "6 months" },
    basePrice: 1999,
    discountPercent: 45,
    images: [
      "https://images.unsplash.com/photo-1593081891731-fda0877988da?w=600&q=80",
    ],
    categorySlug: "sports",
  },
  {
    brand: "Nike",
    title: "Dunk Low Retro Sneakers",
    description: "Originally designed for basketball in 1985, the Nike Dunk Low returns with classic color blocking and padded collars for a timeless look.",
    highlights: ["Low-cut design", "Padded ankle collar", "Forefoot and heel Air-Sole units", "Rubber outsole with pivot circles"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Leather", "Occasion": "Casual, Streetwear", "Warranty": "6 months" },
    basePrice: 8495,
    discountPercent: 0,
    images: [
      "https://images.unsplash.com/photo-1612873038289-ef0f3cce5316?w=600&q=80",
    ],
    categorySlug: "casual",
  },
  {
    brand: "Adidas",
    title: "Yeezy Foam Runner Slides",
    description: "The Adidas Yeezy Foam Runner pushes the boundaries of footwear design. Made from bio-based EVA with a unique sculptural form.",
    highlights: ["Algae-based foam construction", "Unique sculptural cutouts", "Single-piece molded construction", "Breathable design"],
    specifications: { "Closure Type": "Slip-On", "Sole Material": "EVA Foam", "Upper Material": "EVA Foam", "Occasion": "Casual, Beach, Poolside", "Warranty": "3 months" },
    basePrice: 19999,
    discountPercent: 10,
    images: [
      "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&q=80",
    ],
    categorySlug: "luxury",
  },
  {
    brand: "Crocs",
    title: "Classic Clog Sandals",
    description: "The Crocs Classic Clog — the world's most comfortable shoe. Ventilation ports add breathability and help shed water and debris.",
    highlights: ["Croslite foam cushioning", "Ventilation ports for breathability", "Pivoting heel straps", "Odor-resistant, easy to clean"],
    specifications: { "Closure Type": "Slip-On", "Sole Material": "Croslite", "Upper Material": "Croslite", "Occasion": "Casual, Beach, Garden", "Warranty": "1 year" },
    basePrice: 3495,
    discountPercent: 15,
    images: [
      "https://images.unsplash.com/photo-1530583577-71be79d826b2?w=600&q=80",
    ],
    categorySlug: "sandals",
  },
  {
    brand: "Birkenstock",
    title: "Arizona Suede Sandals",
    description: "The Birkenstock Arizona is the most iconic sandal in the world. Crafted with a genuine suede footbed that molds to the shape of your foot over time.",
    highlights: ["Genuine suede footbed", "Anatomically shaped cork-latex footbed", "Adjustable buckle straps", "EVA outsole", "Made in Germany"],
    specifications: { "Closure Type": "Buckle", "Sole Material": "EVA", "Upper Material": "Suede", "Occasion": "Casual, Everyday", "Warranty": "2 years" },
    basePrice: 9999,
    discountPercent: 20,
    images: [
      "https://images.unsplash.com/photo-1561861422-a549073e547a?w=600&q=80",
    ],
    categorySlug: "sandals",
  },
  {
    brand: "Reebok",
    title: "Nano X3 Cross Training Shoes",
    description: "The Reebok Nano X3 is built for cross-training athletes who need a shoe that can handle it all — from heavy lifting to high-intensity cardio.",
    highlights: ["Lift and Run Chassis for stability", "Flexweave upper for durability", "Floatride Energy Foam midsole", "Rubber outsole for multi-surface grip"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Flexweave", "Occasion": "Cross Training, Gym", "Warranty": "6 months" },
    basePrice: 12999,
    discountPercent: 28,
    images: [
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
    ],
    categorySlug: "sports",
  },
  {
    brand: "Under Armour",
    title: "HOVR Phantom 3 Running Shoes",
    description: "The UA HOVR Phantom 3 provides a zero-gravity feel to maintain energy return. Connected running technology tracks your run stats in real-time.",
    highlights: ["UA HOVR technology", "Energy Web compression mesh", "Map My Run connectivity", "Textile lining for comfort"],
    specifications: { "Closure Type": "Lace-Up", "Sole Material": "Rubber", "Upper Material": "Engineered Mesh", "Occasion": "Running", "Warranty": "6 months" },
    basePrice: 14999,
    discountPercent: 22,
    images: [
      "https://images.unsplash.com/photo-1607522370275-f6fd7070e3da?w=600&q=80",
    ],
    categorySlug: "sports",
  },
];

const reviewTemplates = [
  { rating: 5, title: "Absolutely love these shoes!", content: "Perfect fit, extremely comfortable, and looks great. Would definitely recommend to everyone!" },
  { rating: 4, title: "Great value for money", content: "Good quality shoes at a reasonable price. Very comfortable for daily use." },
  { rating: 5, title: "Best purchase this year", content: "These are by far the most comfortable shoes I've ever worn. The cushioning is amazing." },
  { rating: 3, title: "Decent but could be better", content: "Shoes are okay but the sizing runs a bit small. Order one size up." },
  { rating: 4, title: "Stylish and comfortable", content: "Love the design! Very lightweight and comfortable. Good for both casual and sports use." },
  { rating: 5, title: "Exceeded expectations", content: "The quality is outstanding for the price. Super comfortable from day one, no break-in period needed." },
  { rating: 2, title: "Not worth the hype", content: "Expected better quality at this price. The soles started peeling after 3 months." },
  { rating: 5, title: "Perfect running companion", content: "Excellent grip and cushioning. My times have improved since I started using these!" },
];

async function seed() {
  console.log("Seeding database...");

  // Upsert categories
  const insertedCategories = await db
    .insert(categoriesTable)
    .values(categories)
    .onConflictDoUpdate({ target: categoriesTable.slug, set: { name: sql`excluded.name` } })
    .returning();

  const categoryBySlug = new Map(insertedCategories.map((c) => [c.slug, c]));
  console.log(`Seeded ${insertedCategories.length} categories`);

  // Insert sellers
  const insertedSellers = await db
    .insert(sellersTable)
    .values(sellers)
    .onConflictDoNothing()
    .returning();

  console.log(`Seeded ${insertedSellers.length} sellers`);

  // Check existing products count
  const [{ count }] = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(productsTable);

  if (Number(count) > 0) {
    console.log(`Products already seeded (${count} found), skipping...`);
    return;
  }

  // Insert products
  for (let i = 0; i < productTemplates.length; i++) {
    const template = productTemplates[i];
    const category = categoryBySlug.get(template.categorySlug);
    const seller = insertedSellers[i % insertedSellers.length];

    if (!category) {
      console.warn(`Category not found: ${template.categorySlug}`);
      continue;
    }

    const { categorySlug, ...productData } = template;

    const [product] = await db
      .insert(productsTable)
      .values({
        ...productData,
        categoryId: category.id,
        sellerId: seller?.id ?? null,
      })
      .returning();

    // Add variants
    const variants = [];
    for (const size of SIZES) {
      for (const color of COLORS.slice(0, 3)) {
        variants.push({
          productId: product.id,
          size,
          color,
          stock: Math.floor(Math.random() * 50) + 5,
          sku: `${product.brand.toUpperCase().replace(/\s/g, "")}-${product.id}-${size.replace(" ", "")}-${color.toUpperCase()}`,
        });
      }
    }

    await db.insert(productVariantsTable).values(variants);

    // Add 2-3 reviews per product
    const numReviews = Math.floor(Math.random() * 3) + 2;
    const reviewsToInsert = reviewTemplates
      .slice(0, numReviews)
      .map((r, j) => ({
        productId: product.id,
        userId: `seed_user_${j}`,
        userName: ["Rahul S.", "Priya M.", "Amit K.", "Sneha P.", "Vikram R."][j % 5],
        ...r,
      }));

    await db.insert(reviewsTable).values(reviewsToInsert);

    console.log(`Seeded product: ${product.brand} ${product.title}`);
  }

  console.log("Seeding complete!");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
