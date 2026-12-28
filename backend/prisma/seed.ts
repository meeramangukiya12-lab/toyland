/**
 * Seeds the ToyLand database with categories, toys, demo users, reviews and sample orders.
 * WARNING: this clears existing store data first. Run with `npm run db:seed`.
 */
import { PrismaClient, type OrderStatus, type PaymentMethod } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Small deterministic random generator so every seed produces the same data.
let state = 20261223;
function rand() {
  state = (state * 1664525 + 1013904223) % 4294967296;
  return state / 4294967296;
}
const pick = <T,>(items: readonly T[]) => items[Math.floor(rand() * items.length)];
const between = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const categories = [
  { key: "plush", name: "Plush & Cuddly", emoji: "🧸", color: "#FFD6E0", description: "Soft, squishy friends for hugs, naps and bedtime stories." },
  { key: "building", name: "Building & Blocks", emoji: "🧱", color: "#FFE8B3", description: "Stack, snap and build anything little imaginations can dream up." },
  { key: "vehicles", name: "Vehicles & RC", emoji: "🚗", color: "#C9E9FF", description: "Zoom, race and fly with cars, trains, trucks and drones." },
  { key: "dolls", name: "Dolls & Playsets", emoji: "🏰", color: "#E8DCFF", description: "Dollhouses, castles, kitchens and endless role-play adventures." },
  { key: "puzzles", name: "Puzzles & Games", emoji: "🧩", color: "#D4F5E9", description: "Brain-teasing, giggle-inducing fun for the whole family." },
  { key: "arts", name: "Arts & Crafts", emoji: "🎨", color: "#FFE0CC", description: "Paint, draw, mold and create colorful masterpieces." },
  { key: "outdoor", name: "Outdoor Play", emoji: "🪁", color: "#D9F7C7", description: "Sunshine fun with kites, balls, scooters and backyard games." },
  { key: "stem", name: "STEM & Science", emoji: "🔬", color: "#CFF4FF", description: "Curious minds experiment, code, explore and discover." },
] as const;

type CategoryKey = (typeof categories)[number]["key"];

interface SeedProduct {
  name: string;
  category: CategoryKey;
  emoji: string;
  color: string;
  price: number;
  compareAt?: number;
  stock: number;
  age: "0-2" | "3-5" | "6-8" | "9-12" | "13+";
  brand: string;
  featured?: boolean;
  description: string;
}

const products: SeedProduct[] = [
  // Plush & Cuddly
  { name: "Barnaby the Cuddle Bear", category: "plush", emoji: "🧸", color: "#FFD6E0", price: 24.99, compareAt: 29.99, stock: 40, age: "0-2", brand: "Snuggle Co.", featured: true,
    description: "Meet Barnaby, the huggable honey-brown bear with a velvety-soft coat and a heart-shaped nose. Filled with hypoallergenic fluff and finished with embroidered eyes, he is safe from day one and machine washable for all the adventures to come." },
  { name: "Sparkle Unicorn Plush", category: "plush", emoji: "🦄", color: "#F3D9FF", price: 19.99, stock: 35, age: "3-5", brand: "Snuggle Co.", featured: true,
    description: "A dreamy pastel unicorn with a shimmering golden horn, a rainbow mane to brush and braid, and the softest minky fabric. Perfect for tea parties, sleepovers and magical bedtime stories." },
  { name: "Pip the Sleepy Bunny", category: "plush", emoji: "🐰", color: "#FFE4EC", price: 16.99, stock: 50, age: "0-2", brand: "Snuggle Co.",
    description: "Pip has extra-long floppy ears, a cotton-tail pom-pom and a gentle weighted bottom that helps little ones settle down. A wonderful first friend and baby-shower favorite." },
  { name: "Dino Dan Plush T-Rex", category: "plush", emoji: "🦖", color: "#D7F5D0", price: 21.99, compareAt: 25.99, stock: 4, age: "3-5", brand: "Snuggle Co.",
    description: "Rawr! Dino Dan is a friendly, squishy T-Rex with soft felt spikes and a big goofy grin. Tough enough for stomping adventures, soft enough for cuddles." },

  // Building & Blocks
  { name: "Rainbow Magnetic Tiles (60 pcs)", category: "building", emoji: "🧲", color: "#FFE8B3", price: 49.99, compareAt: 64.99, stock: 28, age: "3-5", brand: "BrickBuddies", featured: true,
    description: "Sixty translucent tiles in candy colors that click together with strong, fully sealed magnets. Build towers, castles and rockets that glow when the sunshine pours through." },
  { name: "Castle Builder Brick Set", category: "building", emoji: "🏰", color: "#FFE1A8", price: 59.99, stock: 18, age: "6-8", brand: "BrickBuddies",
    description: "Over 500 compatible bricks to build a royal castle with a working drawbridge, secret door and two towers. Includes knights, a friendly dragon and an illustrated step-by-step guide." },
  { name: "Wooden Stacking Rainbow", category: "building", emoji: "🌈", color: "#FFF0C2", price: 27.99, stock: 30, age: "0-2", brand: "TinyTown",
    description: "Seven smooth arches of sustainably sourced beech wood, finished with non-toxic water-based paints. Stack it, balance it, turn it into a tunnel or a bridge: open-ended play at its best." },
  { name: "Space Station Builder Kit", category: "building", emoji: "🚀", color: "#E0E7FF", price: 74.99, compareAt: 89.99, stock: 12, age: "9-12", brand: "BrickBuddies", featured: true,
    description: "Launch into orbit with a 780-piece modular space station: docking shuttle, rotating solar panels, astronaut crew and a light-up command module. Combines into one giant display model." },

  // Vehicles & RC
  { name: "Turbo Racer RC Car", category: "vehicles", emoji: "🏎️", color: "#C9E9FF", price: 39.99, compareAt: 49.99, stock: 25, age: "6-8", brand: "ZoomKids", featured: true,
    description: "A zippy remote-control racer with rubber all-terrain tires, LED headlights and a rechargeable USB battery. Reaches 15 km/h and drifts like a pro on any floor." },
  { name: "Choo-Choo Wooden Train Set", category: "vehicles", emoji: "🚂", color: "#FFD9C2", price: 44.99, stock: 15, age: "3-5", brand: "TinyTown",
    description: "A 52-piece wooden railway with a figure-eight track, rising bridge, tunnel and magnetic carriages. Compatible with most wooden track systems, so the line can keep growing." },
  { name: "Sky Hopper Mini Drone", category: "vehicles", emoji: "🚁", color: "#D6EAFF", price: 54.99, stock: 3, age: "9-12", brand: "ZoomKids",
    description: "An easy-to-fly mini drone with altitude hold, one-key takeoff and landing, and protective propeller guards. Do flips with a tap and race friends around the backyard." },
  { name: "Monster Truck Mud Crusher", category: "vehicles", emoji: "🛻", color: "#E2F0CB", price: 29.99, stock: 22, age: "6-8", brand: "ZoomKids",
    description: "Big wheels, bouncy suspension and a friction motor that roars across carpets, sandpits and garden paths. Built tough for jumps, crashes and endless vroom-vrooms." },

  // Dolls & Playsets
  { name: "Sunny Meadow Dollhouse", category: "dolls", emoji: "🏡", color: "#E8DCFF", price: 89.99, compareAt: 109.99, stock: 8, age: "3-5", brand: "TinyTown", featured: true,
    description: "A three-story wooden dollhouse with an elevator, rooftop garden, working doorbell and 24 pieces of furniture. Open on one side so several friends can play together." },
  { name: "Royal Princess Dress-Up Set", category: "dolls", emoji: "👑", color: "#FFE3F1", price: 32.99, stock: 28, age: "3-5", brand: "TinyTown",
    description: "Everything for a royal day: a twirly tulle gown, sparkly tiara, star wand and soft-sole slippers. Fits ages 3 to 6 and washes beautifully after the grand ball." },
  { name: "Little Chef Play Kitchen", category: "dolls", emoji: "🧁", color: "#FFEFD6", price: 79.99, stock: 10, age: "3-5", brand: "TinyTown",
    description: "A charming play kitchen with a clicking oven knob, light-up hob, pretend sink and 18 play-food accessories. Inspire budding chefs to whip up imaginary feasts." },
  { name: "Adventure Pirate Ship Playset", category: "dolls", emoji: "⛵", color: "#CFE8FF", price: 64.99, stock: 14, age: "6-8", brand: "TinyTown",
    description: "Ahoy! A floating pirate ship with a working cannon, treasure chest, plank to walk and four swashbuckling crew figures. Ready for bathtub and living-room voyages alike." },

  // Puzzles & Games
  { name: "World Map Floor Puzzle (48 pcs)", category: "puzzles", emoji: "🗺️", color: "#D4F5E9", price: 22.99, stock: 30, age: "6-8", brand: "BrainyBox",
    description: "A giant 90 cm floor puzzle illustrated with animals, landmarks and oceans from around the globe. Thick, wipe-clean pieces make geography a hands-on adventure." },
  { name: "Giggle Gator Board Game", category: "puzzles", emoji: "🐊", color: "#DDF7D4", price: 19.99, stock: 40, age: "3-5", brand: "BrainyBox", featured: true,
    description: "Press the gator's teeth one by one, but watch out: one of them makes it snap! A suspenseful, giggle-packed game for 2 to 4 players that is over in minutes and played again instantly." },
  { name: "Dice Dash Family Game", category: "puzzles", emoji: "🎲", color: "#FFE6E6", price: 17.99, stock: 26, age: "6-8", brand: "BrainyBox",
    description: "Roll, race and strategize in this fast-paced dice game that sneaks in math practice. Easy to learn, endlessly replayable, and perfect for family game night." },
  { name: "Wooden Chess & Checkers Set", category: "puzzles", emoji: "♟️", color: "#F0E6D8", price: 34.99, stock: 20, age: "9-12", brand: "BrainyBox",
    description: "A handsome folding board with hand-finished wooden pieces for both chess and checkers. Includes a kid-friendly rules booklet with tips to start thinking like a grandmaster." },

  // Arts & Crafts
  { name: "Mega Crayon & Marker Studio (120 pcs)", category: "arts", emoji: "🖍️", color: "#FFE0CC", price: 29.99, compareAt: 36.99, stock: 33, age: "3-5", brand: "ColorPop", featured: true,
    description: "A portable art studio packed with washable crayons, markers, colored pencils, oil pastels and a sketch pad, all organized in a sturdy carry case with a handle." },
  { name: "Watercolor Wonder Paint Kit", category: "arts", emoji: "🎨", color: "#FFE6F0", price: 18.99, stock: 24, age: "6-8", brand: "ColorPop",
    description: "Twenty-four vibrant, non-toxic watercolor cakes, three brushes, a mixing palette and thick watercolor paper. Includes a beginner guide to blending, splatter and salt effects." },
  { name: "Sweet Treats Modeling Dough Set", category: "arts", emoji: "🍦", color: "#FFF1D6", price: 14.99, stock: 45, age: "3-5", brand: "ColorPop",
    description: "Twelve tubs of soft, scented modeling dough plus cutters, rollers and an ice-cream press. Create sundaes, cupcakes and rainbow sprinkles; it stays squishy for months." },
  { name: "Friendship Bracelet Studio", category: "arts", emoji: "🧶", color: "#F9DDF5", price: 21.99, stock: 19, age: "9-12", brand: "ColorPop",
    description: "A complete bracelet-making kit with a rotating loom, 40 colors of embroidery thread, letter beads and charms. Make up to 30 bracelets to share with your best friends." },

  // Outdoor Play
  { name: "Rainbow Dragon Kite", category: "outdoor", emoji: "🪁", color: "#D9F7C7", price: 17.99, stock: 27, age: "6-8", brand: "SunnyDays",
    description: "A dazzling 2-meter rainbow dragon with a flowing tail that lifts easily even in a light breeze. Ripstop fabric and a smooth-wind handle make it a breeze for beginners." },
  { name: "Kick-Off Soccer Goal Set", category: "outdoor", emoji: "⚽", color: "#E3F6D2", price: 39.99, stock: 16, age: "6-8", brand: "SunnyDays", featured: true,
    description: "Two pop-up goals that open in seconds, a size-3 soccer ball, a pump and cones for drills. Folds flat into a carry bag for park days and trips to grandma's." },
  { name: "Zippy 3-Wheel Scooter", category: "outdoor", emoji: "🛴", color: "#FFF3B8", price: 49.99, compareAt: 59.99, stock: 16, age: "3-5", brand: "SunnyDays",
    description: "A lean-to-steer scooter with light-up wheels, an extra-wide deck and four height settings that grow with your rider. Smooth, stable and seriously fun." },
  { name: "Glow Flyer Disc", category: "outdoor", emoji: "🥏", color: "#CFF6EA", price: 12.99, stock: 38, age: "9-12", brand: "SunnyDays",
    description: "A soft-edge flying disc with built-in LEDs for glowing evening games of catch. Floats beautifully, lands gently and lights up in six color modes." },

  // STEM & Science
  { name: "Junior Scientist Lab Kit", category: "stem", emoji: "🧪", color: "#CFF4FF", price: 36.99, stock: 21, age: "9-12", brand: "LabLittles", featured: true,
    description: "Thirty safe, mess-friendly experiments: grow crystals, make slime, build a lava lamp and test pH with cabbage juice. Includes goggles, test tubes and an illustrated lab journal." },
  { name: "Star Gazer Telescope", category: "stem", emoji: "🔭", color: "#DCD9FF", price: 69.99, compareAt: 84.99, stock: 9, age: "9-12", brand: "LabLittles",
    description: "A real 70 mm refractor telescope with two eyepieces, an adjustable tripod and a glow-in-the-dark star map. See the craters of the Moon and the rings of Saturn from your backyard." },
  { name: "Robo Buddy Coding Robot", category: "stem", emoji: "🤖", color: "#D8F0FF", price: 79.99, stock: 11, age: "6-8", brand: "LabLittles", featured: true,
    description: "Robo Buddy follows lines, dances, avoids obstacles and responds to screen-free coding cards. Graduate to the free block-coding app when your little engineer is ready for more." },
  { name: "Volcano Eruption Science Kit", category: "stem", emoji: "🌋", color: "#FFDCD1", price: 24.99, stock: 0, age: "6-8", brand: "LabLittles",
    description: "Sculpt and paint your own volcano, then make it erupt again and again with fizzy colored lava. Learn how real volcanoes work with the included fact cards." },
];

const customers = [
  { name: "Ava Thompson", email: "ava@example.com" },
  { name: "Liam Carter", email: "liam@example.com" },
  { name: "Sofia Patel", email: "sofia@example.com" },
  { name: "Noah Kim", email: "noah@example.com" },
  { name: "Mia Rodriguez", email: "mia@example.com" },
  { name: "Ethan Brooks", email: "ethan@example.com" },
];

const reviewTexts: Record<number, string[]> = {
  5: [
    "My kids absolutely love this! It's been played with every single day since it arrived.",
    "Fantastic quality and so much fun. Worth every penny, we're buying another as a gift.",
    "Beautifully made and arrived quickly. The smile on my daughter's face says it all!",
    "Best toy purchase this year. Keeps my son busy for hours and it's really sturdy.",
  ],
  4: [
    "Really lovely toy, great colors and well made. Slightly smaller than I expected.",
    "Great value and lots of fun. Took a few minutes to set up but the kids adore it.",
    "Very happy with this. Solid build and my twins share it (mostly) without arguing!",
  ],
  3: ["Nice toy overall, but the packaging was a bit tricky to open."],
};

const addresses = [
  { city: "Portland", state: "OR", postalCode: "97205" },
  { city: "Austin", state: "TX", postalCode: "73301" },
  { city: "Denver", state: "CO", postalCode: "80202" },
  { city: "Boston", state: "MA", postalCode: "02108" },
  { city: "Seattle", state: "WA", postalCode: "98101" },
];

async function main() {
  console.log("🧹 Clearing existing data...");
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.review.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.subscriber.deleteMany();
  await prisma.user.deleteMany();

  console.log("👤 Creating users...");
  const admin = await prisma.user.create({
    data: { name: "Toy Admin", email: "admin@toyland.com", password: await bcrypt.hash("Admin@123", 10), role: "ADMIN" },
  });
  const customerPassword = await bcrypt.hash("Customer@123", 10);
  const demo = await prisma.user.create({
    data: { name: "Jamie Rivera", email: "customer@toyland.com", password: customerPassword },
  });
  const shoppers = [demo];
  for (const c of customers) {
    shoppers.push(await prisma.user.create({ data: { ...c, password: customerPassword } }));
  }

  console.log("🗂️  Creating categories...");
  const categoryIds = new Map<CategoryKey, string>();
  for (const [index, c] of categories.entries()) {
    const created = await prisma.category.create({
      data: { name: c.name, slug: slugify(c.name), emoji: c.emoji, color: c.color, description: c.description, sortOrder: index },
    });
    categoryIds.set(c.key, created.id);
  }

  console.log("🧸 Creating toys...");
  const now = Date.now();
  const createdProducts = [];
  for (const [index, p] of products.entries()) {
    createdProducts.push(
      await prisma.product.create({
        data: {
          name: p.name,
          slug: slugify(p.name),
          description: p.description,
          priceCents: Math.round(p.price * 100),
          compareAtCents: p.compareAt ? Math.round(p.compareAt * 100) : null,
          stock: p.stock,
          emoji: p.emoji,
          color: p.color,
          ageGroup: p.age,
          brand: p.brand,
          featured: p.featured ?? false,
          categoryId: categoryIds.get(p.category)!,
          // Stagger creation dates so "newest" sorting is meaningful.
          createdAt: new Date(now - index * 36 * 60 * 60 * 1000),
        },
      }),
    );
  }

  console.log("⭐ Writing reviews...");
  for (const product of createdProducts) {
    const reviewers = [...shoppers].sort(() => rand() - 0.5).slice(0, between(1, 4));
    for (const reviewer of reviewers) {
      const rating = pick([5, 5, 5, 4, 4, 3]);
      await prisma.review.create({
        data: {
          rating,
          comment: pick(reviewTexts[rating]),
          userId: reviewer.id,
          productId: product.id,
          createdAt: new Date(now - between(1, 40) * 24 * 60 * 60 * 1000),
        },
      });
    }
    const agg = await prisma.review.aggregate({ where: { productId: product.id }, _avg: { rating: true }, _count: true });
    await prisma.product.update({
      where: { id: product.id },
      data: { rating: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviewCount: agg._count },
    });
  }

  console.log("📦 Creating sample orders...");
  const inStock = createdProducts.filter((p) => p.stock > 0);
  for (let i = 0; i < 28; i++) {
    const customer = pick(shoppers);
    const daysAgo = between(0, 20);
    const createdAt = new Date(now - daysAgo * 24 * 60 * 60 * 1000 - between(0, 20) * 60 * 60 * 1000);
    const status: OrderStatus =
      daysAgo > 10 ? pick(["DELIVERED", "DELIVERED", "DELIVERED", "CANCELLED"] as const)
      : daysAgo > 4 ? pick(["SHIPPED", "DELIVERED", "PROCESSING"] as const)
      : pick(["PENDING", "PENDING", "PROCESSING"] as const);

    const chosen = [...inStock].sort(() => rand() - 0.5).slice(0, between(1, 3));
    const lines = chosen.map((p) => ({
      productId: p.id,
      name: p.name,
      emoji: p.emoji,
      color: p.color,
      image: null,
      priceCents: p.priceCents,
      quantity: between(1, 2),
    }));
    const subtotalCents = lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0);
    const shippingCents = subtotalCents >= 5000 ? 0 : 499;
    const address = pick(addresses);

    await prisma.order.create({
      data: {
        orderNumber: `TL-${(100000 + i * 7919).toString(36).toUpperCase()}${String(i).padStart(2, "0")}`,
        userId: customer.id,
        status,
        paymentMethod: pick(["CASH_ON_DELIVERY", "CARD_ON_DELIVERY"] as PaymentMethod[]),
        subtotalCents,
        shippingCents,
        totalCents: subtotalCents + shippingCents,
        shippingName: customer.name,
        shippingPhone: `555-01${String(between(10, 99))}`,
        shippingLine1: `${between(10, 980)} Maple Street`,
        shippingCity: address.city,
        shippingState: address.state,
        shippingPostalCode: address.postalCode,
        shippingCountry: "United States",
        createdAt,
        updatedAt: createdAt,
        items: { create: lines },
      },
    });
  }

  await prisma.subscriber.create({ data: { email: "hello@example.com" } });

  console.log("\n✅ Seed complete!");
  console.log(`   Admin login:    ${admin.email} / Admin@123`);
  console.log(`   Customer login: ${demo.email} / Customer@123`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
