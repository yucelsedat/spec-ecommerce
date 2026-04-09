import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Admin user
  const passwordHash = await bcrypt.hash("admin1234", 12);
  await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      email: "admin@example.com",
      passwordHash,
      role: "ADMIN",
    },
  });

  // 10 sample products — idempotent: skip if name already exists
  const products = [
    {
      name: "Running Shoes",
      description: "Lightweight and breathable running shoes for all terrains.",
      price: "89.99",
      imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
      stock: 25,
    },
    {
      name: "Wireless Headphones",
      description: "Over-ear noise-cancelling headphones with 30h battery life.",
      price: "149.00",
      imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800",
      stock: 15,
    },
    {
      name: "Leather Wallet",
      description: "Slim genuine leather bifold wallet with RFID protection.",
      price: "39.95",
      imageUrl: "https://images.unsplash.com/photo-1627123424574-724758594e93?w=800",
      stock: 50,
    },
    {
      name: "Stainless Steel Water Bottle",
      description: "Insulated 750ml bottle keeps drinks cold for 24h.",
      price: "27.50",
      imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=800",
      stock: 100,
    },
    {
      name: "Yoga Mat",
      description: "Non-slip 6mm thick eco-friendly yoga mat with carrying strap.",
      price: "45.00",
      imageUrl: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800",
      stock: 30,
    },
    {
      name: "Mechanical Keyboard",
      description: "TKL mechanical keyboard with Cherry MX Blue switches.",
      price: "119.99",
      imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=800",
      stock: 10,
    },
    {
      name: "Ceramic Coffee Mug",
      description: "Handcrafted 350ml ceramic mug, microwave and dishwasher safe.",
      price: "18.00",
      imageUrl: "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=800",
      stock: 75,
    },
    {
      name: "Backpack",
      description: "30L waterproof daypack with laptop sleeve and USB charging port.",
      price: "65.00",
      imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800",
      stock: 20,
    },
    {
      name: "Sunglasses",
      description: "Polarized UV400 protection sunglasses with lightweight frame.",
      price: "55.00",
      imageUrl: "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=800",
      stock: 0,
    },
    {
      name: "Desk Lamp",
      description: "LED desk lamp with adjustable brightness and USB charging port.",
      price: "34.99",
      imageUrl: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800",
      stock: 40,
    },
  ];

  for (const product of products) {
    const existing = await prisma.product.findFirst({ where: { name: product.name } });
    if (!existing) {
      await prisma.product.create({ data: product });
    }
  }

  // Categories — idempotent upsert
  const electronics = await prisma.category.upsert({
    where: { slug: "electronics" },
    update: {},
    create: { name: "Electronics", slug: "electronics", description: "Gadgets and tech accessories" },
  });

  const sports = await prisma.category.upsert({
    where: { slug: "sports" },
    update: {},
    create: { name: "Sports", slug: "sports", description: "Fitness and outdoor gear" },
  });

  const featured = await prisma.category.upsert({
    where: { slug: "featured" },
    update: {},
    create: { name: "Featured", slug: "featured", description: "Editor picks" },
  });

  // Assign categories to products (connect — safe to run multiple times)
  const headphones = await prisma.product.findFirst({ where: { name: "Wireless Headphones" } });
  const keyboard = await prisma.product.findFirst({ where: { name: "Mechanical Keyboard" } });
  const deskLamp = await prisma.product.findFirst({ where: { name: "Desk Lamp" } });
  const shoes = await prisma.product.findFirst({ where: { name: "Running Shoes" } });
  const yogaMat = await prisma.product.findFirst({ where: { name: "Yoga Mat" } });
  const backpack = await prisma.product.findFirst({ where: { name: "Backpack" } });

  if (headphones) {
    await prisma.product.update({
      where: { id: headphones.id },
      data: { categories: { connect: [{ id: electronics.id }, { id: featured.id }] } },
    });
  }
  if (keyboard) {
    await prisma.product.update({
      where: { id: keyboard.id },
      data: { categories: { connect: [{ id: electronics.id }] } },
    });
  }
  if (deskLamp) {
    await prisma.product.update({
      where: { id: deskLamp.id },
      data: { categories: { connect: [{ id: electronics.id }] } },
    });
  }
  if (shoes) {
    await prisma.product.update({
      where: { id: shoes.id },
      data: { categories: { connect: [{ id: sports.id }, { id: featured.id }] } },
    });
  }
  if (yogaMat) {
    await prisma.product.update({
      where: { id: yogaMat.id },
      data: { categories: { connect: [{ id: sports.id }] } },
    });
  }
  if (backpack) {
    await prisma.product.update({
      where: { id: backpack.id },
      data: { categories: { connect: [{ id: sports.id }, { id: featured.id }] } },
    });
  }

  console.log("Seed complete: 1 admin user + 10 products + 3 categories");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
