// Slim types for the parts of Home Assistant this card uses.

export interface HassEntity {
  entity_id: string;
  state: string;
  attributes: Record<string, any>;
}

export interface HomeAssistant {
  states: Record<string, HassEntity>;
  language?: string;
  locale?: { language?: string };
  callWS<T = unknown>(msg: Record<string, unknown>): Promise<T>;
}

export interface CardConfig {
  type: string;
  title?: string;

  grid_power?: string;
  /** true if positive means export */
  grid_invert?: boolean;
  /** feed-in limit in W: entity or number */
  grid_limit?: string | number;

  solar_power?: string;
  solar_string_1_power?: string;
  solar_string_1_voltage?: string;
  solar_string_1_current?: string;
  solar_string_2_power?: string;
  solar_string_2_voltage?: string;
  solar_string_2_current?: string;

  inverter_power?: string;
  inverter_alarm?: string;
  inverter_temperature?: string;

  battery_power?: string;
  /** true if positive means charging */
  battery_invert?: boolean;
  battery_soc?: string;
  /** kWh: entity or number */
  battery_capacity?: string | number;
  /** %: entity or number */
  battery_min_soc?: string | number;

  /** Entity that tells whether the grid is there */
  backup_status?: string;
  /** State of backup_status that means "no grid". Empty = guess (off-grid, island, off ...) */
  backup_down_state?: string;

  /** Overrides the calculated house consumption */
  house_power?: string;

  heat_pump_power?: string;
  heat_pump_heat?: string;
  heat_pump_mode?: string;
  heat_pump_fault?: string;
  heat_pump_fan_speed?: string;
  heating_temperature?: string;
  hot_water_temperature?: string;
  hot_water_target?: string;

  wallbox_power?: string;

  consumers?: Array<string | { entity: string; name?: string }>;
  exclude_consumers?: string[];
  consumers_count?: number;

  outdoor_temperature?: string;
  show_today?: boolean;
  currency?: string;
}

export function fireEvent(node: HTMLElement, type: string, detail: unknown = {}): void {
  node.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
}

declare global {
  interface Window {
    customCards?: Array<{ type: string; name: string; description?: string; preview?: boolean; documentationURL?: string }>;
  }
}
