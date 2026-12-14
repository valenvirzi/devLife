// src/gameEngine/ItemEffectsFunctions.ts
import type { Player } from "./interfaces/Player";
import type { PassiveItem, ShopItem } from "./interfaces/Item";
import { clampStatValue } from "./playerStatsFunctions";

export function applyItemEffectsToPlayer(
  player: Player,
  item: ShopItem,
): Player {
  if (item.itemType === "passive") {
    const {
      focusMax = 0,
      energyMax = 0,
      focusRecovery = 0,
      energyRecovery = 0,
      programmingSkills = 0,
      softSkills = 0,
      learningSkills = 0,
    } = item.statImpact;

    const nextFocusMax = player.focusMax + focusMax;
    const nextEnergyMax = player.energyMax + energyMax;

    return {
      ...player,
      focusMax: nextFocusMax,
      energyMax: nextEnergyMax,
      currentFocus: clampStatValue(player.currentFocus, nextFocusMax),
      currentEnergy: clampStatValue(player.currentEnergy, nextEnergyMax),
      focusRecovery: player.focusRecovery + focusRecovery,
      energyRecovery: player.energyRecovery + energyRecovery,
      programmingSkills: player.programmingSkills + programmingSkills,
      softSkills: player.softSkills + softSkills,
      learningSkills: player.learningSkills + learningSkills,
    };
  }

  const { currentFocus = 0, currentEnergy = 0 } = item.consumeEffect;

  return {
    ...player,
    currentFocus: clampStatValue(
      player.currentFocus + currentFocus,
      player.focusMax,
    ),
    currentEnergy: clampStatValue(
      player.currentEnergy + currentEnergy,
      player.energyMax,
    ),
  };
}

export function revertPassiveItemEffectsFromPlayer(
  player: Player,
  item: PassiveItem,
): Player {
  const {
    focusMax = 0,
    energyMax = 0,
    focusRecovery = 0,
    energyRecovery = 0,
    programmingSkills = 0,
    softSkills = 0,
    learningSkills = 0,
  } = item.statImpact;

  const nextFocusMax = Math.max(1, player.focusMax - focusMax);
  const nextEnergyMax = Math.max(1, player.energyMax - energyMax);

  return {
    ...player,
    focusMax: nextFocusMax,
    energyMax: nextEnergyMax,
    currentFocus: clampStatValue(player.currentFocus, nextFocusMax),
    currentEnergy: clampStatValue(player.currentEnergy, nextEnergyMax),
    focusRecovery: Math.max(0, player.focusRecovery - focusRecovery),
    energyRecovery: Math.max(0, player.energyRecovery - energyRecovery),
    programmingSkills: Math.max(0, player.programmingSkills - programmingSkills),
    softSkills: Math.max(0, player.softSkills - softSkills),
    learningSkills: Math.max(0, player.learningSkills - learningSkills),
  };
}
