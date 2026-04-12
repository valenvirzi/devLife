import type { ItemCategory, PassiveItem } from "./interfaces/Item";

export interface ItemTemplate {
  name: string;
  imgSrc: string;
  description: string;
  price: number;
}

// TODO: Complete templates
// TODO: Generate the images for every item and review each one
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
    name: "Insulated Water Bottle",
    imgSrc: "waterBottle.png",
    description:
      "Hydration that keeps your energy stable through long sessions.",
    price: 120,
  },
  {
    name: "Yoga Ball",
    imgSrc: "yogaBall.png",
    description: "A more active seat option that helps reduce desk fatigue.",
    price: 260,
  },
  {
    name: "Coffee Machine",
    imgSrc: "coffeeMachine.png",
    description:
      "Fresh coffee boosts alertness for longer, more consistent sessions.",
    price: 560,
  },
  {
    name: "Ergonomic Office Chair",
    imgSrc: "officeChair.png",
    description:
      "Better posture support so your energy lasts deeper into the day.",
    price: 1200,
  },
  {
    name: "Adjustable Standing Desk",
    imgSrc: "standingDesk.png",
    description:
      "Alternating between sitting and standing keeps you physically fresh.",
    price: 2500,
  },
  {
    name: "Efficiency Collar",
    imgSrc: "electricCollar.png",
    description:
      "A collar that gently encourages you to take walking breaks, boosting circulation and energy levels throughout the day.",
    price: 5200,
  },
];
const PROGRAMMING_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "Rubber Duck",
    imgSrc: "rubberDuck.png",
    description: "The ultimate low-tech debugging tool.",
    price: 120,
  },
  {
    name: "Mechanical Keyboard",
    imgSrc: "mechanicalKeyboard.png",
    description:
      "Reliable tactile feedback for faster and more accurate typing.",
    price: 260,
  },
  {
    name: "Vertical Ergonomic Mouse",
    imgSrc: "verticalMouse.png",
    description: "Wrist-friendly control for longer coding sessions.",
    price: 560,
  },
  {
    name: "27-inch Coding Monitor",
    imgSrc: "codingMonitor.png",
    description:
      "More screen space to keep code, logs, and docs visible together.",
    price: 1200,
  },
  {
    name: "High-Performance Laptop",
    imgSrc: "devLaptop.png",
    description:
      "Faster builds, snappier tooling, and smoother local development.",
    price: 2500,
  },
  {
    name: "Brain Chip Implant",
    imgSrc: "brainChip.png",
    description:
      "Neural acceleration tech that sharpens focus and coding throughput with AI enhancement. ()",
    price: 5200,
  },
];
const SOFT_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "Conversation Prompt Cards",
    imgSrc: "promptCards.png",
    description:
      "Practice clear communication in low-pressure daily conversations.",
    price: 120,
  },
  {
    name: "Conflict Resolution Book",
    imgSrc: "conflictBook.png",
    description:
      "Practical frameworks for navigating team friction constructively.",
    price: 260,
  },
  {
    name: "Networking Event Pass",
    imgSrc: "networkingPass.png",
    description:
      "Build confidence introducing yourself and starting useful conversations.",
    price: 560,
  },
  {
    name: "Toastmasters Membership",
    imgSrc: "toastmasters.png",
    description:
      "Structured speaking practice to improve clarity and confidence.",
    price: 1200,
  },
  {
    name: "Leadership Workshop",
    imgSrc: "leadershipWorkshop.png",
    description:
      "Hands-on coaching in feedback, delegation, and team alignment.",
    price: 2500,
  },
  {
    name: "Executive Communication Coaching",
    imgSrc: "executiveCoaching.png",
    description: "Premium one-on-one coaching for high-stakes communication.",
    price: 5200,
  },
];
const LEARNING_ITEM_TEMPLATES: ItemTemplate[] = [
  {
    name: "Technical Book Bundle",
    imgSrc: "bookBundle.png",
    description:
      "Foundational references that accelerate learning on core topics.",
    price: 120,
  },
  {
    name: "Online Course Subscription",
    imgSrc: "courseSubscription.png",
    description: "Guided video learning with practical projects and exercises.",
    price: 260,
  },
  {
    name: "Coding Practice Platform Pro",
    imgSrc: "practicePlatform.png",
    description:
      "Regular challenge sets to sharpen problem-solving consistency.",
    price: 560,
  },
  {
    name: "Certification Exam Voucher",
    imgSrc: "certVoucher.png",
    description:
      "A concrete milestone that turns study into measurable progress.",
    price: 1200,
  },
  {
    name: "Part-Time Bootcamp Enrollment",
    imgSrc: "bootcamp.png",
    description:
      "Mentored, structured learning with deadlines and accountability.",
    price: 2500,
  },
  {
    name: "Graduate Certificate Program",
    imgSrc: "graduateCertificate.png",
    description: "Advanced formal training to level up specialization depth.",
    price: 5200,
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
      statImpact = { learningSkills: 1 * tier };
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
