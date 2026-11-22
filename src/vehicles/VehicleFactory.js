/**
 * Vehicle Factory
 * Creates vehicle instances from types registered in EntityRegistry.
 * New vehicles only need a model file and an import in models/index.js.
 */

import {
  EntityRegistry,
  ENTITY_CATEGORIES,
} from "../registry/EntityRegistry.js";

export class VehicleFactory {
  static _initialized = false;

  static async init() {
    if (this._initialized) {
      return;
    }
    this._initialized = true;
    await import("./models/index.js");
  }

  /**
   * @param {string} type - vehicle type key (e.g. 'm1_abrams')
   * @returns {Promise<import('./Vehicle.js').Vehicle>}
   */
  static async create(type, x, y, angle = 0) {
    const VehicleClass = EntityRegistry.getClass(
      ENTITY_CATEGORIES.VEHICLE,
      type.toLowerCase(),
    );
    if (!VehicleClass) {
      throw new Error(
        `Unknown vehicle type: "${type}". Did you add it to src/vehicles/models/index.js?`,
      );
    }
    // GLB-backed models must finish loading before buildModel() runs synchronously.
    await VehicleClass.preload?.();
    return new VehicleClass(x, y, angle);
  }
}

export default VehicleFactory;
