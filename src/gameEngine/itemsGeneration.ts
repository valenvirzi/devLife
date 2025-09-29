import type { Item } from "./interfaces/Item";

export interface ItemTemplate {
  name: string;
  description: string;
  price: number;
}

// const HEALTH_ITEM_TEMPLATES: ItemTemplate[] = [
//   {
//     name: "Yoga Ball",
//     description: "The perfect place to rest your butt for long periods of time.",
//     price: 150,
//   },
// ];

// TODO: Complete templates
const MENTAL_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "",
    description: "",
    price: 0,
  },
];
const ENERGY_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "Yoga Ball",
    description:
      "The perfect place to rest your cheeks for long periods of time. You worked at Netflix btw.",
    price: 150,
  },
];
const PROGRAMMING_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "Rubber Duck",
    description: "The ultimate low-tech debugging tool.",
    price: 100,
  },
];
const SOFT_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "",
    description: "",
    price: 0,
  },
];
const LEARNING_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "",
    description: "",
    price: 0,
  },
];

// Factory function to generate items based on its template and category
function generateItems(
  templatesArray: ItemTemplate[],
  category: string,
): Item[] {
  const itemList = templatesArray.map((template, index) => {
    const tier = index + 1;
    let statImpact: { [key: string]: number };
    if (category == "programming" || category == "soft") {
      statImpact = {
        [`${category}Skills`]: 2 * tier,
      };
    } else if (category == "learning") {
      statImpact = {
        [`${category}Skills`]: 0.5 * tier,
      };
    } else {
      statImpact = {
        [`${category}Max`]: 10 * tier,
        [`${category}Recovery`]: 5 * tier,
      };
    }
    return {
      id: `${category}-${tier}-${template.name}`,
      name: template.name,
      category: category,
      description: template.description,
      cost: template.price,
      tier: tier,
      statImpact: statImpact,
    };
  });

  return itemList;
}

// const HEALTH_ITEMS: Item[] = generateItems(HEALTH_ITEM_TEMPLATES, "health");

const MENTAL_ITEMS: Item[] = generateItems(MENTAL_ITEM_TEMPLATES, "mental");

const ENERGY_ITEMS: Item[] = generateItems(ENERGY_ITEM_TEMPLATES, "energy");

const PROGRAMMING_ITEMS: Item[] = generateItems(
  PROGRAMMING_ITEM_TEMPLATES,
  "programming",
);

const SOFT_ITEMS: Item[] = generateItems(SOFT_ITEM_TEMPLATES, "soft");

const LEARNING_ITEMS: Item[] = generateItems(
  LEARNING_ITEM_TEMPLATES,
  "learning",
);

export const ALL_ITEMS: Item[] = [
  //  ...HEALTH_ITEMS,
  ...MENTAL_ITEMS,
  ...ENERGY_ITEMS,
  ...PROGRAMMING_ITEMS,
  ...SOFT_ITEMS,
  ...LEARNING_ITEMS,
];
