import type { ItemCategory, PassiveItem } from "./interfaces/Item";

export interface ItemTemplate {
  name: string;
  imgSrc: string;
  description: string;
  price: number;
}

// TODO: Complete templates
const FOCUS_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "Tomatoro Timer",
    imgSrc: "tomatoroTimer.png",
    description: "Quick sprint sessions that keep your attention locked in.",
    price: 120,
  },
  {
    name: "Dot-Matrix Notebook",
    imgSrc: "gridNotebook.png",
    description:
      "The essential tool for planning out before writing a single line of code.",
    price: 260,
  },
  {
    name: "Distraction Blocker App License",
    imgSrc: "distractionBlocker.png",
    description: "Stops doom-scrolling during coding sessions.",
    price: 560,
  },
  {
    name: "Noise-Canceling Headphones",
    imgSrc: "headphones.png",
    description: "Blocks outside noise and helps sustain deep work.",
    price: 1200,
  },
  {
    name: "Minimalist Desk Setup",
    imgSrc: "minimalistDesk.png",
    description: "Cleaner workspace, clearer thinking.",
    price: 2500,
  },
  {
    name: "Monastic Workpod",
    imgSrc: "monasticWorkpod.png",
    description: "Elite no-distraction environment for maximum consistency.",
    price: 5200,
  },
];
const ENERGY_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "Yoga Ball",
    imgSrc: "yogaBall.png",
    description:
      "The perfect place to rest your cheeks for long periods of time.",
    price: 150,
  },
];
const PROGRAMMING_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "Rubber Duck",
    imgSrc: "rubberDuck.png",
    description: "The ultimate low-tech debugging tool.",
    price: 100,
  },
];
const SOFT_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "",
    imgSrc: "rubberDuck.png",
    description: "",
    price: 0,
  },
];
const LEARNING_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "",
    imgSrc: "rubberDuck.png",
    description: "",
    price: 0,
  },
];

// Factory function to generate passive/permanent items based on its template and category
function generatePassiveItems(
  templatesArray: ItemTemplate[],
  category: ItemCategory,
): PassiveItem[] {
  const itemList: PassiveItem[] = templatesArray.map((template, index) => {
    const tier = index + 1;
    let statImpact: PassiveItem["statImpact"];

    if (category === "programming") {
      statImpact = { programmingSkills: 2 * tier };
    } else if (category === "soft") {
      statImpact = { softSkills: 2 * tier };
    } else if (category === "learning") {
      statImpact = { learningSkills: 0.5 * tier };
    } else if (category === "focus") {
      statImpact = {
        focusMax: 5 * tier,
        focusRecovery: 2 * tier,
      };
    } else {
      statImpact = {
        energyMax: 5 * tier,
        energyRecovery: 2 * tier,
      };
    }

    return {
      id: `${category}-${tier}-${template.name}`,
      name: template.name,
      category: category,
      itemType: "passive",
      description: template.description,
      imgSrc: template.imgSrc,
      cost: template.price,
      tier: tier,
      statImpact: statImpact,
    };
  });

  return itemList;
}

export const FOCUS_ITEMS: PassiveItem[] = generatePassiveItems(
  FOCUS_ITEM_TEMPLATES,
  "focus",
);

export const ENERGY_ITEMS: PassiveItem[] = generatePassiveItems(
  ENERGY_ITEM_TEMPLATES,
  "energy",
);

export const PROGRAMMING_ITEMS: PassiveItem[] = generatePassiveItems(
  PROGRAMMING_ITEM_TEMPLATES,
  "programming",
);

export const SOFT_ITEMS: PassiveItem[] = generatePassiveItems(
  SOFT_ITEM_TEMPLATES,
  "soft",
);

export const LEARNING_ITEMS: PassiveItem[] = generatePassiveItems(
  LEARNING_ITEM_TEMPLATES,
  "learning",
);

// Probably will delete this and access each category separately.
export const ALL_ITEMS: PassiveItem[] = [
  ...FOCUS_ITEMS,
  ...ENERGY_ITEMS,
  ...PROGRAMMING_ITEMS,
  ...SOFT_ITEMS,
  ...LEARNING_ITEMS,
];
