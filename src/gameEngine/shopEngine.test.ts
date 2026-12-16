import { describe, expect, it } from "vitest";
import { advanceWeek } from "./advanceWeek";
import { createInitialRunState } from "./initialRun";
import {
  COMMUTE_ITEMS,
  CONSUMABLE_ITEMS,
  ENERGY_ITEMS,
  FOCUS_ITEMS,
  HOUSING_ITEMS,
  LEARNING_ITEMS,
} from "./itemsGeneration";
import {
  buyShopItem,
  consumeShopItem,
  getActiveLifestyleItem,
  getItemResaleValue,
  sellShopItem,
} from "./shopEngine";
import { calculateWeeklyExpenseBreakdown } from "./weeklyExpenses";

describe("shopEngine", () => {
  describe("buying Passive Items and Weekly Upkeep", () => {
    it("deducts cost, applies stat bonuses, adds recurring weeklyUpkeep to total weekly expenses, and reflects it in advanceWeek", () => {
      const state = createInitialRunState();
      state.player.money = 500;

      const courseSub = LEARNING_ITEMS.find(
        (item) => item.name === "Online Course Subscription",
      );
      expect(courseSub).toBeDefined();
      expect(courseSub?.weeklyUpkeep).toBe(10);
      if (!courseSub) return;

      const bought = buyShopItem(state, courseSub);
      expect(bought.ok).toBe(true);
      if (!bought.ok) return;

      expect(bought.costPaid).toBe(260);
      expect(bought.replacedLifestyleItem).toBeNull();
      expect(bought.state.player.money).toBe(240);
      expect(bought.state.player.learningSkills).toBe(12); // 10 + 2
      expect(bought.state.player.ownedPassiveItemsIds).toEqual([courseSub.id]);
      expect(bought.state.weeklyExpenses).toBe(50); // $40 base + $10 upkeep

      // Verify weeklyExpenses breakdown and advanceWeek integration
      expect(calculateWeeklyExpenseBreakdown(bought.state.player)).toEqual({
        baseExpenses: 40,
        weeklyUpkeep: 10,
        totalExpenses: 50,
      });

      const ticked = advanceWeek(bought.state, () => 0.1);
      expect(ticked.recap.baseExpenses).toBe(40);
      expect(ticked.recap.weeklyUpkeep).toBe(10);
      expect(ticked.recap.totalExpenses).toBe(50);
      expect(ticked.state.player.money).toBe(190); // 240 - 50

      // Input state not mutated
      expect(state.player.money).toBe(500);
      expect(state.player.ownedPassiveItemsIds).toEqual([]);
    });

    it("rejects purchase when player lacks money or already owns the passive item", () => {
      const state = createInitialRunState();
      state.player.money = 100;

      const courseSub = LEARNING_ITEMS.find(
        (item) => item.name === "Online Course Subscription",
      )!;

      expect(buyShopItem(state, courseSub)).toEqual({
        ok: false,
        error: "notEnoughMoney",
      });

      state.player.money = 1000;
      const firstBuy = buyShopItem(state, courseSub);
      expect(firstBuy.ok).toBe(true);
      if (!firstBuy.ok) return;

      expect(buyShopItem(firstBuy.state, courseSub)).toEqual({
        ok: false,
        error: "itemAlreadyOwned",
      });
    });
  });

  describe("Lifestyle Items and slot replacement", () => {
    it("atomically replaces prior tier bonuses and upkeep when upgrading within a Lifestyle slot (no double rent)", () => {
      const [sharedRoom, studioApartment, modernCondo] = HOUSING_ITEMS;
      const state = createInitialRunState();
      state.player.money = 5000;

      // Buy Tier 1 Housing: Shared Room ($300, upkeep $35, focusRec +3, energyRec +2, focusMax +5)
      const tier1 = buyShopItem(state, sharedRoom);
      expect(tier1.ok).toBe(true);
      if (!tier1.ok) return;

      expect(tier1.replacedLifestyleItem).toBeNull();
      expect(tier1.state.player.money).toBe(4700);
      expect(tier1.state.player.focusRecovery).toBe(18); // 15 + 3
      expect(tier1.state.player.energyRecovery).toBe(17); // 15 + 2
      expect(tier1.state.player.focusMax).toBe(105); // 100 + 5
      expect(tier1.state.weeklyExpenses).toBe(75); // 40 + 35
      expect(getActiveLifestyleItem(tier1.state.player, "housing")?.id).toBe(
        sharedRoom.id,
      );

      // Upgrade to Tier 2 Housing: Studio Apartment ($900, upkeep $85, focusRec +7, energyRec +5, focusMax +15)
      const tier2 = buyShopItem(tier1.state, studioApartment);
      expect(tier2.ok).toBe(true);
      if (!tier2.ok) return;

      expect(tier2.replacedLifestyleItem?.id).toBe(sharedRoom.id);
      expect(tier2.state.player.money).toBe(3800); // 4700 - 900
      expect(tier2.state.player.ownedPassiveItemsIds).toEqual([
        studioApartment.id,
      ]);
      // Prior tier bonuses replaced cleanly, never stacked
      expect(tier2.state.player.focusRecovery).toBe(22); // 15 + 7
      expect(tier2.state.player.energyRecovery).toBe(20); // 15 + 5
      expect(tier2.state.player.focusMax).toBe(115); // 100 + 15
      expect(tier2.state.weeklyExpenses).toBe(125); // 40 + 85 (no double rent!)
      expect(getActiveLifestyleItem(tier2.state.player, "housing")?.id).toBe(
        studioApartment.id,
      );

      // Upgrade to Tier 3 Housing: Modern Condo ($2400, upkeep $180)
      const tier3 = buyShopItem(tier2.state, modernCondo);
      expect(tier3.ok).toBe(true);
      if (!tier3.ok) return;

      expect(tier3.replacedLifestyleItem?.id).toBe(studioApartment.id);
      expect(tier3.state.player.ownedPassiveItemsIds).toEqual([modernCondo.id]);
      expect(tier3.state.player.focusRecovery).toBe(28); // 15 + 13
      expect(tier3.state.player.energyRecovery).toBe(25); // 15 + 10
      expect(tier3.state.player.focusMax).toBe(125); // 100 + 25
      expect(tier3.state.player.energyMax).toBe(110); // 100 + 10
      expect(tier3.state.weeklyExpenses).toBe(220); // 40 + 180

      // Cannot buy lower tier directly while a higher tier is active
      expect(buyShopItem(tier3.state, sharedRoom)).toEqual({
        ok: false,
        error: "higherLifestyleTierActive",
      });
    });

    it("tracks Housing and Commute slots independently when upgrading", () => {
      const [, studioApartment] = HOUSING_ITEMS;
      const [busPass, usedCar] = COMMUTE_ITEMS;
      const state = createInitialRunState();
      state.player.money = 5000;

      const withStudio = buyShopItem(state, studioApartment);
      expect(withStudio.ok).toBe(true);
      if (!withStudio.ok) return;

      const withBus = buyShopItem(withStudio.state, busPass);
      expect(withBus.ok).toBe(true);
      if (!withBus.ok) return;

      // Studio ($85) + Bus Pass ($20) + Base ($40) = $145
      expect(withBus.state.weeklyExpenses).toBe(145);
      expect(getActiveLifestyleItem(withBus.state.player, "housing")?.id).toBe(
        studioApartment.id,
      );
      expect(getActiveLifestyleItem(withBus.state.player, "commute")?.id).toBe(
        busPass.id,
      );

      // Upgrade Commute to Used Car ($65) -> Studio stays untouched!
      const withCar = buyShopItem(withBus.state, usedCar);
      expect(withCar.ok).toBe(true);
      if (!withCar.ok) return;

      expect(withCar.replacedLifestyleItem?.id).toBe(busPass.id);
      expect(withCar.state.player.ownedPassiveItemsIds).toEqual([
        studioApartment.id,
        usedCar.id,
      ]);
      // Studio ($85) + Used Car ($65) + Base ($40) = $190
      expect(withCar.state.weeklyExpenses).toBe(190);
      expect(withCar.state.player.energyRecovery).toBe(28); // 15 + 5 + 8
      expect(withCar.state.player.focusRecovery).toBe(26); // 15 + 7 + 4
      expect(withCar.state.player.energyMax).toBe(110); // 100 + 10
      expect(withCar.state.player.focusMax).toBe(115); // 100 + 15
    });
  });

  describe("selling Passive Items and downgrading Lifestyle Items", () => {
    it("refunds Math.floor(cost * 0.5), reverts stats & weeklyUpkeep, clamps vitals to new maxes, and allows re-purchase at full price", () => {
      const state = createInitialRunState();
      state.player.money = 2000;

      // Use an item with weeklyUpkeep + max vital bonus: Distraction Blocker ($560, upkeep $6, focusMax +15, focusRecovery +6)
      const blocker = FOCUS_ITEMS.find(
        (i) => i.name === "Distraction Blocker App License",
      )!;
      // Also test an Energy max item: Ergonomic Office Chair ($1200, energyMax +20, energyRecovery +8)
      const chair = ENERGY_ITEMS.find(
        (i) => i.name === "Ergonomic Office Chair",
      )!;

      // Verify Math.floor rounding for odd cost
      expect(getItemResaleValue({ cost: 255 })).toBe(127);
      expect(getItemResaleValue(blocker)).toBe(280);

      const buyBlocker = buyShopItem(state, blocker);
      expect(buyBlocker.ok).toBe(true);
      if (!buyBlocker.ok) return;

      const buyChair = buyShopItem(buyBlocker.state, chair);
      expect(buyChair.ok).toBe(true);
      if (!buyChair.ok) return;

      // Fill current vitals up to the boosted maxes (115 Focus, 120 Energy)
      const maxedState = {
        ...buyChair.state,
        player: {
          ...buyChair.state.player,
          currentFocus: 115,
          currentEnergy: 120,
        },
      };
      expect(maxedState.weeklyExpenses).toBe(46); // $40 + $6

      // Sell Distraction Blocker -> refund $280, focusMax 115->100, currentFocus clamped 115->100 (NO -10 penalty!), upkeep dropped
      const soldBlocker = sellShopItem(maxedState, blocker);
      expect(soldBlocker.ok).toBe(true);
      if (!soldBlocker.ok) return;

      expect(soldBlocker.refund).toBe(280);
      expect(soldBlocker.isLifestyleDowngrade).toBe(false);
      expect(soldBlocker.focusPenaltyApplied).toBe(0);
      expect(soldBlocker.state.player.money).toBe(520); // 2000 - 560 - 1200 + 280
      expect(soldBlocker.state.player.focusMax).toBe(100);
      expect(soldBlocker.state.player.currentFocus).toBe(100);
      expect(soldBlocker.state.player.focusRecovery).toBe(15);
      expect(soldBlocker.state.weeklyExpenses).toBe(40);
      expect(soldBlocker.state.player.ownedPassiveItemsIds).toEqual([chair.id]);

      // Sell Chair -> refund $600, energyMax 120->100, currentEnergy clamped 120->100
      const soldChair = sellShopItem(soldBlocker.state, chair);
      expect(soldChair.ok).toBe(true);
      if (!soldChair.ok) return;

      expect(soldChair.refund).toBe(600);
      expect(soldChair.state.player.energyMax).toBe(100);
      expect(soldChair.state.player.currentEnergy).toBe(100);
      expect(soldChair.state.player.energyRecovery).toBe(15);

      // Re-purchase Distraction Blocker later at full price ($560)
      const rebuy = buyShopItem(soldChair.state, blocker);
      expect(rebuy.ok).toBe(true);
      if (!rebuy.ok) return;
      expect(rebuy.costPaid).toBe(560);
      expect(rebuy.state.player.money).toBe(560); // 1120 - 560
      expect(rebuy.state.player.ownedPassiveItemsIds).toEqual([blocker.id]);
      expect(rebuy.state.weeklyExpenses).toBe(46);
    });

    it("downgrades an active Lifestyle Item to free baseline, refunds 50%, drops upkeep/bonuses, and applies -10 Focus clamped to >= 1", () => {
      const [, studioApartment] = HOUSING_ITEMS;
      const state = createInitialRunState();
      state.player.money = 1000;

      const bought = buyShopItem(state, studioApartment);
      expect(bought.ok).toBe(true);
      if (!bought.ok) return;

      // Focus at 60 -> drops to 50 on downgrade
      const midFocusState = {
        ...bought.state,
        player: { ...bought.state.player, currentFocus: 60 },
      };
      const downgraded = sellShopItem(midFocusState, studioApartment);
      expect(downgraded.ok).toBe(true);
      if (!downgraded.ok) return;

      expect(downgraded.refund).toBe(450); // floor(900 * 0.5)
      expect(downgraded.isLifestyleDowngrade).toBe(true);
      expect(downgraded.focusPenaltyApplied).toBe(10);
      expect(downgraded.state.player.money).toBe(550); // 100 + 450
      expect(downgraded.state.player.focusMax).toBe(100);
      expect(downgraded.state.player.focusRecovery).toBe(15);
      expect(downgraded.state.player.energyRecovery).toBe(15);
      expect(downgraded.state.player.currentFocus).toBe(50);
      expect(downgraded.state.weeklyExpenses).toBe(40);
      expect(getActiveLifestyleItem(downgraded.state.player, "housing")).toBeNull();

      // Clamping check: Focus at 7 -> clamped at 1 (never 0 / instant Burnout)
      const lowFocusState = {
        ...bought.state,
        player: { ...bought.state.player, currentFocus: 7 },
      };
      const lowDowngrade = sellShopItem(lowFocusState, studioApartment);
      expect(lowDowngrade.ok).toBe(true);
      if (!lowDowngrade.ok) return;
      expect(lowDowngrade.state.player.currentFocus).toBe(1);
      expect(lowDowngrade.focusPenaltyApplied).toBe(6);

      // Focus at 10 -> clamped at 1
      const edgeFocusState = {
        ...bought.state,
        player: { ...bought.state.player, currentFocus: 10 },
      };
      const edgeDowngrade = sellShopItem(edgeFocusState, studioApartment);
      expect(edgeDowngrade.ok).toBe(true);
      if (!edgeDowngrade.ok) return;
      expect(edgeDowngrade.state.player.currentFocus).toBe(1);

      // Focus at 0 -> stays 0 (penalty never heals Focus)
      const zeroFocusState = {
        ...bought.state,
        player: { ...bought.state.player, currentFocus: 0 },
      };
      const zeroDowngrade = sellShopItem(zeroFocusState, studioApartment);
      expect(zeroDowngrade.ok).toBe(true);
      if (!zeroDowngrade.ok) return;
      expect(zeroDowngrade.state.player.currentFocus).toBe(0);
      expect(zeroDowngrade.focusPenaltyApplied).toBe(0);
    });

    it("rejects selling unowned passive items or consumables", () => {
      const state = createInitialRunState();
      const [sharedRoom] = HOUSING_ITEMS;
      const [espresso] = CONSUMABLE_ITEMS;

      expect(sellShopItem(state, sharedRoom)).toEqual({
        ok: false,
        error: "itemNotOwned",
      });

      expect(sellShopItem(state, espresso)).toEqual({
        ok: false,
        error: "itemNotSellable",
      });
    });
  });

  describe("Consumables purchase and consumption", () => {
    it("provides 4 consumables covering Energy, Focus, high-boost trade-off, and dual recovery", () => {
      expect(CONSUMABLE_ITEMS).toHaveLength(4);
      const hasEnergyOnly = CONSUMABLE_ITEMS.some(
        (c) =>
          (c.consumeEffect.currentEnergy ?? 0) > 0 &&
          (c.consumeEffect.currentFocus ?? 0) === 0,
      );
      const hasFocusOnly = CONSUMABLE_ITEMS.some(
        (c) =>
          (c.consumeEffect.currentFocus ?? 0) > 0 &&
          (c.consumeEffect.currentEnergy ?? 0) === 0,
      );
      const hasTradeOff = CONSUMABLE_ITEMS.some(
        (c) =>
          (c.consumeEffect.currentEnergy ?? 0) > 0 &&
          (c.consumeEffect.currentFocus ?? 0) < 0,
      );
      const hasDualRecovery = CONSUMABLE_ITEMS.some(
        (c) =>
          (c.consumeEffect.currentEnergy ?? 0) > 0 &&
          (c.consumeEffect.currentFocus ?? 0) > 0,
      );
      expect(hasEnergyOnly).toBe(true);
      expect(hasFocusOnly).toBe(true);
      expect(hasTradeOff).toBe(true);
      expect(hasDualRecovery).toBe(true);
    });

    it("stacks purchased consumables in inventory and applies clamped recovery on consumption", () => {
      const [espresso, mindfulWalk, energyDrink, weekendGetaway] =
        CONSUMABLE_ITEMS;
      const state = createInitialRunState();
      state.player.money = 500;
      state.player.currentEnergy = 50;
      state.player.currentFocus = 40;

      // Buy 2 Espresso Shots ($35 each)
      const buy1 = buyShopItem(state, espresso);
      expect(buy1.ok).toBe(true);
      if (!buy1.ok) return;
      const buy2 = buyShopItem(buy1.state, espresso);
      expect(buy2.ok).toBe(true);
      if (!buy2.ok) return;

      expect(buy2.state.player.money).toBe(430);
      expect(buy2.state.player.ownedConsumableItems[espresso.id]).toBe(2);
      expect(buy2.state.weeklyExpenses).toBe(40); // consumables add no upkeep

      // Consume 1 Espresso Shot: Energy 50 -> 70
      const use1 = consumeShopItem(buy2.state, espresso);
      expect(use1.ok).toBe(true);
      if (!use1.ok) return;
      expect(use1.energyDelta).toBe(20);
      expect(use1.focusDelta).toBe(0);
      expect(use1.remainingQuantity).toBe(1);
      expect(use1.state.player.currentEnergy).toBe(70);
      expect(use1.state.player.ownedConsumableItems[espresso.id]).toBe(1);

      // Consume 2nd Espresso Shot: Energy 70 -> 90, key deleted at 0
      const use2 = consumeShopItem(use1.state, espresso);
      expect(use2.ok).toBe(true);
      if (!use2.ok) return;
      expect(use2.remainingQuantity).toBe(0);
      expect(use2.state.player.currentEnergy).toBe(90);
      expect(espresso.id in use2.state.player.ownedConsumableItems).toBe(false);

      // Buy & consume trade-off Energy Drink (+40 Energy clamped to 100, -10 Focus)
      const buyDrink = buyShopItem(use2.state, energyDrink);
      expect(buyDrink.ok).toBe(true);
      if (!buyDrink.ok) return;
      const useDrink = consumeShopItem(buyDrink.state, energyDrink);
      expect(useDrink.ok).toBe(true);
      if (!useDrink.ok) return;
      expect(useDrink.state.player.currentEnergy).toBe(100); // 90 + 40 clamped
      expect(useDrink.energyDelta).toBe(10);
      expect(useDrink.state.player.currentFocus).toBe(30); // 40 - 10
      expect(useDrink.focusDelta).toBe(-10);

      // Buy & consume Mindful Walk (+20 Focus) and Weekend Getaway (+35/+35)
      const buyWalk = buyShopItem(useDrink.state, mindfulWalk);
      expect(buyWalk.ok).toBe(true);
      if (!buyWalk.ok) return;
      const useWalk = consumeShopItem(buyWalk.state, mindfulWalk);
      expect(useWalk.ok).toBe(true);
      if (!useWalk.ok) return;
      expect(useWalk.state.player.currentFocus).toBe(50);

      const tiredState = {
        ...useWalk.state,
        player: { ...useWalk.state.player, currentEnergy: 50 },
      };
      const buyGetaway = buyShopItem(tiredState, weekendGetaway);
      expect(buyGetaway.ok).toBe(true);
      if (!buyGetaway.ok) return;
      const useGetaway = consumeShopItem(buyGetaway.state, weekendGetaway);
      expect(useGetaway.ok).toBe(true);
      if (!useGetaway.ok) return;
      expect(useGetaway.state.player.currentEnergy).toBe(85);
      expect(useGetaway.state.player.currentFocus).toBe(85);
    });

    it("rejects consuming non-consumables or unowned consumables", () => {
      const state = createInitialRunState();
      const [espresso] = CONSUMABLE_ITEMS;
      const [sharedRoom] = HOUSING_ITEMS;

      expect(consumeShopItem(state, sharedRoom)).toEqual({
        ok: false,
        error: "itemIsNotConsumable",
      });

      expect(consumeShopItem(state, espresso)).toEqual({
        ok: false,
        error: "itemNotOwned",
      });
    });
  });

  describe("multi-week economy integration", () => {
    it("applies upkeep during advanceWeek and immediately removes it after selling a Lifestyle or subscription item", () => {
      const [sharedRoom] = HOUSING_ITEMS;
      const [busPass] = COMMUTE_ITEMS;
      const courseSub = LEARNING_ITEMS.find(
        (i) => i.name === "Online Course Subscription",
      )!;

      let run = createInitialRunState();
      run.player.money = 1000;

      // Buy Shared Room ($300, +$35/wk), Bus Pass ($150, +$20/wk), Course Sub ($260, +$10/wk)
      // Remaining cash: 1000 - 300 - 150 - 260 = 290
      // Total weekly expenses: $40 base + $35 + $20 + $10 = $105
      const r1 = buyShopItem(run, sharedRoom);
      if (!r1.ok) throw new Error("expected buy ok");
      const r2 = buyShopItem(r1.state, busPass);
      if (!r2.ok) throw new Error("expected buy ok");
      const r3 = buyShopItem(r2.state, courseSub);
      if (!r3.ok) throw new Error("expected buy ok");
      run = r3.state;

      expect(run.player.money).toBe(290);
      expect(run.weeklyExpenses).toBe(105);

      // Week 1: -$105 -> cash = 185
      const week1 = advanceWeek(run, () => 0.1);
      expect(week1.recap.weeklyUpkeep).toBe(65);
      expect(week1.recap.totalExpenses).toBe(105);
      expect(week1.state.player.money).toBe(185);

      // Sell Shared Room (+$150 refund, -$35/wk upkeep, -10 Focus)
      const soldHousing = sellShopItem(week1.state, sharedRoom);
      if (!soldHousing.ok) throw new Error("expected sell ok");
      expect(soldHousing.state.player.money).toBe(335);
      expect(soldHousing.state.weeklyExpenses).toBe(70); // $40 + $20 + $10

      // Week 2: -$70 -> cash = 265
      const week2 = advanceWeek(soldHousing.state, () => 0.1);
      expect(week2.recap.weeklyUpkeep).toBe(30);
      expect(week2.recap.totalExpenses).toBe(70);
      expect(week2.state.player.money).toBe(265);
    });
  });
});
