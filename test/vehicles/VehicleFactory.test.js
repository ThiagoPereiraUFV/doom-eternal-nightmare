import { describe, it, expect, vi } from "vitest";

vi.mock("../../src/utils/loadGLTF.js", () => ({
  loadGLTF: vi.fn(() => Promise.reject(new Error("no network in tests"))),
}));

const { VehicleFactory } = await import("../../src/vehicles/VehicleFactory.js");
const { Vehicle } = await import("../../src/vehicles/Vehicle.js");

describe("VehicleFactory", () => {
  it("registers the vehicle models on init (idempotently)", async () => {
    await VehicleFactory.init();
    await VehicleFactory.init();
    expect(VehicleFactory._initialized).toBe(true);
  });

  it("creates a registered vehicle at the requested pose", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await VehicleFactory.init();
    const tank = await VehicleFactory.create("M1_ABRAMS", 4, 5, 1);
    expect(tank).toBeInstanceOf(Vehicle);
    expect([tank.x, tank.y, tank.angle]).toEqual([4, 5, 1]);
  });

  it("defaults the heading to 0", async () => {
    await VehicleFactory.init();
    const tank = await VehicleFactory.create("m1_abrams", 1, 2);
    expect(tank.angle).toBe(0);
  });

  it("throws for an unknown vehicle type", async () => {
    await VehicleFactory.init();
    await expect(VehicleFactory.create("hovercraft", 0, 0)).rejects.toThrow(
      /Unknown vehicle type/,
    );
  });
});
