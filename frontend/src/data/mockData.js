// Landing hero demo data + shared activity constants.
// All authenticated pages use live FastAPI data (no mock values).
export const trendData = [
  { day: 'Mon', co2e: 12.4 }, { day: 'Tue', co2e: 9.8 }, { day: 'Wed', co2e: 14.2 },
  { day: 'Thu', co2e: 11.1 }, { day: 'Fri', co2e: 16.5 }, { day: 'Sat', co2e: 7.3 }, { day: 'Sun', co2e: 6.1 },
]

export const CATEGORIES = ['Electricity', 'Fuel', 'Transportation', 'College Bus', 'Water', 'Waste', 'Food', 'Flights']
export const UNITS = { Electricity: 'kWh', Fuel: 'litre', Transportation: 'km', 'College Bus': 'km', Water: 'litre', Waste: 'kg', Food: 'meal', Flights: 'km' }
export const SCOPES = ['Scope 1', 'Scope 2', 'Scope 3']
