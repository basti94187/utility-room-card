// Texts of the card in German and English (follows the language of the user profile).

const en = {
  title: "Energy",
  solar: "Solar", inverter: "Inverter", battery: "Battery", backup: "Backup power", grid: "Grid", house: "House", heat_pump: "Heat pump", wallbox: "Wallbox",
  export: "Export", import: "Import", string: "String",
  on_grid: "on grid", island: "island mode", ready: "ready", fault: "Fault", no_values: "No values", temperature: "Temperature",
  grid_ok: "Grid connected", grid_cut: "Grid disconnected", no_grid: "No grid", unknown: "Status unknown", limit: "Limit",
  reserve: "Battery alone lasts ≈ {0} h", no_reserve: "No reserve", reserve_unknown: "Reserve unknown",
  charging: "charging at {0}", discharging: "discharging at {0}", idle: "idle", at_min: "at minimum", usable: "{0} of {1} kWh usable",
  from: "from", incomplete: "Sum incomplete", others: "Others ({0})", unmeasured: "Not measured",
  off: "Off", standby: "standby", heating: "heating", hot_water: "hot water", running: "running", heat: "heat",
  circuit: "Heating", water: "Hot water", water_today: "Water today", litres: "litres", meter_lost: "Meter sends no values", being_heated: "being heated", up_to: "up to {0}",
  free: "free", outdoor: "Outdoor", today: "Today", import_today: "Import today", reserve_short: "Reserve {0} h", charging_short: "charges {0}", discharging_short: "supplies {0}", usable_short: "{0} kWh left", incomplete_short: "incomplete", autarky: "Autarky", buffer_short: "Buffer", self_use: "Self-use", autarky_today: "Autarky today", cost: "Cost",
  plugged: "plugged in", car: "Car", back: "Back to the wall", charging_power: "Charging power", power_from: "The power comes from", status: "Status", free_long: "Free", plugged_long: "Plugged in, not charging", done: "Finished", charging_now: "Charging",
  session: "This session", last_session: "Last session", duration: "Duration", grid_price: "At grid price", phases: "Phases", max_current: "Up to {0} A per phase", range: "Range", target: "Charge limit", of_capacity: "{0} of {1} kWh", ready_at: "ready at {0}", ready_about: "ready around {0}", reached: "reached", open: "not reached yet",
  charged_today: "Charged today", charged_month: "This month", meter: "Meter", no_fault: "No fault", short_ready: "ready", short_done: "done",
  ready_long: "Ready", w_ready: "The wallbox is ready",
  w_charging: "The car is charging", w_sun: "The car charges with solar power only", w_plugged: "Plugged in, not charging", w_done: "The car is charged", w_free: "Ready, no car plugged in", w_fault: "The wallbox reports a fault", w_lost: "The wallbox sends no values",
  defrost: "defrosting", electricity: "Electricity", cop_now: "COP now", outdoor_unit: "Outdoor unit", compressor: "Compressor", fan: "Fan", air: "Air", hot_gas: "Hot gas", liquid: "Liquefied", expanded: "Expanded", suction: "Suction gas",
  flow: "Flow", return_flow: "Return", flow_rate: "Flow rate", diverter: "Diverter valve", buffer: "Buffer tank", mixer: "Mixer", pump: "Pump", on: "on", mixer_opens: "opens, {0} %", mixer_closes: "closes", mixer_holds: "holds",
  setpoint: "Target {0}", curve: "heating curve {0}", paused: "paused", paused_long: "while hot water is heated", tank_until: "heats up to {0}",
  heating_el: "Heating: electricity", heating_heat: "Heating: heat", water_el: "Hot water: electricity", water_heat: "Hot water: heat", pressure: "Pressure", rod: "Heating rod", rod_off: "off", rps: "rps", rpm: "rpm",
  h_heating: "heats the house", h_heating_with: "heats the house with {0}", h_water: "heats the hot water tank", h_water_with: "heats the hot water tank with {0}", h_running: "is running", h_off: "Standby", h_off_flow: "Standby, the water keeps circulating", h_defrost: "defrosts the outdoor unit", h_fault: "The heat pump reports a fault", h_lost: "The heat pump sends no values",
  ok: "All good", outage: "Power outage", faults: "{0} faults",
  s_outage_both: "Island mode: solar and battery supply the house", s_outage: "Island mode: the house keeps running", s_fault: "Some values are missing",
  s_export: "The sun covers the house, {0} go to the grid", s_export_only: "{0} go to the grid", s_import: "{0} come from the grid", s_battery: "The battery supplies the house", s_sun: "The sun supplies the house", s_balanced: "Grid is balanced", s_none: "Choose your entities in the editor",
};
type Key = keyof typeof en;

const de: Record<Key, string> = {
  title: "Energie",
  solar: "PV", inverter: "Wechselrichter", battery: "Speicher", backup: "Notstrom", grid: "Netz", house: "Haus", heat_pump: "Wärmepumpe", wallbox: "Wallbox",
  export: "Einspeisung", import: "Bezug", string: "String",
  on_grid: "am Netz", island: "Inselbetrieb", ready: "bereit", fault: "Störung", no_values: "Keine Werte", temperature: "Temperatur",
  grid_ok: "Netz verbunden", grid_cut: "Netz getrennt", no_grid: "Kein Netz", unknown: "Status unbekannt", limit: "Grenze",
  reserve: "Speicher allein reicht ≈ {0} h", no_reserve: "Keine Reserve", reserve_unknown: "Reserve unbekannt",
  charging: "lädt mit {0}", discharging: "entlädt mit {0}", idle: "Ruhe", at_min: "am Minimum", usable: "{0} von {1} kWh nutzbar",
  from: "aus", incomplete: "Summe unvollständig", others: "Weitere ({0})", unmeasured: "Nicht erfasst",
  off: "Aus", standby: "Bereitschaft", heating: "Heizung", hot_water: "Warmwasser", running: "läuft", heat: "Wärme",
  circuit: "Heizkreis", water: "Warmwasser", water_today: "Wasser heute", litres: "Liter", meter_lost: "Zähler liefert keine Werte", being_heated: "wird beheizt", up_to: "lädt bis {0}",
  free: "frei", outdoor: "Außen", today: "Heute", import_today: "Bezug heute", reserve_short: "Reserve {0} h", charging_short: "lädt {0}", discharging_short: "entlädt {0}", usable_short: "{0} kWh übrig", incomplete_short: "unvollständig", autarky: "Autarkie", buffer_short: "Puffer", self_use: "Eigenverbrauch", autarky_today: "Autarkie heute", cost: "Kosten",
  plugged: "angesteckt", car: "Auto", back: "Zurück zur Technikwand", charging_power: "Ladeleistung", power_from: "Der Strom kommt aus", status: "Zustand", free_long: "Frei", plugged_long: "Angesteckt, lädt nicht", done: "Fertig", charging_now: "Lädt",
  session: "Diese Ladung", last_session: "Letzte Ladung", duration: "Dauer", grid_price: "Zum Netzpreis", phases: "Phasen", max_current: "Höchstens {0} A je Phase", range: "Reichweite", target: "Ladeziel", of_capacity: "{0} von {1} kWh", ready_at: "fertig um {0}", ready_about: "fertig gegen {0}", reached: "erreicht", open: "noch offen",
  charged_today: "Heute geladen", charged_month: "Dieser Monat", meter: "Zählerstand", no_fault: "Keine Störung", short_ready: "bereit", short_done: "fertig",
  ready_long: "Bereit", w_ready: "Die Wallbox ist bereit",
  w_charging: "Das Auto lädt", w_sun: "Das Auto lädt nur mit Sonnenstrom", w_plugged: "Angesteckt, lädt nicht", w_done: "Das Auto ist fertig geladen", w_free: "Bereit, kein Auto angesteckt", w_fault: "Die Wallbox meldet eine Störung", w_lost: "Die Wallbox liefert keine Werte",
  defrost: "Enteisung", electricity: "Strom", cop_now: "Arbeitszahl jetzt", outdoor_unit: "Außengerät", compressor: "Verdichter", fan: "Lüfter", air: "Luft", hot_gas: "Heißgas", liquid: "Verflüssigt", expanded: "Entspannt", suction: "Sauggas",
  flow: "Vorlauf", return_flow: "Rücklauf", flow_rate: "Durchfluss", diverter: "Umschaltventil", buffer: "Pufferspeicher", mixer: "Mischer", pump: "Pumpe", on: "an", mixer_opens: "öffnet, {0} %", mixer_closes: "fährt zu", mixer_holds: "hält",
  setpoint: "Soll {0}", curve: "Heizkurve {0}", paused: "pausiert", paused_long: "solange Warmwasser lädt", tank_until: "lädt bis {0}",
  heating_el: "Strom Heizen heute", heating_heat: "Wärme Heizen", water_el: "Strom Warmwasser", water_heat: "Wärme Warmwasser", pressure: "Anlagendruck", rod: "Heizstab", rod_off: "aus", rps: "U/s", rpm: "U/min",
  h_heating: "heizt das Haus", h_heating_with: "heizt das Haus mit {0}", h_water: "lädt den Warmwasserspeicher", h_water_with: "lädt den Warmwasserspeicher mit {0}", h_running: "läuft", h_off: "Bereitschaft", h_off_flow: "Bereitschaft, das Wasser läuft weiter um", h_defrost: "taut das Außengerät ab", h_fault: "Die Wärmepumpe meldet eine Störung", h_lost: "Die Wärmepumpe liefert keine Werte",
  ok: "Alles in Ordnung", outage: "Stromausfall", faults: "{0} Störungen",
  s_outage_both: "Inselbetrieb: PV und Speicher versorgen das Haus", s_outage: "Inselbetrieb: Das Haus läuft weiter", s_fault: "Einige Werte fehlen",
  s_export: "Sonne deckt das Haus, {0} gehen ins Netz", s_export_only: "{0} gehen ins Netz", s_import: "{0} kommen aus dem Netz", s_battery: "Speicher versorgt das Haus", s_sun: "Sonne versorgt das Haus", s_balanced: "Netz ausgeglichen", s_none: "Entitäten im Editor auswählen",
};

export type T = (key: Key, ...args: string[]) => string;

export function translator(language?: string): T {
  const dict = language?.toLowerCase().startsWith("de") ? de : en;
  return (key, ...args) => args.reduce((s, a, i) => s.replace(`{${i}}`, a), dict[key]);
}

export interface Format {
  n(v: number | null | undefined, digits?: number): string;
  /** Power as [number, unit] */
  w(v: number | null | undefined): [string, string];
  p(v: number | null | undefined): string;
  pct(v: number): string;
  time(at: Date): string;
}

export function formatter(language?: string): Format {
  const n = (v: number | null | undefined, d = 0) =>
    typeof v === "number" ? v.toLocaleString(language || "en", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "−") : "–";
  const w = (v: number | null | undefined): [string, string] => {
    if (typeof v !== "number") return ["–", "W"];
    const a = Math.abs(v);
    return a >= 999.5 ? [n(a / 1000, a >= 99950 ? 0 : 1), "kW"] : [n(a), "W"];
  };
  return { n, w, p: (v) => w(v).join(" "), pct: (v) => `${n(v * 100)} %`, time: (at) => at.toLocaleTimeString(language || "en", { hour: "2-digit", minute: "2-digit" }) };
}
