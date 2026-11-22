import { describe, it, expect, vi } from "vitest";
import * as THREE from "three";
import { FriendlyBot } from "../../../src/entities/bots/FriendlyBot.js";
import { GameConfig } from "../../../src/config/GameConfig.js";

function makeMaterials() {
  const mat = () => new THREE.MeshStandardMaterial({ color: 0xffffff });
  return { armor: mat(), suit: mat(), visor: mat(), detail: mat() };
}

describe("FriendlyBot", () => {
  it("initializes stats from GameConfig and defaults to FOLLOW command", () => {
    const bot = new FriendlyBot(1, 2);
    expect(bot.x).toBe(1);
    expect(bot.y).toBe(2);
    expect(bot.health).toBe(GameConfig.BOT.HEALTH);
    expect(bot.command).toBe(GameConfig.BOT.COMMANDS.FOLLOW);
    expect(bot.isDead).toBe(false);
    expect(bot.weaponType).toBe("pistol");
  });

  it("assigns unique ids of the form bot_N", () => {
    const b1 = new FriendlyBot(0, 0);
    const b2 = new FriendlyBot(0, 0);
    expect(b1.id).toMatch(/^bot_\d+$/);
    expect(b1.id).not.toBe(b2.id);
  });

  describe("setCommand", () => {
    it("switches command, current state, and fires enter/exit hooks", () => {
      const bot = new FriendlyBot(0, 0);
      const exit = vi.fn();
      const enter = vi.fn();
      bot.setCommand("stop", { exit });
      bot.setCommand("search_clear", { enter });
      expect(exit).toHaveBeenCalledWith(bot);
      expect(enter).toHaveBeenCalledWith(bot);
      expect(bot.command).toBe("search_clear");
      expect(bot.currentState).toBe("search_clear");
    });

    it("works when the incoming state object has no hooks", () => {
      const bot = new FriendlyBot(0, 0);
      expect(() => bot.setCommand("stop", {})).not.toThrow();
    });
  });

  describe("update", () => {
    it("delegates to the active state's execute()", () => {
      const bot = new FriendlyBot(0, 0);
      const execute = vi.fn();
      bot.setCommand("follow", { execute });
      const player = { x: 1, y: 1 };
      const enemies = [];
      const map = [[0]];
      bot.update(player, enemies, map, 0.016);
      expect(execute).toHaveBeenCalledWith(bot, player, enemies, map, 0.016);
    });

    it("does nothing once dead", () => {
      const bot = new FriendlyBot(0, 0);
      const execute = vi.fn();
      bot.setCommand("follow", { execute });
      bot.isDead = true;
      bot.update({}, [], [[0]], 0.016);
      expect(execute).not.toHaveBeenCalled();
    });

    it("is a no-op while alive with no active state object", () => {
      const bot = new FriendlyBot(0, 0);
      expect(() => bot.update({}, [], [[0]], 0.016)).not.toThrow();
    });
  });

  describe("takeDamage", () => {
    it("reduces health", () => {
      const bot = new FriendlyBot(0, 0);
      bot.takeDamage(30);
      expect(bot.health).toBe(GameConfig.BOT.HEALTH - 30);
    });

    it("dies at zero health", () => {
      const bot = new FriendlyBot(0, 0);
      bot.takeDamage(9999);
      expect(bot.isDead).toBe(true);
      expect(bot.health).toBe(0);
    });

    it("is a no-op once dead", () => {
      const bot = new FriendlyBot(0, 0);
      bot.takeDamage(9999);
      const deathTime = bot.deathTime;
      bot.takeDamage(10);
      expect(bot.deathTime).toBe(deathTime);
    });
  });

  describe("createMesh", () => {
    it("builds a full mesh group with weapon sub-meshes and animate hook", () => {
      const bot = new FriendlyBot(0, 0);
      const group = new THREE.Group();
      bot.createMesh(group, makeMaterials());

      expect(group.children.length).toBeGreaterThan(0);
      expect(group.userData.animate).toBeTypeOf("function");
      expect(group.userData.weapons.pistol).toBeInstanceOf(THREE.Group);
      expect(group.userData.weapons.shotgun.visible).toBe(false);
      expect(group.userData.weapons.sniper.visible).toBe(false);
    });

    it("animate() swings limbs based on time", () => {
      const bot = new FriendlyBot(0, 0);
      const group = new THREE.Group();
      bot.createMesh(group, makeMaterials());
      expect(() => group.userData.animate(1.23)).not.toThrow();
    });
  });

  describe("updateMesh", () => {
    it("is a no-op without a mesh", () => {
      const bot = new FriendlyBot(0, 0);
      expect(() => bot.updateMesh(0)).not.toThrow();
    });

    it("positions the mesh and toggles weapon visibility by weaponType", () => {
      const bot = new FriendlyBot(3, 4);
      bot.angle = 0.5;
      bot.weaponType = "shotgun";
      const group = new THREE.Group();
      bot.createMesh(group, makeMaterials());
      bot.mesh = group;

      bot.updateMesh(0.5);

      expect(group.position.x).toBe(3);
      expect(group.position.z).toBe(4);
      expect(group.userData.weapons.pistol.visible).toBe(false);
      expect(group.userData.weapons.shotgun.visible).toBe(true);
      expect(group.userData.weapons.sniper.visible).toBe(false);
    });

    it("skips animate/weapons handling when the mesh's userData lacks them", () => {
      const bot = new FriendlyBot(1, 2);
      bot.mesh = {
        position: { set: vi.fn() },
        rotation: { y: 0 },
        userData: {},
      };
      expect(() => bot.updateMesh(0.5)).not.toThrow();
    });

    it("defaults weapon visibility to pistol when weaponType is unset", () => {
      const bot = new FriendlyBot(0, 0);
      bot.weaponType = undefined;
      const group = new THREE.Group();
      bot.createMesh(group, makeMaterials());
      bot.mesh = group;
      bot.updateMesh(0);
      expect(group.userData.weapons.pistol.visible).toBe(true);
    });
  });
});
