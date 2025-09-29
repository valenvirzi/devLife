export interface Item {
  id: string;
  name: string;
  category: string;
  description: string;
  cost: number;
  tier: number;
  statImpact: {
    [key: string]: number;
  };
}
