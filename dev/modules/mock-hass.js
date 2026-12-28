// ─── Mock HASS builder module ────────────────────────────────────────────────
// Builds mock and live hass objects for the workbench.
import {callService} from 'home-assistant-js-websocket';

import {log} from './console.js';
import {
  MOCK_AREAS,
  MOCK_DEVICES,
  MOCK_ENTITIES,
  MOCK_FLOORS,
  MOCK_STATES,
} from './mock-data.js';

/**
 * Merge scenario overrides into MOCK_STATES.
 * Supports `$match:pattern` keys for wildcard matching.
 *
 * @param {Object} overrides - State overrides (entity_id → partial state)
 * @returns {Object} Merged states
 */
export function resolveScenario(overrides) {
  const states = {...MOCK_STATES};

  for (const key of Object.keys(overrides)) {
    if (key.startsWith('$match:')) {
      // Wildcard matching
      const pattern = key.slice('$match:'.length);
      const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
      for (const stateKey of Object.keys(MOCK_STATES)) {
        if (regex.test(stateKey)) {
          states[stateKey] = {
            ...MOCK_STATES[stateKey],
            ...overrides[key],
            entity_id: stateKey, // always inject — HA hass.states always has entity_id on each entity
            attributes: {
              ...(MOCK_STATES[stateKey]?.attributes || {}),
              ...(overrides[key]?.attributes || {}),
            },
          };
        }
      }
    } else {
      // Direct entity override — deep-merge attributes
      states[key] = {
        ...MOCK_STATES[key],
        ...overrides[key],
        entity_id: key, // always inject — HA hass.states always has entity_id on each entity
        attributes: {
          ...(MOCK_STATES[key]?.attributes || {}),
          ...(overrides[key]?.attributes || {}),
        },
      };
    }
  }

  return states;
}

const WEATHER_ENTITY = 'weather.la_chapelle_sur_erdre';
const HOURLY_CONDITIONS = ['partlycloudy', 'rainy', 'sunny', 'cloudy', 'sunny'];

/**
 * Inject entity_id on every state entry (matches real HA behaviour).
 * MOCK_STATES uses entity IDs as dict keys but not as properties on the object.
 */
function normalizeStates(rawStates) {
  return Object.fromEntries(
    Object.entries(rawStates).map(([id, state]) => [
      id,
      state?.entity_id ? state : {...state, entity_id: id},
    ])
  );
}

/** The daily forecast the weather card subscribes to, unwrapped. */
function dailyForecast(states) {
  return states[WEATHER_ENTITY]?.attributes?.forecast ?? [];
}

/**
 * Generate 120 hours of hourly forecast — enough to cover every day of the
 * daily forecast. Temperature follows a simple day/night profile.
 */
function buildHourlyForecast(hours = 120) {
  const now = Date.now();
  const hourly = [];
  for (let i = 0; i < hours; i++) {
    const dt = new Date(now + i * 3600000);
    const dayIdx = Math.floor(i / 24);
    const hour = dt.getHours();
    // Simulated temperature profile (colder at night, warmer in afternoon)
    const baseTemp = 18 - dayIdx * 2;
    const tempOffset = 6 * Math.sin(((hour - 8) / 12) * Math.PI);
    hourly.push({
      datetime: dt.toISOString(),
      condition: HOURLY_CONDITIONS[dayIdx % HOURLY_CONDITIONS.length],
      temperature: Math.round(baseTemp + tempOffset),
      precipitation:
        Math.random() > 0.75 ? parseFloat((Math.random() * 2).toFixed(1)) : 0,
      wind_speed: Math.round(10 + Math.random() * 15),
    });
  }
  return hourly;
}

/** The weather subscription mock, shared by hass.subscribeMessage and hass.connection. */
function createSubscribeMessage(states) {
  return (cb, msg) => {
    if (msg.type === 'weather/subscribe_forecast') {
      if (msg.forecast_type === 'hourly') {
        const hourly = buildHourlyForecast();
        setTimeout(() => cb({forecast: hourly}), 50);
      } else {
        // Return unwrapped daily forecast to matching callback
        setTimeout(() => cb({forecast: dailyForecast(states)}), 50);
      }
    }
    return Promise.resolve(() => {});
  };
}

function createMockConnection(states, scenarioOverrides, subscribeMessage) {
  return {
    subscribeEvents: () => () => {},
    sendMessagePromise: async (msg) => {
      if (msg.type === 'weather/subscribe_forecast')
        return {forecast: dailyForecast(states)};
      if (msg && msg.type === 'logbook/get_events') {
        return mockLogbookEvents(scenarioOverrides);
      }
      return {};
    },
    addEventListener: () => {},
    removeEventListener: () => {},
    subscribeMessage,
  };
}

/**
 * The state a service call implies, so UI toggles and sliders respond in the
 * workbench — `undefined` when the service changes nothing visible.
 */
function mutatedState(current, service, data) {
  if (service === 'turn_on') return 'on';
  if (service === 'turn_off') return 'off';
  if (service === 'toggle') return current === 'on' ? 'off' : 'on';
  if (service === 'open_cover') return 'open';
  if (service === 'close_cover') return 'closed';
  if (service === 'set_value' && data?.value !== undefined)
    return String(data.value);
  return undefined; // press (input_button) and the rest: no visual change
}

/**
 * Apply a service call the way HA publishes it: a NEW states object carrying a
 * new object for the mutated entity, every other entity keeping its reference.
 * The states object already handed to a card is never touched — cards compare
 * entity references (SciFiBaseCard.shouldUpdate), and an in-place write would
 * leave them blind (spec hexa-tiles-quick-actions FR-16, UI walk 2026-11-18).
 * Returns the same object when nothing changes.
 */
function applyServiceMutation(states, entityId, service, data) {
  const next = mutatedState(states[entityId].state, service, data);
  if (next === undefined) return states;
  return {...states, [entityId]: {...states[entityId], state: next}};
}

/**
 * The hass a card should receive for a `mock-hass-state-changed` detail: its own
 * hass with the new states — or `undefined` when the mutation came from a mock
 * hass the card no longer holds (a deferred call outliving a scenario, language
 * or config change), which is never written onto it (spec FR-16, TC-HQA-U-17).
 * `{ ...hass }` keeps callService, so the card's hass stays the publisher's.
 */
export function republishedHass(cardHass, detail) {
  if (!cardHass || !detail || detail.source !== cardHass.callService)
    return undefined;
  return {...cardHass, states: detail.states};
}

/** 24h of mock power data, one point every 30 min — for the plugs power chart. */
function buildMockHistory(points = 48) {
  const now = Date.now();
  return Array.from({length: points}, (_, i) => ({
    last_changed: new Date(
      now - (points - 1 - i) * 30 * 60 * 1000
    ).toISOString(),
    state: String(Math.round(10 + Math.random() * 25)),
  }));
}

/**
 * Build a complete mock hass object for dev workbench.
 *
 * @param {Object} scenarioOverrides - Scenario state overrides
 * @param {string} language - Language code ('fr' or 'en')
 * @returns {Object} Mock hass object
 */
export function buildMockHass(scenarioOverrides = {}, language = 'fr') {
  const states = normalizeStates(resolveScenario(scenarioOverrides));
  const subscribeMessage = createSubscribeMessage(states);
  // The latest states published — every mutation builds on it, never on `states`.
  let current = states;

  return {
    states,
    areas: MOCK_AREAS,
    floors: MOCK_FLOORS,
    entities: MOCK_ENTITIES,
    devices: MOCK_DEVICES,
    user: {name: 'Adrien', id: 'adrien', is_admin: true},
    language,
    locale: {
      language,
      number_format: 'comma_decimal',
      time_format: '24',
      date_format: 'DMY',
      time_zone: 'Europe/Paris',
      first_weekday: 'monday',
    },
    config: {
      unit_system: {length: 'km', temperature: '°C'},
      time_zone: 'Europe/Paris',
    },
    themes: {darkMode: true, theme: 'default'},
    connection: createMockConnection(
      states,
      scenarioOverrides,
      subscribeMessage
    ),
    subscribeMessage,
    callService: function callService(domain, service, data) {
      log(`🔧 callService(${domain}.${service})`, 'ok');

      const entityId = data?.entity_id;
      if (entityId && current[entityId]) {
        current = applyServiceMutation(current, entityId, service, data);
        // Notify cards of state change via a custom event on the hass object
        // `source` names the publisher, so a card that holds another hass ignores it (republishedHass).
        window.dispatchEvent(
          new CustomEvent('mock-hass-state-changed', {
            detail: {states: current, source: callService},
          })
        );
      }

      return Promise.resolve();
    },
    callWS: async (msg) => {
      if (msg && msg.type === 'logbook/get_events') {
        return mockLogbookEvents(scenarioOverrides);
      }
      return {};
    },
    callApi: async (method, path) => {
      // Mock history API for plugs power chart
      log(`📊 callApi(${method}, ${path})`, 'info');
      if (path.includes('history/period')) return [buildMockHistory()];
      return [[]];
    },
  };
}

/**
 * The hass to give a card or its editor: the live house when connected, else the mock one.
 *
 * @param {Object} source
 * @param {boolean} source.isLive - Whether in live mode
 * @param {Object|null} source.liveHass - Live hass object, null until its first states
 * @param {Object|null} source.haConnection - HA connection
 * @param {Object|null} source.haAuth - HA auth
 * @param {string} source.language - Language code
 * @param {Object} source.scenarioData - States of the scenario the mock house is in
 * @returns {Object} hass object
 */
export function buildHass({
  isLive,
  liveHass,
  haConnection,
  haAuth,
  language,
  scenarioData,
}) {
  return isLive && liveHass
    ? buildLiveHass(liveHass, language, haConnection, haAuth)
    : buildMockHass(scenarioData, language);
}

/**
 * Wrap a real HA connection into a hass-compatible object.
 *
 * @param {Object} baseHass - Base hass object built from live HA data
 * @param {string} language - Language code
 * @param {Object} haConnection - HA websocket connection
 * @param {Object} haAuth - HA auth object
 * @returns {Object} Live hass object
 */
export function buildLiveHass(baseHass, language = 'fr', haConnection, haAuth) {
  return {
    ...baseHass,
    language,
    locale: {...baseHass.locale, language},
    callService: async (domain, service, serviceData, target) => {
      log(`🔧 live callService(${domain}.${service})`, 'live');
      await callService(haConnection, domain, service, serviceData, target);
    },
    callWS: async (msg) => haConnection.sendMessagePromise(msg),
    subscribeMessage: (cb, msg) => {
      if (haConnection) return haConnection.subscribeMessage(cb, msg);
      return Promise.resolve(() => {});
    },
    callApi: async (method, path, parameters) => {
      if (!haAuth) throw new Error('Not connected to HA');
      const baseUrl = haAuth.data?.hassUrl ?? haAuth.hassUrl ?? '';
      const url = `${baseUrl}/api/${path}`;
      log(`📊 live callApi(${method}, ${path})`, 'live');
      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${haAuth.accessToken}`,
          'Content-Type': 'application/json',
        },
        ...(parameters ? {body: JSON.stringify(parameters)} : {}),
      });
      if (!res.ok) throw new Error(`HA API ${res.status}: ${path}`);
      return res.json();
    },
  };
}

/**
 * Helper to generate mock logbook events matching active scenario state.
 */
function mockLogbookEvents(scenarioOverrides = {}) {
  const now = Date.now();
  const baseLogs = [
    {
      entity_id: 'switch.valve_main',
      state: 'on',
      when: new Date(now - 15 * 60 * 1000).toISOString(),
      name: 'Vanne Principale',
    },
    {
      entity_id: 'switch.arrosage_terrasse',
      state: 'off',
      when: new Date(now - 30 * 60 * 1000).toISOString(),
      name: 'Arrosage Terrasse',
    },
    {
      entity_id: 'switch.arrosage_haie',
      state: 'off',
      when: new Date(now - 45 * 60 * 1000).toISOString(),
      name: 'Arrosage Haie',
    },
  ];

  if (scenarioOverrides['switch.arrosage_terrasse']?.state === 'on') {
    baseLogs.unshift({
      entity_id: 'switch.arrosage_terrasse',
      state: 'on',
      when: new Date(now - 5 * 60 * 1000).toISOString(),
      name: 'Arrosage Terrasse',
    });
  }
  if (scenarioOverrides['switch.arrosage_haie']?.state === 'on') {
    baseLogs.unshift({
      entity_id: 'switch.arrosage_haie',
      state: 'on',
      when: new Date(now - 2 * 60 * 1000).toISOString(),
      name: 'Arrosage Haie',
    });
  }

  if (scenarioOverrides['sensor.leak_kitchen']?.state === 'on') {
    baseLogs.unshift({
      entity_id: 'sensor.leak_kitchen',
      state: 'on',
      when: new Date(now - 3 * 60 * 1000).toISOString(),
      name: 'Fuite Cuisine',
      device_class: 'moisture',
    });
  }
  if (scenarioOverrides['switch.valve_main']?.state === 'unavailable') {
    baseLogs.unshift({
      entity_id: 'switch.valve_main',
      state: 'unavailable',
      when: new Date(now - 1 * 60 * 1000).toISOString(),
      name: 'Vanne Principale',
    });
  }

  return baseLogs;
}
