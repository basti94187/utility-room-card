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
  formatEntityState?(entity: HassEntity): string;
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

  // Heat pump detail
  heat_pump_defrost?: string;
  heat_pump_compressor_speed?: string;
  heat_pump_flow_temperature?: string;
  heat_pump_return_temperature?: string;
  /** Water through the heat pump: l/h, l/min or m³/h */
  heat_pump_flow_rate?: string;
  heat_pump_air_temperature?: string;
  /** Refrigerant after the compressor, the condenser, the expansion valve and the evaporator */
  heat_pump_hot_gas_temperature?: string;
  heat_pump_liquid_temperature?: string;
  heat_pump_expanded_temperature?: string;
  heat_pump_suction_temperature?: string;
  buffer_temperature?: string;
  heating_target?: string;
  heating_curve?: string;
  heating_pump?: string;
  /** % of movement: positive = opens, negative = closes, 0 = holds */
  heating_mixer?: string;
  heating_pressure?: string;
  heating_rod_power?: string;
  heating_electricity_today?: string;
  heating_heat_today?: string;
  hot_water_electricity_today?: string;
  hot_water_heat_today?: string;

  wallbox_power?: string;
  /** Is a car plugged in? */
  wallbox_plugged?: string;
  /** Text such as "charging" or "finished" */
  wallbox_status?: string;
  wallbox_fault?: string;
  wallbox_current_1?: string;
  wallbox_current_2?: string;
  wallbox_current_3?: string;
  wallbox_voltage_1?: string;
  wallbox_voltage_2?: string;
  wallbox_voltage_3?: string;
  /** A per phase: entity or number */
  wallbox_max_current?: string | number;
  wallbox_session_energy?: string;
  wallbox_session_duration?: string;
  /** Total meter, also used for today and this month */
  wallbox_energy?: string;
  wallbox_temperature?: string;

  car_soc?: string;
  car_range?: string;
  /** %: entity or number */
  car_target?: string | number;
  /** kWh: entity or number */
  car_capacity?: string | number;
  /** Time when charging will be finished. Empty = estimated */
  car_ready?: string;

  /** Water meter that only counts up. Empty = from the energy dashboard */
  water_meter?: string;
  show_water?: boolean;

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
