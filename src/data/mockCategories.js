/**
 * Mock category tree. The 14 top-level categories are the starting list from the
 * Martify planning document (section 2.1). Images reuse the Stitch design photos.
 * TODO: Replace with real API (GET /categories).
 */

export const categories = [
  {
    id: 'home-and-kitchen',
    name: 'Home and Kitchen',
    tagline: 'Stoneware, linens, coffee gear and warm lighting',
    image: '/images/interest_home_living.jpg',
    icon: 'chair',
    commissionRate: 0.12,
    subcategories: [
      { id: 'tableware', name: 'Ceramics and Tableware' },
      { id: 'textiles', name: 'Linens and Textiles' },
      { id: 'coffee', name: 'Coffee and Tea' },
      { id: 'lighting', name: 'Lighting' },
    ],
  },
  {
    id: 'electronics',
    name: 'Electronics',
    tagline: 'Studio headphones, speakers and desk tech',
    image: '/images/interest_electronics.jpg',
    icon: 'headphones',
    commissionRate: 0.06,
    subcategories: [
      { id: 'audio', name: 'Audio' },
      { id: 'speakers', name: 'Speakers' },
      { id: 'accessories', name: 'Accessories' },
    ],
  },
  {
    id: 'fashion-and-accessories',
    name: 'Fashion and Accessories',
    tagline: 'Full-grain leather bags and everyday staples',
    image: '/images/interest_fashion.jpg',
    icon: 'checkroom',
    commissionRate: 0.15,
    subcategories: [
      { id: 'bags', name: 'Bags and Totes' },
      { id: 'scarves', name: 'Scarves and Wraps' },
    ],
  },
  {
    id: 'appliances',
    name: 'Appliances',
    tagline: 'Kettles, small kitchen appliances and more',
    image: '/images/interest_kitchen.jpg',
    icon: 'kitchen',
    commissionRate: 0.08,
    subcategories: [{ id: 'small-appliances', name: 'Small Appliances' }],
  },
  { id: 'cleaning-equipment', name: 'Cleaning Equipment', tagline: 'Commercial and home cleaning', icon: 'cleaning_services', commissionRate: 0.1, subcategories: [] },
  { id: 'packaging-materials', name: 'Packaging Materials', tagline: 'Boxes, tape and mailers', icon: 'package_2', commissionRate: 0.1, subcategories: [] },
  { id: 'tools-and-hardware', name: 'Tools and Hardware', tagline: 'Power tools and hand tools', icon: 'construction', commissionRate: 0.1, subcategories: [] },
  { id: 'furniture', name: 'Furniture', tagline: 'Home and office furniture', icon: 'weekend', commissionRate: 0.12, subcategories: [] },
  { id: 'office-supplies', name: 'Office Supplies', tagline: 'Desk essentials and stationery', icon: 'desk', commissionRate: 0.12, subcategories: [] },
  { id: 'garden-and-outdoor', name: 'Garden and Outdoor', tagline: 'Braai, garden and patio', icon: 'yard', commissionRate: 0.12, subcategories: [] },
  { id: 'automotive', name: 'Automotive', tagline: 'Car care and accessories', icon: 'directions_car', commissionRate: 0.1, subcategories: [] },
  { id: 'personal-care', name: 'Personal Care', tagline: 'Grooming and wellness', icon: 'spa', commissionRate: 0.12, subcategories: [] },
  { id: 'baby-and-kids', name: 'Baby and Kids', tagline: 'Toys, nursery and school', icon: 'child_care', commissionRate: 0.12, subcategories: [] },
  { id: 'sports-and-leisure', name: 'Sports and Leisure', tagline: 'Fitness, outdoors and hobbies', icon: 'sports_soccer', commissionRate: 0.12, subcategories: [] },
];

/** The four editorial "Shop by interest" cards on the home page (Stitch design). */
export const featuredInterests = ['home-and-kitchen', 'electronics', 'fashion-and-accessories', 'appliances'];

export const categoryById = Object.fromEntries(categories.map((c) => [c.id, c]));
