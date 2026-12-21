// A Home Assistant that lives in the page: entities, their history and their long-term statistics, all simulated.
// Everything is computed from the time, so the same moment always has the same values: the charts look the same
// after a reload, and move on with the clock.

const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
// Sensors report every 5 minutes; states that switch (doors, lights...) every minute
const STEP = 5 * MIN;
// History of the simulated rooms and switches; the sensors computed from the time have it all
const SIM_DAYS = 14;
// Long-term statistics
const STATS_DAYS = 400;

// ---------------------------------------------------------------------------------------------------------------------
// Noise

const hash = (n) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
/** Smooth noise in [-1, 1]: a new random value every `scale` ms, eased in between */
const smooth = (t, scale, seed = 0) => {
  const x = t / scale;
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash(i * 1.37 + seed * 101.3);
  const b = hash((i + 1) * 1.37 + seed * 101.3);
  return (a * (1 - u) + b * u) * 2 - 1;
};
/** Seeded random numbers (mulberry32) for the simulations */
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (rnd) => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round = (v, digits) => Number(v.toFixed(digits));

const hourOf = (t) => {
  const d = new Date(t);
  return d.getHours() + d.getMinutes() / 60;
};
const dayIndex = (t) => {
  const d = new Date(t);
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / DAY);
};
const dayOfYear = (t) => {
  const d = new Date(t);
  return (t - new Date(d.getFullYear(), 0, 1).getTime()) / DAY;
};
const startOfDay = (t) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

// ---------------------------------------------------------------------------------------------------------------------
// The weather and the house, as functions of the time

/** Outside temperature: cold winters, warm summers, warmer afternoons, and weather fronts every few days */
const outside = (t) => {
  const season = 12 - 9 * Math.cos((2 * Math.PI * (dayOfYear(t) - 20)) / 365);
  const daily = 3.5 * Math.sin((2 * Math.PI * (hourOf(t) - 9)) / 24);
  return season + daily + 3 * smooth(t, 2 * DAY, 1) + 0.8 * smooth(t, 3 * HOUR, 2) + 0.35 * smooth(t, 20 * MIN, 15);
};

/** Hours of daylight: sunrise and length of the day through the year */
const daylight = (t) => {
  const length = 12 - 4 * Math.cos((2 * Math.PI * (dayOfYear(t) + 10)) / 365);
  return { sunrise: 13.5 - length / 2, length };
};
/** How much of the sky is clear, 0.25..1 */
const clearSky = (t) => clamp(0.62 + 0.38 * smooth(t, 9 * HOUR, 3) + 0.15 * smooth(t, HOUR, 4), 0.25, 1);

const solarPower = (t) => {
  const { sunrise, length } = daylight(t);
  const x = (hourOf(t) - sunrise) / length;
  if (x <= 0 || x >= 1) return 0;
  const season = 0.45 + (0.55 * (length - 8)) / 8;
  return Math.max(0, 4200 * season * Math.sin(Math.PI * x) ** 1.4 * clearSky(t));
};

/** What uses power in the house, in W */
const loads = (t) => {
  const h = hourOf(t);
  const fridge = (t / (37 * MIN)) % 1 < 0.35 ? 85 : 0;
  const morning = 520 * Math.exp(-((h - 7.5) ** 2) / 0.6);
  const evening = 1100 * Math.exp(-((h - 19.2) ** 2) / 2.2);
  const awake = h >= 7 && h < 23 ? 120 + 80 * (smooth(t, 40 * MIN, 5) + 1) : 0;
  // The kettle, the oven, the washing machine...
  const slot = Math.floor(t / (15 * MIN));
  const appliance = h >= 6.5 && h < 22.5 && hash(slot * 7.1) > 0.9 ? 1400 + 900 * hash(slot * 3.3) : 0;
  return { kitchen: fridge + morning + evening, appliances: appliance, other: 165 + awake };
};
const housePower = (t) => {
  const { kitchen, appliances, other } = loads(t);
  return kitchen + appliances + other;
};

/** Electricity price per hour, with morning and evening peaks and a solar dip */
const price = (t) => {
  const h = new Date(t).getHours();
  const day = dayIndex(t);
  const morning = Math.exp(-((h - 8) ** 2) / 3);
  const evening = Math.exp(-((h - 18.5) ** 2) / 4);
  const solar = Math.exp(-((h - 13) ** 2) / 6);
  const level = 0.04 * smooth(day * DAY, 3 * DAY, 6);
  const noise = (hash(day * 24 + h) - 0.5) * 0.03;
  return round(0.13 + level + 0.12 * morning + 0.18 * evening - 0.07 * solar + noise, 3);
};

/** The phone: charged at night, used during the day */
const phoneBattery = (t) => {
  const h = hourOf(t);
  const usage = 1 + 0.3 * smooth(t, DAY, 7);
  if (h >= 7 && h < 23) return clamp(100 - (h - 7) * 3.6 * usage, 5, 100);
  const sinceBed = h >= 23 ? h - 23 : h + 1;
  return clamp(100 - 16 * 3.6 * usage + sinceBed * 35, 5, 100);
};

// ---------------------------------------------------------------------------------------------------------------------
// Simulations, for what depends on what came before: rooms heated by thermostats, doors, lights...

/** Rooms heated by a thermostat with a hysteresis */
function simulateRoom({ day, night, power, seed }, start, end) {
  const rnd = random(seed);
  let temp = night;
  let heating = false;
  // How hot the radiator is, 0..1: it warms up and cools down slowly
  let radiator = 0;
  const rows = [];
  for (let t = start; t <= end; t += STEP) {
    const h = hourOf(t);
    const setpoint = h >= 6.5 && h < 22 ? day : night;
    if (temp < setpoint - 0.2) heating = true;
    else if (temp > setpoint + 0.2) heating = false;
    radiator += ((heating ? 1 : 0) - radiator) * 0.18;
    const sun = (solarPower(t) / 4200) * 0.03;
    temp += power * radiator + sun - 0.0045 * (temp - outside(t)) + gauss(rnd) * 0.012;
    rows.push({ t, temp: round(temp, 1), setpoint, heating });
  }
  return rows;
}

/** States that change at random moments, every minute: `next(state, hour, rnd)` gives the state a minute later */
function simulateSwitch(next, initial, seed, start, end) {
  const rnd = random(seed);
  const rows = [{ t: start, state: initial }];
  let state = initial;
  let since = 0;
  for (let t = start + MIN; t <= end; t += MIN) {
    since += 1;
    const following = next(state, hourOf(t), rnd, since, t);
    if (following !== state) {
      state = following;
      since = 0;
      rows.push({ t, state });
    }
  }
  return rows;
}

const door = (state, h, rnd, since) => {
  if (state === 'on') return since >= 1 + Math.floor(rnd() * 3) ? 'off' : 'on';
  const p = h >= 7 && h < 22 ? 0.007 : 0.0004;
  return rnd() < p ? 'on' : 'off';
};
const motion = (state, h, rnd, since) => {
  if (state === 'on') return since >= 2 + Math.floor(rnd() * 5) ? 'off' : 'on';
  const p = h >= 7 && h < 23 ? 0.04 : 0.002;
  return rnd() < p ? 'on' : 'off';
};
const kitchenLight = (state, h, rnd, since, t) => {
  const j = (hash(dayIndex(t) * 5.1) - 0.5) * 0.6;
  const on = (h >= 6.6 + j && h < 8.1 + j) || (h >= 17.4 + j && h < 22.8 + j);
  return on ? 'on' : 'off';
};
const garage = (state, h, rnd, since, t) => {
  if (state === 'opening') return since >= 1 ? 'open' : state;
  if (state === 'closing') return since >= 1 ? 'closed' : state;
  if (state === 'open') return since >= 4 + Math.floor(rnd() * 14) ? 'closing' : state;
  const j = (hash(dayIndex(t) * 2.7) - 0.5) * 0.8;
  const leaves = Math.abs(h - (8 + j)) < 0.01 || Math.abs(h - (18.2 + j)) < 0.01;
  return leaves || rnd() < 0.0003 ? 'opening' : 'closed';
};
const vacuum = (state, h, rnd, since, t) => {
  const day = dayIndex(t);
  // Every day at 10:00, for about an hour
  if (state === 'docked') return Math.abs(h - 10) < 0.01 ? 'cleaning' : state;
  if (state === 'cleaning') return since >= 45 + (day % 5) * 6 ? 'returning' : state;
  if (state === 'returning') return since >= 3 ? 'docked' : state;
  return 'docked';
};

// ---------------------------------------------------------------------------------------------------------------------
// The entities

/** A sensor whose state is a function of the time: it has a history as far back as asked */
const sensor = (entity_id, attributes, fn, { digits = 1, step = STEP, statistics = 'measurement' } = {}) => ({
  entity_id,
  attributes,
  kind: 'fn',
  step,
  statistics,
  value: (t) => round(fn(t), digits),
});

const ROOMS = {
  'sensor.living_room_temperature': { name: 'Living room temperature', day: 21, night: 18, power: 0.16, seed: 1 },
  'sensor.bedroom_temperature': { name: 'Bedroom temperature', day: 19, night: 17, power: 0.13, seed: 2 },
  'sensor.office_temperature': { name: 'Office temperature', day: 20.5, night: 16.5, power: 0.14, seed: 3 },
};

const temperature = (name) => ({
  friendly_name: name,
  unit_of_measurement: '°C',
  device_class: 'temperature',
  state_class: 'measurement',
});

const FN_SENSORS = [
  sensor('sensor.outside_temperature', temperature('Outside temperature'), outside),
  sensor(
    'sensor.outside_humidity',
    {
      friendly_name: 'Outside humidity',
      unit_of_measurement: '%',
      device_class: 'humidity',
      state_class: 'measurement',
    },
    (t) => clamp(74 - 2.2 * (outside(t) - 10) + 10 * smooth(t, DAY, 8), 30, 99),
    { digits: 0 },
  ),
  sensor(
    'sensor.living_room_humidity',
    {
      friendly_name: 'Living room humidity',
      unit_of_measurement: '%',
      device_class: 'humidity',
      state_class: 'measurement',
    },
    (t) => 47 + 5 * Math.sin((2 * Math.PI * (hourOf(t) - 5)) / 24) + 4 * smooth(t, DAY, 9),
    { digits: 0 },
  ),
  sensor(
    'sensor.house_power',
    { friendly_name: 'House power', unit_of_measurement: 'W', device_class: 'power', state_class: 'measurement' },
    housePower,
    { digits: 0 },
  ),
  ...['kitchen', 'appliances', 'other'].map((load) =>
    sensor(
      `sensor.${load}_power`,
      {
        friendly_name: `${load[0].toUpperCase()}${load.slice(1)} power`,
        unit_of_measurement: 'W',
        device_class: 'power',
        state_class: 'measurement',
      },
      (t) => loads(t)[load],
      { digits: 0 },
    ),
  ),
  sensor(
    'sensor.solar_power',
    { friendly_name: 'Solar power', unit_of_measurement: 'W', device_class: 'power', state_class: 'measurement' },
    solarPower,
    { digits: 0 },
  ),
  sensor(
    'sensor.processor_use',
    { friendly_name: 'Processor use', unit_of_measurement: '%', state_class: 'measurement', icon: 'mdi:cpu-64-bit' },
    (t) =>
      clamp(9 + 14 * Math.max(0, smooth(t, 20 * MIN, 10)) + 40 * Math.max(0, smooth(t, 5 * MIN, 11) - 0.6), 1, 100),
    { digits: 0 },
  ),
  sensor(
    'sensor.memory_use_percent',
    { friendly_name: 'Memory use', unit_of_measurement: '%', state_class: 'measurement', icon: 'mdi:memory' },
    (t) => 46 + 7 * smooth(t, 6 * HOUR, 12),
    { digits: 1 },
  ),
  sensor(
    'sensor.disk_use_percent',
    { friendly_name: 'Disk use', unit_of_measurement: '%', state_class: 'measurement', icon: 'mdi:harddisk' },
    (t) => 61 + ((t / DAY) % 30) * 0.4,
    { digits: 1 },
  ),
  sensor(
    'sensor.phone_battery',
    { friendly_name: 'Phone battery', unit_of_measurement: '%', device_class: 'battery', state_class: 'measurement' },
    phoneBattery,
    { digits: 0 },
  ),
  sensor(
    'sensor.car_battery',
    { friendly_name: 'Car battery', unit_of_measurement: '%', device_class: 'battery', state_class: 'measurement' },
    (t) => 68 + 18 * smooth(t, 2 * DAY, 13),
    { digits: 0 },
  ),
  sensor(
    'sensor.electricity_price',
    {
      friendly_name: 'Electricity price',
      unit_of_measurement: 'EUR/kWh',
      device_class: 'monetary',
      state_class: 'measurement',
    },
    price,
    { digits: 3, step: HOUR },
  ),
];

/** Meters: energy used and produced, from the power sensors */
const METERS = {
  'sensor.energy_consumption': {
    attributes: {
      friendly_name: 'Energy consumption',
      unit_of_measurement: 'kWh',
      device_class: 'energy',
      state_class: 'total_increasing',
    },
    power: housePower,
  },
  'sensor.solar_production': {
    attributes: {
      friendly_name: 'Solar production',
      unit_of_measurement: 'kWh',
      device_class: 'energy',
      state_class: 'total_increasing',
    },
    power: solarPower,
  },
};

/** Energy of an hour, in kWh: the power every 5 minutes */
const hourEnergy = (power, start) => {
  let wh = 0;
  for (let t = start; t < start + HOUR; t += STEP) wh += (power(t) * STEP) / HOUR;
  return wh / 1000;
};

// The state names Home Assistant shows (formatEntityState)
const STATE_NAMES = {
  door: { on: 'Open', off: 'Closed' },
  motion: { on: 'Detected', off: 'Clear' },
  light: { on: 'On', off: 'Off' },
  cover: { open: 'Open', closed: 'Closed', opening: 'Opening', closing: 'Closing' },
  vacuum: { docked: 'Docked', cleaning: 'Cleaning', returning: 'Returning to dock', idle: 'Idle' },
  hvac_action: { heating: 'Heating', idle: 'Idle', off: 'Off' },
  climate: { heat: 'Heat', off: 'Off' },
};

// ---------------------------------------------------------------------------------------------------------------------

export class FakeHass {
  constructor(now = Date.now()) {
    this.timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    this.statsStart = Math.floor((now - STATS_DAYS * DAY) / HOUR) * HOUR;
    this.simStart = Math.floor((now - SIM_DAYS * DAY) / STEP) * STEP;
    this.fn = Object.fromEntries(FN_SENSORS.map((s) => [s.entity_id, s]));
    this.hourly = new Map();
    this.meters = {};
    this.sims = {};
    // The live histories the cards follow, and what they do at each Home Assistant event
    this.feeds = new Set();
    this.listeners = new Set();
    // The same one in every `hass`, as in Home Assistant: the cards keep the one they subscribed to
    this.connection = this.makeConnection();
    this.now = this.simStart;
    this.advance(now);
  }

  /** Moves the simulations on to `now` */
  advance(now) {
    if (now <= this.now) return;
    const from = this.now;
    // The simulations are cheap: run them again from the start, the same seeds give the same past
    const roomRows = Object.fromEntries(
      Object.entries(ROOMS).map(([id, room]) => [id, simulateRoom(room, this.simStart, now)]),
    );
    this.sims = {};
    for (const [id, rows] of Object.entries(roomRows)) {
      this.sims[id] = {
        attributes: temperature(ROOMS[id].name),
        rows: dedupe(rows.map((r) => ({ t: r.t, state: String(r.temp) }))),
      };
    }
    // The living room's thermostat
    this.sims['climate.living_room'] = {
      attributes: {},
      rows: dedupe(
        roomRows['sensor.living_room_temperature'].map((r) => ({
          t: r.t,
          state: 'heat',
          attributes: {
            hvac_modes: ['off', 'heat'],
            min_temp: 7,
            max_temp: 35,
            target_temp_step: 0.5,
            current_temperature: r.temp,
            temperature: r.setpoint,
            hvac_action: r.heating ? 'heating' : 'idle',
            friendly_name: 'Living room',
            supported_features: 385,
          },
        })),
        true,
      ),
    };
    const switches = {
      'binary_sensor.front_door': [door, 'off', 21, { friendly_name: 'Front door', device_class: 'door' }],
      'binary_sensor.back_door': [door, 'off', 22, { friendly_name: 'Back door', device_class: 'door' }],
      'binary_sensor.hallway_motion': [motion, 'off', 23, { friendly_name: 'Hallway motion', device_class: 'motion' }],
      'light.kitchen': [kitchenLight, 'off', 24, { friendly_name: 'Kitchen light' }],
      'cover.garage_door': [garage, 'closed', 25, { friendly_name: 'Garage door', device_class: 'garage' }],
      'vacuum.robot': [vacuum, 'docked', 26, { friendly_name: 'Robot vacuum' }],
    };
    for (const [id, [next, initial, seed, attributes]] of Object.entries(switches)) {
      this.sims[id] = { attributes, rows: simulateSwitch(next, initial, seed, this.simStart, now) };
    }
    this.now = now;
    // Meters: the hours completed since the last time
    for (const [id, meter] of Object.entries(METERS)) {
      const rows = (this.meters[id] ??= []);
      let sum = rows.at(-1)?.sum ?? 0;
      for (let t = this.statsStart + rows.length * HOUR; t + HOUR <= now; t += HOUR) {
        const change = hourEnergy(meter.power, t);
        sum += change;
        rows.push({ start: t, change: round(change, 3), sum: round(sum, 3) });
      }
    }
    this.feeds.forEach((feed) => this.sendNewStates(feed, from, now));
    const passed = (period) => Math.floor(from / period) !== Math.floor(now / period);
    if (passed(STEP)) this.fire('recorder_5min_statistics_generated');
    if (passed(HOUR)) this.fire('recorder_hourly_statistics_generated');
  }

  // ---- The connection: the live histories (`history/stream`) and the events

  makeConnection() {
    return {
      subscribeMessage: async (callback, message) => {
        if (message.type !== 'history/stream') return () => undefined;
        const feed = { callback, ids: message.entity_ids, attributes: !message.no_attributes };
        this.feeds.add(feed);
        this.sendSavedStates(feed, Date.parse(message.start_time));
        return () => this.feeds.delete(feed);
      },
      subscribeEvents: async (callback, event) => {
        const listener = { callback, event };
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
      },
      sendMessagePromise: async () => undefined,
      // It is never lost
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    };
  }

  /** The states from `start` to now, then a second message for those not saved yet, as Home Assistant: none here */
  sendSavedStates(feed, start) {
    const times = { start_time: start / 1000, end_time: this.now / 1000 };
    this.send(feed, { states: this.feedStates(feed, start, this.now, true), ...times });
    this.send(feed, { states: {}, ...times });
  }

  /** The states after `from`, up to `to`: live ones come without a start_time */
  sendNewStates(feed, from, to) {
    const states = this.feedStates(feed, from, to, false);
    if (Object.keys(states).length) this.send(feed, { states });
  }

  // Later, as from a server: the cards have the subscription, and the new `hass`, by then
  send(feed, message) {
    setTimeout(() => this.feeds.has(feed) && feed.callback(message));
  }

  fire(event) {
    this.listeners.forEach(
      (listener) => listener.event === event && setTimeout(() => listener.callback({ event_type: event })),
    );
  }

  /** The history of a feed's entities, in the short form of `history/stream`: times in seconds */
  feedStates({ ids, attributes }, start, end, initial) {
    const states = {};
    for (const id of ids) {
      const rows = this.entityHistory(id, start, end, initial, attributes);
      if (rows.length)
        states[id] = rows.map((r) => ({ s: r.state, a: r.attributes, lu: Date.parse(r.last_updated) / 1000 }));
    }
    return states;
  }

  // ---- States

  stateAt(id, t) {
    const fn = this.fn[id];
    if (fn) return { state: String(fn.value(Math.floor(t / fn.step) * fn.step)), attributes: fn.attributes };
    const sim = this.sims[id];
    if (sim) {
      const row = findLast(sim.rows, t) ?? sim.rows[0];
      return { state: row.state, attributes: { ...sim.attributes, ...row.attributes } };
    }
    const meter = METERS[id];
    if (meter) return { state: String(round(this.meterAt(id, t), 2)), attributes: meter.attributes };
    return undefined;
  }

  /** A meter's total at `t`: the statistics' sum, and the current hour so far */
  meterAt(id, t) {
    const rows = this.meters[id];
    const index = Math.floor((t - this.statsStart) / HOUR);
    const before = rows[Math.min(index, rows.length) - 1]?.sum ?? 0;
    const hourStart = this.statsStart + index * HOUR;
    let wh = 0;
    for (let s = hourStart; s < t; s += STEP) wh += (METERS[id].power(s) * STEP) / HOUR;
    return before + wh / 1000;
  }

  /** All the entities, as `hass.states` has them */
  states() {
    const t = this.now;
    const states = {};
    const ids = [...Object.keys(this.fn), ...Object.keys(this.sims), ...Object.keys(METERS)];
    for (const id of ids) states[id] = entity(id, this.stateAt(id, t), this.changedAt(id, t));

    // Entities with no history worth simulating
    const day = (offset) => startOfDay(t) + offset * DAY;
    const prices = (offset) =>
      Array.from({ length: 24 }, (_, h) => {
        const start = day(offset) + h * HOUR;
        return { start: new Date(start).toISOString(), end: new Date(start + HOUR).toISOString(), value: price(start) };
      });
    states['sensor.nordpool'] = entity(
      'sensor.nordpool',
      {
        state: String(price(t)),
        attributes: {
          friendly_name: 'Nord Pool',
          unit_of_measurement: 'EUR/kWh',
          device_class: 'monetary',
          raw_today: prices(0),
          raw_tomorrow: prices(1),
          tomorrow_valid: true,
        },
      },
      Math.floor(t / HOUR) * HOUR,
    );
    const forecast = Array.from({ length: 7 }, (_, i) => {
      const noon = day(i) + 13 * HOUR;
      const high = outside(noon) + 1.5;
      const low = outside(day(i) + 5 * HOUR) - 1;
      const wet = smooth(noon, 2 * DAY, 14);
      return {
        datetime: new Date(day(i)).toISOString(),
        temperature: round(high, 1),
        templow: round(Math.min(low, high - 3), 1),
        precipitation: round(Math.max(0, wet * 9), 1),
        condition: wet > 0.5 ? 'pouring' : wet > 0.1 ? 'rainy' : clearSky(noon) > 0.7 ? 'sunny' : 'partlycloudy',
      };
    });
    states['sensor.weather_forecast_daily'] = entity(
      'sensor.weather_forecast_daily',
      { state: forecast[0].condition, attributes: { friendly_name: 'Forecast', forecast } },
      startOfDay(t),
    );
    states['input_number.cheap_hours'] = entity(
      'input_number.cheap_hours',
      { state: '5.0', attributes: { friendly_name: 'Cheap hours', min: 1, max: 12, step: 1, mode: 'slider' } },
      this.simStart,
    );
    return states;
  }

  changedAt(id, t) {
    const sim = this.sims[id];
    if (sim) return (findLast(sim.rows, t) ?? sim.rows[0]).t;
    const fn = this.fn[id];
    if (fn) return Math.floor(t / fn.step) * fn.step;
    return Math.floor(t / STEP) * STEP;
  }

  // ---- History: GET history/period/<start>?filter_entity_id=...&end_time=...

  history(url) {
    const [path, query = ''] = url.split('?');
    const params = new URLSearchParams(query);
    const start = Date.parse(decodeURIComponent(path.split('/')[2] ?? '')) || this.now - DAY;
    const end = Math.min(params.get('end_time') ? Date.parse(params.get('end_time')) : this.now, this.now);
    const ids = (params.get('filter_entity_id') ?? '').split(',').filter(Boolean);
    const initial = !params.has('skip_initial_state');
    const attributes = !params.has('no_attributes');
    return ids
      .map((id) => this.entityHistory(id, start, end, initial, attributes))
      .filter((rows) => rows && rows.length);
  }

  entityHistory(id, start, end, initial, withAttributes) {
    const rows = [];
    const push = (t, state, attributes) => {
      const at = new Date(t).toISOString();
      rows.push({
        entity_id: id,
        state,
        attributes: withAttributes ? attributes : {},
        last_changed: at,
        last_updated: at,
      });
    };
    const fn = this.fn[id];
    const meter = METERS[id];
    if (fn || meter) {
      const step = fn?.step ?? STEP;
      const first = Math.floor(start / step) * step;
      let last;
      for (let t = first; t <= end; t += step) {
        const { state, attributes } = this.stateAt(id, t);
        if (t <= start) {
          if (initial) push(start, state, attributes);
          last = state;
        } else if (state !== last) {
          push(t, state, attributes);
          last = state;
        }
      }
      return rows;
    }
    const sim = this.sims[id];
    if (!sim) return rows;
    const before = findLast(sim.rows, start);
    if (initial && before) push(start, before.state, { ...sim.attributes, ...before.attributes });
    for (const row of sim.rows) {
      if (row.t > start && row.t <= end) push(row.t, row.state, { ...sim.attributes, ...row.attributes });
    }
    return rows;
  }

  // ---- Statistics: recorder/statistics_during_period

  statisticIds() {
    return [...FN_SENSORS.filter((s) => s.statistics).map((s) => s.entity_id), ...Object.keys(METERS)];
  }

  metadata(ids) {
    return ids
      .filter((id) => this.statisticIds().includes(id))
      .map((id) => {
        const attributes = this.fn[id]?.attributes ?? METERS[id].attributes;
        const sum = !!METERS[id];
        return {
          statistic_id: id,
          name: null,
          source: 'recorder',
          statistics_unit_of_measurement: attributes.unit_of_measurement,
          unit_class: attributes.device_class === 'energy' ? 'energy' : null,
          has_mean: !sum,
          mean_type: sum ? 0 : 1,
          has_sum: sum,
        };
      });
  }

  statistics({ start_time, end_time, statistic_ids = [], period = 'hour' }) {
    const start = Math.max(Date.parse(start_time), this.statsStart);
    const end = Math.min(end_time ? Date.parse(end_time) : this.now, this.now);
    const result = {};
    for (const id of statistic_ids) {
      if (!this.statisticIds().includes(id)) continue;
      const rows = period === '5minute' ? this.fiveMinutes(id, start, end) : this.hours(id, start, end);
      const grouped = period === '5minute' || period === 'hour' ? rows : this.group(rows, period);
      if (grouped.length) result[id] = grouped;
    }
    return result;
  }

  /** The hourly rows that start in [start, end) and are complete */
  hours(id, start, end) {
    const rows = [];
    const from = Math.ceil(start / HOUR) * HOUR;
    for (let t = from; t < end && t + HOUR <= this.now; t += HOUR) rows.push(this.hour(id, t));
    return rows;
  }

  hour(id, t) {
    const meter = this.meters[id];
    if (meter) {
      const row = meter[Math.floor((t - this.statsStart) / HOUR)];
      return statRow(t, HOUR, { state: row.sum, sum: row.sum, change: row.change });
    }
    const key = `${id}@${t}`;
    let row = this.hourly.get(key);
    if (!row) {
      const values = [];
      for (let s = t; s < t + HOUR; s += STEP) values.push(Number(this.stateAt(id, s).state));
      row = statRow(t, HOUR, {
        mean: round(values.reduce((a, b) => a + b, 0) / values.length, 3),
        min: Math.min(...values),
        max: Math.max(...values),
      });
      this.hourly.set(key, row);
    }
    return row;
  }

  fiveMinutes(id, start, end) {
    const rows = [];
    const from = Math.ceil(start / STEP) * STEP;
    for (let t = from; t < end && t + STEP <= this.now; t += STEP) {
      if (METERS[id]) {
        const sum = this.meterAt(id, t + STEP);
        rows.push(statRow(t, STEP, { state: sum, sum, change: sum - this.meterAt(id, t) }));
      } else {
        const v = Number(this.stateAt(id, t).state);
        rows.push(statRow(t, STEP, { mean: v, min: v, max: v }));
      }
    }
    return rows;
  }

  /** Days, weeks (from Monday) and months, in local time, as Home Assistant reduces the hours */
  group(hours, period) {
    const bucket = (t) => {
      const d = new Date(t);
      if (period === 'month')
        return [new Date(d.getFullYear(), d.getMonth(), 1), new Date(d.getFullYear(), d.getMonth() + 1, 1)];
      const day = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      if (period === 'week') day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
      const next = new Date(day);
      next.setDate(next.getDate() + (period === 'week' ? 7 : 1));
      return [day, next];
    };
    const groups = new Map();
    for (const row of hours) {
      const [s, e] = bucket(row.start);
      const key = s.getTime();
      if (!groups.has(key)) groups.set(key, { start: key, end: e.getTime(), rows: [] });
      groups.get(key).rows.push(row);
    }
    return [...groups.values()].map(({ start, end, rows }) => {
      if (rows[0].sum !== null) {
        return statRow(start, end - start, {
          state: rows.at(-1).state,
          sum: rows.at(-1).sum,
          change: round(
            rows.reduce((a, r) => a + r.change, 0),
            3,
          ),
        });
      }
      return statRow(start, end - start, {
        mean: round(rows.reduce((a, r) => a + r.mean, 0) / rows.length, 3),
        min: Math.min(...rows.map((r) => r.min)),
        max: Math.max(...rows.map((r) => r.max)),
      });
    });
  }

  // ---- The `hass` object the cards get

  hass({ darkMode = false } = {}) {
    const fake = this;
    return {
      states: this.states(),
      entities: {},
      devices: {},
      areas: {},
      services: {},
      language: 'en',
      selectedLanguage: null,
      locale: {
        language: navigator.language || 'en',
        number_format: 'language',
        time_format: 'language',
        date_format: 'language',
        first_weekday: 'language',
        time_zone: 'server',
      },
      config: {
        time_zone: this.timeZone,
        unit_system: { temperature: '°C', length: 'km', mass: 'kg', volume: 'L' },
        version: '2026.12.1',
        currency: 'EUR',
        components: ['recorder', 'history', 'energy'],
      },
      themes: { darkMode, theme: 'default', themes: {} },
      selectedTheme: null,
      user: { id: 'demo', name: 'Demo', is_admin: true, is_owner: true },
      panelUrl: 'lovelace',
      localize: (key) => key,
      formatEntityState: (stateObj, state = stateObj.state) => {
        const domain = stateObj.entity_id.split('.')[0];
        const names = STATE_NAMES[stateObj.attributes.device_class] ?? STATE_NAMES[domain];
        if (names?.[state]) return names[state];
        const unit = stateObj.attributes.unit_of_measurement;
        return unit && !Number.isNaN(Number(state)) ? `${state} ${unit}` : state;
      },
      formatEntityAttributeValue: (stateObj, attribute, value = stateObj.attributes[attribute]) =>
        STATE_NAMES[attribute]?.[value] ?? String(value),
      callApi: async (method, url) => {
        if (method === 'GET' && url.startsWith('history/period')) return fake.history(url);
        return [];
      },
      callWS: async (message) => {
        switch (message.type) {
          case 'recorder/statistics_during_period':
            return fake.statistics(message);
          case 'recorder/get_statistics_metadata':
            return fake.metadata(message.statistic_ids ?? fake.statisticIds());
          default:
            return [];
        }
      },
      callService: async () => undefined,
      connection: this.connection,
    };
  }
}

// ---------------------------------------------------------------------------------------------------------------------

function entity(entity_id, { state, attributes }, changed) {
  const at = new Date(changed).toISOString();
  return {
    entity_id,
    state,
    attributes,
    last_changed: at,
    last_updated: at,
    context: { id: `${entity_id}@${changed}`, parent_id: null, user_id: null },
  };
}

function statRow(start, length, values) {
  return {
    start,
    end: start + length,
    last_reset: null,
    mean: null,
    min: null,
    max: null,
    state: null,
    sum: null,
    change: null,
    ...values,
  };
}

/** Only the rows where something changed */
function dedupe(rows, attributes = false) {
  const key = (r) => (attributes ? JSON.stringify([r.state, r.attributes]) : r.state);
  return rows.filter((r, i) => i === 0 || key(r) !== key(rows[i - 1]));
}

/** The last row at or before `t` (rows sorted by time) */
function findLast(rows, t) {
  let lo = 0;
  let hi = rows.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (rows[mid].t <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo > 0 ? rows[lo - 1] : undefined;
}
