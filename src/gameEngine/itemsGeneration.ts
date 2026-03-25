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
    name: "Noise-Canceling Headphones",
    imgSrc: "headphones.png",
    description: "Blocks office chatter and helps sustain deep work.",
    price: 350,
  },
  {
    name: "Distraction Blocker App License",
    imgSrc: "distractionBlocker.png",
    description: "Stops doom-scrolling during coding sessions.",
    price: 700,
  },
  // TODO: Change the imgSrc of the following items to real images.
  {
    name: "Minimalist Desk Setup",
    imgSrc: "rubberDuck.png",
    description: "Cleaner workspace, clearer thinking. Less visual noise.",
    price: 1200,
  },
  {
    name: "Focus Light Bar",
    imgSrc: "rubberDuck.png",
    description: "Stable lighting that reduces eye fatigue and mental drift.",
    price: 1800,
  },
  {
    name: "Deep Work Command Station",
    imgSrc: "rubberDuck.png",
    description:
      "Full ergonomic setup designed for long concentration windows.",
    price: 2600,
  },
  {
    name: "Weekend Cabin Retreat Pass",
    imgSrc: "rubberDuck.png",
    description: "Temporary isolation for major project breakthroughs.",
    price: 3800,
  },
  {
    name: "Monastic Workpod",
    imgSrc: "rubberDuck.png",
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
